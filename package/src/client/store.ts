/**
 * Panel state store: one instance per (session, panel mount). Plain immutable
 * snapshots + subscribe, React-facing via useSyncExternalStore. All IO goes
 * through the injected workspaceFiles remote face; nothing here touches DOM.
 */
import type { DocumentText, FilesRemote, ManuscriptEntry } from './fs.ts'
import { readDocument, watchFile, walkManuscripts } from './fs.ts'
import type { MdBlock } from './markdown/parse.ts'
import { parseDocument } from './markdown/render.tsx'

/** Immutable panel snapshot consumed by the view. */
export interface PanelState {
  /** Manuscript list phase. */
  listStatus: 'loading' | 'ready' | 'error'
  files: ManuscriptEntry[]
  listTruncated: boolean
  listErrors: number
  listError?: string
  /** Workspace-relative path of the open document. */
  current?: string
  docStatus: 'none' | 'loading' | 'ready' | 'missing'
  doc?: DocumentText
  blocks: MdBlock[]
  frontmatter?: string
  docError?: string
  /** Wall time of the last silent watch-driven refresh (drives the "updated" hint). */
  refreshedAt?: number
  /** Whether a change watch is live for the current document. */
  watching: boolean
  /** Line ranges changed by the most recent refresh (for flashing). */
  changedRanges: { start: number; end: number }[]
}

/** Constructor dependencies. */
export interface StoreDeps {
  remote: FilesRemote
  sessionId: unknown
  t: (key: string) => string
}

const STORAGE_PREFIX = 'just-edit-review:'

/** Create, run, and dispose the store for one panel mount. */
export function createStore(deps: StoreDeps): {
  getSnapshot: () => PanelState
  subscribe: (listener: () => void) => () => void
  refreshList: () => void
  open: (path: string) => void
  retry: () => void
  dispose: () => void
} {
  let state: PanelState = {
    listStatus: 'loading', files: [], listTruncated: false, listErrors: 0,
    docStatus: 'none', blocks: [], changedRanges: [], watching: false,
  }
  const listeners = new Set<() => void>()

  const publish = (patch: Partial<PanelState>): void => {
    state = { ...state, ...patch }
    for (const l of listeners) l()
  }

  let disposed = false
  let listRun = 0
  let docRun = 0
  let watchAbort: AbortController | undefined
  let docAbort: AbortController | undefined

  const storageKey = (): string => `${STORAGE_PREFIX}${String(deps.sessionId)}`

  // ---- listing ----
  async function runList(): Promise<void> {
    const run = ++listRun
    const ac = new AbortController()
    if (disposed) return
    if (state.listStatus !== 'ready') publish({ listStatus: 'loading' })
    try {
      const listing = await walkManuscripts(deps.remote, deps.sessionId, ac.signal)
      if (run !== listRun || disposed) return
      publish({
        listStatus: 'ready',
        files: listing.files,
        listTruncated: listing.truncated,
        listErrors: listing.errors.length,
      })
      scheduleDirRefresh(listing.files)
    } catch (error) {
      if (run !== listRun || disposed) return
      publish({ listStatus: 'error', listError: String((error as Error)?.message ?? error) })
    }
  }

  // Directory freshness: a root watch nudges a debounced rescan (FR-01).
  let dirTimer: ReturnType<typeof setTimeout> | undefined
  let dirAbort: AbortController | undefined
  let knownSignature = ''
  function scheduleDirRefresh(files: ManuscriptEntry[]): void {
    knownSignature = JSON.stringify(files.map(f => f.path))
    if (dirAbort !== undefined) return
    dirAbort = new AbortController()
    void (async () => {
      try {
        for await (const frame of deps.remote.changes(deps.sessionId, '', dirAbort.signal)) {
          if (disposed || dirAbort?.signal.aborted) return
          if (frame.kind !== 'change') continue
          clearTimeout(dirTimer)
          dirTimer = setTimeout(() => {
            void (async () => {
              const listing = await walkManuscripts(deps.remote, deps.sessionId, new AbortController().signal)
              if (disposed) return
              const signature = JSON.stringify(listing.files.map(f => f.path))
              if (signature !== knownSignature) {
                knownSignature = signature
                publish({ files: listing.files, listTruncated: listing.truncated, listErrors: listing.errors.length })
              }
            })().catch(() => { /* rescan failure keeps the previous list */ })
          }, 800)
        }
      } catch { /* root watch unsupported: list refreshes only manually/structurally */ }
    })()
  }

  // ---- document ----
  function persistCurrent(path: string | undefined): void {
    try {
      if (path === undefined) localStorage.removeItem(storageKey())
      else localStorage.setItem(storageKey(), JSON.stringify({ path }))
    } catch { /* storage may be unavailable; persistence is best-effort (P1) */ }
  }

  async function openDoc(path: string, silent: boolean): Promise<void> {
    const run = ++docRun
    docAbort?.abort()
    docAbort = new AbortController()
    if (!silent) publish({ current: path, docStatus: 'loading', docError: undefined, changedRanges: [] })
    try {
      const result = await readDocument(deps.remote, deps.sessionId, path, docAbort.signal, silent ? state.doc?.version : undefined)
      if (run !== docRun || disposed) return
      if (!result.ok) {
        if (result.error.code === 'workspace-file/not-found') publish({ docStatus: 'missing', docError: deps.t('doc.missing') })
        else publish({ docStatus: 'none', docError: result.error.message })
        return
      }
      // A watch nudge whose version matches what we hold: nothing to redo.
      if (silent && result.value.version === state.doc?.version) return
      const parsed = parseDocument(result.value.text)
      if (silent) {
        const changed = diffRanges(previousBlocks, parsed.blocks)
        previousBlocks = parsed.blocks
        publish({
          current: path, docStatus: 'ready', doc: result.value, blocks: parsed.blocks,
          frontmatter: parsed.frontmatter, docError: undefined, refreshedAt: Date.now(),
          changedRanges: changed.length > 0 && changed.length < 60 ? changed : [],
        })
        if (changed.length > 0) {
          clearTimeout(flashTimer)
          flashTimer = setTimeout(() => publish({ changedRanges: [] }), 2600)
        }
      } else {
        previousBlocks = parsed.blocks
        publish({
          current: path, docStatus: 'ready', doc: result.value, blocks: parsed.blocks,
          frontmatter: parsed.frontmatter, docError: undefined, changedRanges: [],
        })
        persistCurrent(path)
        startWatch(result.value.absolutePath)
      }
    } catch (error) {
      if (run !== docRun || disposed) return
      publish({ docStatus: 'none', docError: String((error as Error)?.message ?? error) })
    }
  }

  // ---- watch (FR-06) ----
  let watchGeneration = 0
  let watchDebounce: ReturnType<typeof setTimeout> | undefined
  function startWatch(absolutePath: string): void {
    const gen = ++watchGeneration
    watchAbort?.abort()
    clearTimeout(watchDebounce)
    watchAbort = new AbortController()
    publish({ watching: true })
    void (async () => {
      let retryDelay = 1000
      while (!disposed && !watchAbort?.signal.aborted && gen === watchGeneration) {
        try {
          await watchFile(deps.remote, deps.sessionId, absolutePath, watchAbort.signal, change => {
            if (change.absent) {
              publish({ docStatus: 'missing', docError: deps.t('doc.missing') })
              return
            }
            const path = state.current
            if (path === undefined) return
            // Debounce bursts of saves into one reload (300ms, per PLAN M3).
            clearTimeout(watchDebounce)
            watchDebounce = setTimeout(() => { void openDoc(path, true) }, 300)
          })
          return
        } catch {
          if (disposed || gen !== watchGeneration) return
          await new Promise(r => setTimeout(r, retryDelay))
          retryDelay = Math.min(15000, retryDelay * 2)
        }
      }
    })()
  }

  let previousBlocks: MdBlock[] = []
  let flashTimer: ReturnType<typeof setTimeout> | undefined
  function diffRanges(prev: MdBlock[], now: MdBlock[]): { start: number; end: number }[] {
    const changed: { start: number; end: number }[] = []
    const byLine = new Map<number, string>()
    for (const b of prev) byLine.set(b.start, blockSignature(b))
    for (const b of now) {
      const before = byLine.get(b.start)
      if (before === undefined || before !== blockSignature(b)) changed.push({ start: b.start, end: b.end })
    }
    return changed
  }

  // Restore last opened document for this session.
  try {
    const saved = localStorage.getItem(storageKey())
    if (saved !== null) {
      const parsed = JSON.parse(saved) as { path?: string }
      if (typeof parsed.path === 'string') void openDoc(parsed.path, false)
    }
  } catch { /* ignore malformed storage */ }

  runList()

  return {
    getSnapshot: () => state,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    refreshList: () => { void runList() },
    open: (path) => { void openDoc(path, false) },
    retry: () => { void runList(); if (state.current !== undefined) void openDoc(state.current, false) },
    dispose: () => {
      disposed = true
      listRun++
      docRun++
      watchAbort?.abort()
      docAbort?.abort()
      dirAbort?.abort()
      clearTimeout(dirTimer)
      clearTimeout(watchDebounce)
      listeners.clear()
    },
  }
}

/** Cheap content signature of one block for change marking. */
function blockSignature(block: MdBlock): string {
  switch (block.kind) {
    case 'paragraph': return `p${(block as { lines: string[] }).lines.join('|')}`
    case 'heading': return `h${(block as { text: string }).text}`
    case 'code': return `c${(block as { lines: string[] }).lines.join('|')}`
    default: return block.kind
  }
}
