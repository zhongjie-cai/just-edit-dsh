/**
 * Panel state store: one instance per (session, panel mount). Plain immutable
 * snapshots + subscribe, React-facing via useSyncExternalStore. All IO goes
 * through the injected workspaceFiles remote face; nothing here touches DOM.
 */
import type { DocumentText, FilesRemote, ManuscriptEntry } from './fs.ts'
import type { WorkspaceRef } from './fs.ts'
import { locationOf, readDocument, watchFile, walkManuscripts } from './fs.ts'
import type { MdBlock } from './markdown/parse.ts'
import { plainTextBlocks } from './markdown/parse.ts'
import { parseDocument } from './markdown/render.tsx'
import { changedLineRanges } from './markdown/diff.ts'
import { getWatchEnabled } from './settings.ts'

/** Immutable panel snapshot consumed by the view. */
export interface PanelState {
  /** Manuscript list phase. */
  listStatus: 'loading' | 'ready' | 'error'
  files: ManuscriptEntry[]
  listTruncated: boolean
  listErrors: number
  listError?: string
  /** Directories the in-flight walk has listed (drives the "扫描中" affordance). */
  listDirs: number
  /**
   * A listing walk is in flight. Kept apart from `listStatus`: when the panel
   * opens on a stale cached list, the list is usable (`ready`) while the fresh
   * walk is still running — a remote client needs that instant first paint.
   */
  listScanning: boolean
  /** Wall time of the cached listing shown, until a fresh walk replaces it. */
  listCachedAt?: number
  /** Per-directory failure notes ("dir: code") from the last walk, capped. */
  listErrorDetails?: string[]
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
  /**
   * A background refresh that produced nothing good enough to show. The rendered
   * document is kept; this is the note that says so.
   */
  docRefreshError?: string
  /** Scroll offset to apply once after a restored open (consumed by the view). */
  restoreScroll?: number
}

/** Constructor dependencies. */
export interface StoreDeps {
  remote: FilesRemote
  sessionId: unknown
  t: (key: string) => string
  /**
   * The Session's absolute root and execution host, read fresh at every call:
   * a Session can switch its execution host while the panel stays open, and the
   * 0.4.0+ wire needs the right host on every file call.
   */
  workspace?: () => WorkspaceRef | undefined
}

const STORAGE_PREFIX = 'just-edit-review:'

/** The store facade one panel mount owns. */
export interface StoreHandle {
  getSnapshot: () => PanelState
  subscribe: (listener: () => void) => () => void
  refreshList: () => void
  /** Stop the in-flight listing walk, keeping whatever was found. */
  cancelList: () => void
  open: (path: string, options?: { hostId?: string }) => void
  retry: () => void
  saveScroll: (top: number) => void
  /** Re-open the current document, keeping the reading position. */
  reload: () => void
  /** Re-arm or drop the `changes` streams after the watching setting changes. */
  refreshWatchers: () => void
  dispose: () => void
}

/** Create, run, and dispose the store for one panel mount. */
export function createStore(deps: StoreDeps): StoreHandle {
  let state: PanelState = {
    listStatus: 'loading', files: [], listTruncated: false, listErrors: 0,
    listErrorDetails: [],
    listDirs: 0,
    listScanning: false,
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
  let listAbort: AbortController | undefined
  let rescanAbort: AbortController | undefined

  const storageKey = (): string => `${STORAGE_PREFIX}${String(deps.sessionId)}`
  const ws = (): WorkspaceRef | undefined => deps.workspace?.()

  // ---- listing cache (stale-while-revalidate) ----
  // A walk is one round trip per directory, so on a remote link the first paint
  // would otherwise be a blank "loading" panel. The last good list is kept per
  // session and shown immediately, then refreshed in place.
  const listKey = (): string => `${STORAGE_PREFIX}list:${String(deps.sessionId)}`
  const LIST_CACHE_MAX = 600
  function readListCache(): { at: number; files: ManuscriptEntry[] } | undefined {
    try {
      const raw = localStorage.getItem(listKey())
      if (raw === null) return undefined
      const parsed = JSON.parse(raw) as { at?: number; files?: unknown }
      if (typeof parsed.at !== 'number' || !Array.isArray(parsed.files)) return undefined
      const files = (parsed.files as ManuscriptEntry[])
        .filter(f => typeof f?.path === 'string')
        .slice(0, LIST_CACHE_MAX)
      return files.length > 0 ? { at: parsed.at, files } : undefined
    } catch {
      return undefined
    }
  }
  function writeListCache(files: ManuscriptEntry[]): void {
    try {
      localStorage.setItem(listKey(), JSON.stringify({ at: Date.now(), files: files.slice(0, LIST_CACHE_MAX) }))
    } catch { /* quota or a storage-less host: the list simply starts empty next time */ }
  }
  const cached = readListCache()
  if (cached !== undefined) {
    state = { ...state, listStatus: 'ready', files: cached.files, listCachedAt: cached.at }
  }

  // ---- listing ----
  async function runList(): Promise<void> {
    const run = ++listRun
    listAbort?.abort()
    listAbort = new AbortController()
    if (disposed) return
    // With a cached list already on screen, stay `ready` and only mark the scan.
    publish(state.files.length > 0
      ? { listScanning: true, listDirs: 0 }
      : { listStatus: 'loading', listScanning: true, listDirs: 0 })
    try {
      // Publish as the walk goes: a remote client pays one round trip per
      // directory, so waiting for the whole tree would look like a hang.
      const listing = await walkManuscripts(deps.remote, deps.sessionId, ws(), listAbort.signal, (progress) => {
        if (run !== listRun || disposed) return
        publish({ files: progress.files.slice(), listDirs: progress.dirs, listTruncated: progress.truncated })
      })
      if (run !== listRun || disposed) return
      publish({
        listStatus: 'ready',
        files: listing.files,
        listTruncated: listing.truncated,
        listErrors: listing.errors.length,
        listErrorDetails: listing.errors.slice(0, 6),
        listScanning: false,
        listCachedAt: undefined,
      })
      writeListCache(listing.files)
      scheduleDirRefresh(listing.files)
    } catch (error) {
      if (run !== listRun || disposed) return
      publish({ listStatus: 'error', listScanning: false, listError: String((error as Error)?.message ?? error) })
    }
  }

  // Directory freshness: a root watch nudges a debounced rescan (FR-01).
  let dirTimer: ReturnType<typeof setTimeout> | undefined
  let dirAbort: AbortController | undefined
  let knownSignature = ''
  let lastRescanAt = 0
  /** Minimum gap between two full rescans: each one is a walk of the tree. */
  const RESCAN_MIN_GAP_MS = 5000
  function scheduleDirRefresh(files: ManuscriptEntry[]): void {
    knownSignature = JSON.stringify(files.map(f => f.path))
    if (dirAbort !== undefined || !getWatchEnabled()) return
    dirAbort = new AbortController()
    void (async () => {
      // Root watch: the Session's absolute root (empty relative path = the root).
      // A stream that ends or fails — a carrier change on a tunnel does this — is
      // re-opened with capped backoff. Losing it silently would stop list freshness
      // for the rest of the session, which reads to the user as "it stopped working".
      let delay = 1000
      while (!disposed && dirAbort !== undefined && !dirAbort.signal.aborted && getWatchEnabled()) {
        let sawFrame = false
        try {
          for await (const frame of deps.remote.changes(deps.sessionId, locationOf(ws(), ''), dirAbort.signal)) {
            if (disposed || dirAbort?.signal.aborted) return
            sawFrame = true
            if (frame.kind !== 'change') continue
            // A busy workspace (an agent writing files, git, a build) emits frames
            // continuously; on a remote link an unthrottled rescan — a walk per
            // frame — starves everything else in the panel.
            clearTimeout(dirTimer)
            const wait = Math.max(1200, RESCAN_MIN_GAP_MS - (Date.now() - lastRescanAt))
            dirTimer = setTimeout(() => {
              lastRescanAt = Date.now()
              void (async () => {
                rescanAbort?.abort()
                rescanAbort = new AbortController()
                const listing = await walkManuscripts(deps.remote, deps.sessionId, ws(), rescanAbort.signal)
                if (disposed) return
                const signature = JSON.stringify(listing.files.map(f => f.path))
                if (signature !== knownSignature) {
                  knownSignature = signature
                  publish({ files: listing.files, listTruncated: listing.truncated, listErrors: listing.errors.length, listErrorDetails: listing.errors.slice(0, 6) })
                  writeListCache(listing.files)
                }
              })().catch(() => { /* rescan failure keeps the previous list */ })
            }, wait)
          }
        } catch { /* unsupported or dropped: retried below */ }
        if (disposed || dirAbort?.signal.aborted || !getWatchEnabled()) return
        if (sawFrame) delay = 1000
        await new Promise(resolve => setTimeout(resolve, delay))
        delay = Math.min(15000, delay * 2)
      }
    })()
  }

  // ---- document ----
  let lastScroll = 0
  // The execution host the current document was opened against, when an opener
  // (a file address or a context-menu target) named one explicitly.
  let openedHost: string | undefined
  let scrollTimer: ReturnType<typeof setTimeout> | undefined
  function persistCurrent(path: string | undefined): void {
    try {
      if (path === undefined) localStorage.removeItem(storageKey())
      else localStorage.setItem(storageKey(), JSON.stringify({ path, scrollTop: lastScroll }))
    } catch { /* storage may be unavailable; persistence is best-effort (P1) */ }
  }

  function saveScroll(top: number): void {
    lastScroll = top
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => {
      if (!disposed && state.current !== undefined) persistCurrent(state.current)
    }, 700)
  }

  async function openDoc(path: string, silent: boolean, restoreTop?: number, hostOverride?: string): Promise<void> {
    const run = ++docRun
    docAbort?.abort()
    docAbort = new AbortController()
    if (!silent) openedHost = hostOverride
    if (!silent) {
      lastScroll = restoreTop ?? 0
      publish({ current: path, docStatus: 'loading', docError: undefined, changedRanges: [], restoreScroll: restoreTop })
    }
    try {
      const result = await readDocument(deps.remote, deps.sessionId, path, docAbort.signal, silent ? state.doc?.version : undefined, ws(), openedHost)
      if (run !== docRun || disposed) return
      if (!result.ok) {
        // A background refresh must never blank a document that is on screen: one
        // lost read (a flaky tunnel, or a writer that briefly empties the file)
        // would otherwise wipe good content and the reader's place in it.
        if (silent && state.doc !== undefined && state.blocks.length > 0) {
          publish({ docRefreshError: deps.t('doc.refreshFailed') })
          return
        }
        if (result.error.code === 'workspace-file/not-found') publish({ docStatus: 'missing', docError: deps.t('doc.missing') })
        else publish({ docStatus: 'none', docError: result.error.message })
        return
      }
      // A watch nudge whose version matches what we hold: nothing to redo.
      if (silent && result.value.version === state.doc?.version) return
      // Empty while we hold text: most likely read mid-write. Keep the render and
      // say so — a blank page reads as "the plugin broke", not as "the file is empty".
      if (silent && result.value.text.trim().length === 0 && previousText.trim().length > 0) {
        publish({ docRefreshError: deps.t('doc.refreshEmpty') })
        return
      }
      // Plain `.txt`: one paragraph per line, no frontmatter, no block syntax.
      const parsed = /\.txt$/i.test(path)
        ? { blocks: plainTextBlocks(result.value.text), frontmatter: undefined as string | undefined }
        : parseDocument(result.value.text)
      if (silent) {
        const changed = changedLineRanges(previousText.split('\n'), result.value.text.split('\n'))
        previousText = result.value.text
        publish({
          current: path, docStatus: 'ready', doc: result.value, blocks: parsed.blocks,
          frontmatter: parsed.frontmatter, docError: undefined, docRefreshError: undefined, refreshedAt: Date.now(),
          changedRanges: changed.length > 0 && changed.length < 60 ? changed : [],
        })
        if (changed.length > 0) {
          clearTimeout(flashTimer)
          flashTimer = setTimeout(() => publish({ changedRanges: [] }), 2600)
        }
      } else {
        previousText = result.value.text
        publish({
          current: path, docStatus: 'ready', doc: result.value, blocks: parsed.blocks,
          frontmatter: parsed.frontmatter, docError: undefined, docRefreshError: undefined, changedRanges: [],
          restoreScroll: restoreTop,
        })
        persistCurrent(path)
        startWatch(result.value.absolutePath, openedHost)
      }
    } catch (error) {
      if (run !== docRun || disposed) return
      publish({ docStatus: 'none', docError: String((error as Error)?.message ?? error) })
    }
  }

  // ---- watch (FR-06) ----
  let watchGeneration = 0
  let watchDebounce: ReturnType<typeof setTimeout> | undefined
  function startWatch(absolutePath: string, hostOverride?: string): void {
    // Watching is the two long-lived `changes` streams. On a congested tunnel the
    // Remote mux pauses every stream when its write queue backs up, so a user on a
    // flaky link can turn this off and keep the panel responsive.
    if (!getWatchEnabled()) {
      publish({ watching: false })
      return
    }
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
            // The reload is bound to this file: if the panel switched documents
            // within the window, the stale reload is dropped (race fix).
            clearTimeout(watchDebounce)
            watchDebounce = setTimeout(() => {
              if (!disposed && state.current === path && state.doc?.absolutePath === absolutePath) void openDoc(path, true)
            }, 300)
          }, ws(), hostOverride)
          return
        } catch {
          if (disposed || gen !== watchGeneration) return
          publish({ watching: false })
          await new Promise(r => setTimeout(r, retryDelay))
          retryDelay = Math.min(15000, retryDelay * 2)
          if (!disposed && gen === watchGeneration) publish({ watching: true })
        }
      }
    })()
  }

  let previousText = ''
  let flashTimer: ReturnType<typeof setTimeout> | undefined

  // Restore last opened document for this session.
  try {
    const saved = localStorage.getItem(storageKey())
    if (saved !== null) {
      const parsed = JSON.parse(saved) as { path?: string; scrollTop?: number }
      if (typeof parsed.path === 'string') void openDoc(parsed.path, false, typeof parsed.scrollTop === 'number' ? parsed.scrollTop : undefined)
    }
  } catch { /* ignore malformed storage */ }

  runList()

  return {
    getSnapshot: () => state,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    refreshList: () => { void runList() },
    cancelList: () => {
      // Bump the run guard first: the walk's final publish must not land.
      listRun++
      listAbort?.abort()
      if (!disposed) publish({ listStatus: 'ready', listScanning: false, listTruncated: true })
    },
    open: (path, options) => { void openDoc(path, false, undefined, options?.hostId) },
    retry: () => { void runList(); if (state.current !== undefined) void openDoc(state.current, false) },
    reload: () => {
      // The ⟳ button: same document, same reading position. An explicit reload is
      // how a user recovers from a stalled refresh; losing their place on top of
      // that makes recovery feel like a penalty.
      if (state.current !== undefined) void openDoc(state.current, false, lastScroll)
    },
    saveScroll,
    refreshWatchers: () => {
      if (disposed) return
      if (!getWatchEnabled()) {
        watchAbort?.abort()
        watchAbort = undefined
        dirAbort?.abort()
        dirAbort = undefined
        clearTimeout(dirTimer)
        publish({ watching: false })
        return
      }
      if (dirAbort === undefined && state.files.length > 0) scheduleDirRefresh(state.files)
      if (state.doc !== undefined) startWatch(state.doc.absolutePath, openedHost)
    },
    dispose: () => {
      disposed = true
      listRun++
      docRun++
      watchAbort?.abort()
      docAbort?.abort()
      dirAbort?.abort()
      listAbort?.abort()
      rescanAbort?.abort()
      clearTimeout(dirTimer)
      clearTimeout(watchDebounce)
      clearTimeout(flashTimer)
      clearTimeout(scrollTimer)
      listeners.clear()
    },
  }
}
