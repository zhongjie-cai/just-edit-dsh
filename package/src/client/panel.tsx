/** The review panel view: status header, manuscript list, rendered document, selection bar, dialog. */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import styles from './panel.module.css'
import { createStore } from './store.ts'
import type { PanelState, StoreHandle } from './store.ts'
import { headingAnchors, renderBlocks } from './markdown/render.tsx'
import { sourceSliceForSelection } from './markdown/quote.ts'
import { selectionBounds } from './selection.ts'
import { selbarPlacement } from './selection.ts'
import type { SelectionBounds } from './selection.ts'
import { buildReviewMessage, DEFAULT_SCOPE, EDIT_SCOPES, REVIEW_ACTIONS } from './prompt.ts'
import type { EditScope, ReviewAction } from './prompt.ts'
import { submitWithRecovery } from './submit.ts'
import { fileAddress, isManuscriptPath, parseFileResource, relativizePath, resolveDocLink, sessionWorkspace } from './fs.ts'
import { getReplacePreview, getWatchEnabled, setReplacePreview, setWatchEnabled, subscribeReplace, subscribeWatch } from './settings.ts'
import { EMPTY_FILTERS, filterManuscripts, loadFilters, saveFilters } from './list-filters.ts'
import type { KindFilter, ListFilters } from './list-filters.ts'
import { MAX_WALK_CALLS } from './fs.ts'
import { PLUGIN_VERSION } from './version.ts'

/** Panel dependencies captured by `apply` (stable per activation; see index.ts). */
export interface PanelDeps {
  remote: unknown
  sessions: { binding(id: unknown): { session: { prompt(content: { type: string; text: string }[], mode: 'queue' | 'steer', signal?: AbortSignal): Promise<{ ok: boolean; error?: { message: string } }> } } | undefined }
  /** Open a resource address in the right Sidebar (non-manuscript link targets). */
  openResource?: (address: string) => void
}

/** One open selection-menu occurrence, in panel-root-local coordinates. */
interface SelMenu {
  bounds: SelectionBounds
  x: number
  y: number
}

/** One open request dialog. */
interface DialogState {
  action: ReviewAction
  bounds: SelectionBounds
  /** Quoted passage: Markdown source lines when available, else the rendered selection. */
  quote: string
  fromSource: boolean
  description: string
  /** How far the agent may reach beyond the selection (see `EditScope`). */
  scope: EditScope
  /** Custom action instruction (replaces the generic instruction line). */
  instruction?: string
  error?: string
  sending: boolean
}

/** Upper bound on the quoted passage sent into the prompt. */
const MAX_QUOTE_CHARS = 8000

/** One user-defined review action, persisted per browser. */
interface CustomAction {
  id: string
  label: string
  instruction: string
}

const MODE_KEY = 'just-edit-review:mode'
const ACTIONS_KEY = 'just-edit-review:actions'
const SCOPE_KEY = 'just-edit-review:scope'

function readStoredMode(): 'queue' | 'steer' {
  try { return localStorage.getItem(MODE_KEY) === 'steer' ? 'steer' : 'queue' } catch { return 'queue' }
}

function storeMode(mode: 'queue' | 'steer'): void {
  try { localStorage.setItem(MODE_KEY, mode) } catch { /* best-effort */ }
}

function readStoredScope(): EditScope {
  try {
    const raw = localStorage.getItem(SCOPE_KEY)
    return EDIT_SCOPES.includes(raw as EditScope) ? (raw as EditScope) : DEFAULT_SCOPE
  } catch { return DEFAULT_SCOPE }
}

function storeScope(scope: EditScope): void {
  try { localStorage.setItem(SCOPE_KEY, scope) } catch { /* best-effort */ }
}

function readStoredActions(): CustomAction[] {
  try {
    const raw = localStorage.getItem(ACTIONS_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((a): a is CustomAction => typeof a === 'object' && a !== null
        && typeof (a as CustomAction).id === 'string' && typeof (a as CustomAction).label === 'string'
        && typeof (a as CustomAction).instruction === 'string')
      .slice(0, 12)
  } catch { return [] }
}

function persistActions(actions: CustomAction[]): void {
  try { localStorage.setItem(ACTIONS_KEY, JSON.stringify(actions)) } catch { /* best-effort */ }
}

/** Position fingerprint of a selection; guards the dismissal from reopening. */
function selKeyOf(bounds: SelectionBounds): string {
  return `${Math.round(bounds.top)}:${Math.round(bounds.bottom)}:${Math.round(bounds.left)}:${Math.round(bounds.right)}:${bounds.text.length}`
}

/**
 * Panel body mounted by the right-Sidebar slot.
 * @param props - session scope (sessionId, useSession), locale copy, and deps.
 * @returns the review panel.
 */
export function ReviewPanel(props: any): React.ReactNode {
  const { sessionId, t, useSession, deps } = props as { sessionId: unknown; t: (k: string) => string; useSession?: (selector: (snapshot: any) => any) => any; deps: PanelDeps }
  const useTabInfo: (() => any) | undefined = typeof props.useTabInfo === 'function' ? props.useTabInfo : undefined

  // Store lives in a ref: created once per session, disposed on unmount
  // (not inside useMemo, so a discarded render cannot spawn orphan IO).
  const storeRef = useRef<StoreHandle & { key?: unknown }>()
  if (storeRef.current === undefined || storeRef.current.key !== sessionId) {
    storeRef.current?.dispose()
    storeRef.current = Object.assign(
      createStore({
        remote: deps.remote as any,
        sessionId,
        t,
        // The 0.4.0+ file wire is absolute-location based and names the
        // execution host; the store keeps workspace-relative identities and
        // resolves root+host fresh at every call (a Session can move its tool
        // calls to a remote execution host while the panel stays open).
        workspace: () => sessionWorkspace(deps.sessions, sessionId),
      }),
      { key: sessionId },
    )
  }
  const store = storeRef.current
  useEffect(() => () => storeRef.current?.dispose(), [sessionId])
  const st: PanelState = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)

  // `useSession` is the host's snapshot-selector hook: the selector argument is
  // mandatory (the renderer memoizes via useSyncExternalStoreWithSelector).
  // Selecting primitives keeps re-renders minimal.
  const selector = typeof useSession === 'function'
  const running: boolean = selector
    ? useSession((s: { running?: boolean } | undefined) => s?.running === true)
    : false
  const queuedCount: number = selector
    ? useSession((s: { pendingSubmissions?: { text?: string }[] } | undefined) =>
        (s?.pendingSubmissions ?? []).filter(p => typeof p.text === 'string' && p.text.startsWith(`【${t('prompt.tag')}`)).length)
    : 0
  // What the Session currently has queued, as one primitive (cheap equality): lets
  // a send confirm delivery when the reply was lost on a flaky tunnel.
  const queuedBlob: string = selector
    ? useSession((s: { pendingSubmissions?: { text?: string }[] } | undefined) =>
        (s?.pendingSubmissions ?? []).map(p => (typeof p.text === 'string' ? p.text.slice(0, 160) : '')).join('\u0000'))
    : ''
  // Async code (a send spans renders) reads the newest observation through a ref.
  const liveSession = useRef({ running, queuedBlob })
  liveSession.current = { running, queuedBlob }
  // A one-line note under the header: used for a delivery we could not confirm by reply.
  const [notice, setNotice] = useState<string | undefined>()
  useEffect(() => {
    if (notice === undefined) return
    const timer = setTimeout(() => setNotice(undefined), 8000)
    return () => clearTimeout(timer)
  }, [notice])

  // Local image previews: bytes via readBytes → object URLs, cached while the
  // document is open and revoked on switch/unmount. Remote URLs stay as text.
  const imgCache = useRef(new Map<string, string>())
  const imgPending = useRef(new Set<string>())
  const [imgTick, setImgTick] = useState(0)
  useEffect(() => {
    const cache = imgCache.current
    cache.clear()
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url)
      cache.clear()
    }
  }, [st.current])
  const resolveImage = useCallback((relUrl: string): string | undefined => {
    const doc = st.doc
    if (doc === undefined) return undefined
    const key = `${doc.absolutePath}|${relUrl}`
    const hit = imgCache.current.get(key)
    if (hit !== undefined) return hit
    if (!imgPending.current.has(key)) {
      imgPending.current.add(key)
      void (async () => {
        try {
          // `readBytes` resolves a relative location against the absolute
          // base file (the one call that still accepts a relative path) — but
          // it must still name the Session's execution host.
          const hostId = sessionWorkspace(deps.sessions, sessionId)?.hostId
          const r = await (deps.remote as { readBytes?: (s: unknown, l: { path: string; hostId?: string }, o: { baseFile?: string }) => Promise<{ ok: boolean; value?: { data?: Uint8Array | number[] } }> }).readBytes(sessionId, { path: relUrl, ...(hostId === undefined ? {} : { hostId }) }, { baseFile: doc.absolutePath })
          if (r?.ok !== true || r.value?.data === undefined) return
          const bytes = r.value.data instanceof Uint8Array ? r.value.data : Uint8Array.from(r.value.data)
          const type = imageMime(relUrl)
          if (type === undefined || bytes.length === 0) return
          imgCache.current.set(key, URL.createObjectURL(new Blob([bytes], { type })))
          setImgTick(n => n + 1)
        } catch { /* unreadable image keeps the text placeholder */ } finally {
          imgPending.current.delete(key)
        }
      })()
    }
    return undefined
  }, [st.doc, deps, sessionId])

  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const selbarRef = useRef<HTMLDivElement | null>(null)
  const appliedRestore = useRef<string | undefined>()
  const [selMenu, setSelMenu] = useState<SelMenu | undefined>()
  const [dialog, setDialog] = useState<DialogState | undefined>()
  const [showList, setShowList] = useState(false)

  // Reveal an in-document anchor: scroll its heading into view and flash it,
  // the same affordance a cross-file jump gets. The heading is addressed by its
  // ordinal among rendered headings, so a repeated heading is unambiguous.
  const revealHeading = useCallback((index: number): void => {
    const body = bodyRef.current
    if (body === null) return
    const headings = Array.from(body.querySelectorAll<HTMLElement>('[data-je-slug]'))
    const el = headings[index - 1]
    if (el === undefined) return
    try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }) } catch { /* no-op: reveal best-effort */ }
    el.classList.add('je-jump-flash')
    setTimeout(() => el.classList.remove('je-jump-flash'), 1600)
  }, [])

  // The document's anchor table (slugs with repeat suffixes, in render order).
  const anchors = useMemo(() => headingAnchors(st.blocks), [st.blocks])

  // Manuscript-internal links become followable: `#anchor` scrolls to that
  // heading; a relative target resolves against the linking document, a
  // leading `/` against the workspace root. A manuscript opens right here
  // (keeping the panel's relative identity); anything else hands the resource
  // address to the right Sidebar, where the built-in preview (or this panel,
  // when it is claiming files) takes it.
  const resolveLink = useCallback((url: string): { title: string; open: () => void } | undefined => {
    if (url.startsWith('#')) {
      let slug = url.slice(1)
      try { slug = decodeURIComponent(slug) } catch { /* keep the raw text */ }
      if (slug === '') return undefined
      // Exact slug first (repeat suffixes included); then a tolerant pass that
      // ignores `-` so `#a-b` still finds the heading `A.B`. An anchor with no
      // match stays unclickable text rather than promising a dead jump.
      const hit = anchors.find(a => a.slug === slug)
        ?? anchors.find(a => a.slug.replace(/-/g, '') === slug.replace(/-/g, ''))
      if (hit === undefined) return undefined
      return {
        title: `${t('link.anchor')} · ${hit.text} (#${hit.slug})`,
        open: () => revealHeading(hit.index),
      }
    }
    const doc = st.doc
    if (doc === undefined) return undefined
    const workspace = sessionWorkspace(deps.sessions, sessionId)
    const target = resolveDocLink(doc.absolutePath, url, workspace?.root)
    if (target === undefined) return undefined
    const hostId = workspace?.hostId
    return {
      title: target,
      open: () => {
        if (isManuscriptPath(target)) {
          const rel = relativizePath(workspace?.root, target)
          store.open(rel === '' ? target : rel, hostId === undefined ? undefined : { hostId })
        } else deps.openResource?.(fileAddress(sessionId, target, hostId))
      },
    }
  }, [st.doc, anchors, deps, sessionId, store, revealHeading, t])

  // Navigation from openers outside the panel:
  //  - the chat card / in-message chip: openTab('just-edit-review', { params:
  //    { file, line } }) → a page navigation carrying the file in `params`;
  //  - an ordinary file link (agent body, file tree, diff): openResource on the
  //    `dsh-resource://file/session/<id>/<abs path>` address → a resource
  //    navigation whose file lives in the ADDRESS and whose line is in `params`.
  // The revision guard makes each open act once; the jump fires when the target
  // document has actually rendered.
  const tabInfo = useTabInfo !== undefined ? useTabInfo() : undefined
  const navSeen = useRef(0)
  const jumpRef = useRef<{ path: string; line: number } | undefined>()
  useEffect(() => {
    const nav = tabInfo?.tab?.navigation
    if (nav === undefined || typeof nav.revision !== 'number' || nav.revision === navSeen.current) return
    navSeen.current = nav.revision
    const params = nav.params as { file?: unknown; line?: unknown; hostId?: unknown } | undefined
    const fromAddress = parseFileResource(nav.address)
    // An execution host named by the opener: menu params or `?host=` in the
    // resource address.
    const host = typeof params?.hostId === 'string' && params.hostId !== '' ? params.hostId : fromAddress?.hostId
    const workspace = sessionWorkspace(deps.sessions, sessionId)
    const file = typeof params?.file === 'string' && params.file !== ''
      ? params.file
      : fromAddress !== undefined
        // Same host as the panel's Session: track the manuscript by its
        // root-relative path. Another execution host: that host's root is
        // unknown here, so keep the absolute path and route the read to it.
        ? (host !== undefined && host !== workspace?.hostId ? fromAddress.path : relativizePath(workspace?.root, fromAddress.path))
        : undefined
    if (typeof file !== 'string' || file === '') return
    store.open(file, host === undefined ? undefined : { hostId: host })
    if (typeof params?.line === 'number' && Number.isInteger(params.line) && params.line >= 1) {
      jumpRef.current = { path: file, line: params.line }
    }
  }, [tabInfo])
  useEffect(() => {
    const jump = jumpRef.current
    if (jump === undefined || st.current !== jump.path) return
    const body = bodyRef.current
    if (body === null || st.blocks.length === 0) return
    jumpRef.current = undefined
    let target: HTMLElement | null = null
    let best = -1
    for (const el of Array.from(body.querySelectorAll<HTMLElement>('[data-je-s]'))) {
      const s = Number(el.getAttribute('data-je-s'))
      if (s <= jump.line && s > best) { best = s; target = el }
    }
    if (target !== null) {
      // jsdom (and any host without the API) lacks scrollIntoView; guard it so a
      // reveal never throws and trips the panel error boundary. The flash class
      // still marks the target.
      try { target.scrollIntoView({ block: 'start', behavior: 'smooth' }) } catch { /* no-op: reveal best-effort */ }
      const el = target
      el.classList.add('je-jump-flash')
      setTimeout(() => el.classList.remove('je-jump-flash'), 1600)
    }
  }, [st.current, st.blocks])

  const [now, setNow] = useState(() => Date.now())
  const [listQuery, setListQuery] = useState('')
  // List filters: extension group plus include/exclude labels (regular
  // expressions when they compile), kept in this browser like the other panel
  // preferences.
  const [filters, setFilters] = useState<ListFilters>(() => loadFilters())
  const [includeDraft, setIncludeDraft] = useState('')
  const [excludeDraft, setExcludeDraft] = useState('')
  const listBoxRef = useRef<HTMLDivElement | null>(null)
  const [sendMode, setSendMode] = useState<'queue' | 'steer'>(readStoredMode)
  // The scope pick is a preference like the send mode: paragraph by default, then
  // whatever the user last chose.
  const [scope, setScope] = useState<EditScope>(readStoredScope)
  const [customActions, setCustomActions] = useState<CustomAction[]>(readStoredActions)
  const [showActions, setShowActions] = useState(false)
  const [replace, setReplace] = useState(getReplacePreview)
  const toggleReplace = (on: boolean): void => { setReplacePreview(on); setReplace(on) }
  // Live watching on/off: a congested tunnel pauses every stream on the shared
  // Remote mux, so on a flaky link turning it off keeps the panel responsive.
  const [watch, setWatch] = useState(getWatchEnabled)
  const toggleWatch = (on: boolean): void => { setWatchEnabled(on); setWatch(on); storeRef.current?.refreshWatchers() }
  // The plugin detail page edits the same flag; keep this switch in step.
  useEffect(() => subscribeReplace(() => setReplace(getReplacePreview)), [])
  useEffect(() => subscribeWatch(() => setWatch(getWatchEnabled)), [])
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const prevFocus = useRef<HTMLElement | null>(null)

  // Toast freshness window; the 1s tick runs only while it (or a clock) matters.
  const toastTtl = 2600
  const needTick = running || (st.refreshedAt !== undefined && now - st.refreshedAt < toastTtl)
  useEffect(() => {
    if (!needTick) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [needTick])

  // The list used to open itself the first time the panel had files and no
  // document. That made ☰ look broken — the overlay was already up, so the first
  // click appeared to do nothing (and the user had to find the ✕ to get rid of
  // it). The empty document area already carries a 「稿件列表」button, so opening
  // stays one click away and ☰ is now honestly a switch.

  // Global dismissal: outside mousedown closes the selection bar; Escape closes
  // the bar, and closes the dialog (a second Escape within a window when the
  // draft is non-empty, so a stray keypress cannot eat a long description).
  const escArmed = useRef(false)
  useEffect(() => {
    if (selMenu === undefined && dialog === undefined) return
    const onDown = (event: MouseEvent): void => {
      const target = event.target as HTMLElement
      if (selMenu !== undefined && target.closest('.je-selbar') === null) {
        dismissedSel.current = selKeyOf(selMenu.bounds)
        setSelMenu(undefined)
      }
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (dialog !== undefined) {
        if (dialog.description.trim() !== '' && !escArmed.current) {
          escArmed.current = true
          setDialog(d => (d === undefined ? d : { ...d, error: t('dialog.escWarn') }))
          return
        }
        setDialog(undefined)
        window.getSelection()?.removeAllRanges()
      } else {
        if (selMenu !== undefined) dismissedSel.current = selKeyOf(selMenu.bounds)
        setSelMenu(undefined)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      escArmed.current = false
    }
  }, [selMenu, dialog, t])

  // A scroll or resize under the document invalidates the bar's anchor.
  useEffect(() => {
    if (selMenu === undefined) return
    const close = (): void => setSelMenu(undefined)
    bodyRef.current?.addEventListener('scroll', close, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      bodyRef.current?.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [selMenu])

  // Selection menu, shared by mouse-up and `selectionchange` (keyboard
  // selection with Shift+arrows after any focus lands in the text).
  const dismissedSel = useRef<string | undefined>()
  /** The bar's measured size, kept so the next selection is placed in one pass. */
  const selbarSize = useRef({ width: 0, height: 32 })
  const buildSelMenu = (): SelMenu | undefined => {
    const body = bodyRef.current
    const root = rootRef.current
    if (body === null || root === null) return undefined
    const bounds = selectionBounds(body)
    if (bounds === undefined) return undefined
    const box = root.getBoundingClientRect()
    // Panel-local rect; the bar goes under the text (see `selbarPlacement`).
    const rect = {
      left: bounds.left - box.left,
      right: bounds.right - box.left,
      top: bounds.top - box.top,
      bottom: bounds.bottom - box.top,
    }
    const at = selbarPlacement(rect, { width: root.clientWidth, height: root.clientHeight }, selbarSize.current)
    return { bounds, x: at.x, y: at.y }
  }
  const onMouseUp = (): void => {
    const sm = buildSelMenu()
    if (sm === undefined) { setSelMenu(undefined); return }
    dismissedSel.current = undefined
    setSelMenu(sm)
  }
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onSelChange = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const sm = buildSelMenu()
        if (sm === undefined) { setSelMenu(undefined); return }
        const key = selKeyOf(sm.bounds)
        if (dismissedSel.current === key) return
        setSelMenu(sm)
      }, 150)
    }
    document.addEventListener('selectionchange', onSelChange)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('selectionchange', onSelChange)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- buildSelMenu reads refs only
  }, [])

  // Dialog focus trap: Tab cycles inside the dialog; closing restores the
  // previously focused element.
  const dialogOpen = dialog !== undefined
  useEffect(() => {
    if (!dialogOpen) return
    prevFocus.current = document.activeElement as HTMLElement | null
    const onTab = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return
      const dlg = dialogRef.current
      if (dlg === null) return
      const items = Array.from(dlg.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex="0"]'))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement as HTMLElement | null
      const outside = active === null || !dlg.contains(active)
      if (event.shiftKey) {
        if (active === first || outside) { event.preventDefault(); last.focus() }
      } else if (active === last || outside) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onTab)
    return () => {
      document.removeEventListener('keydown', onTab)
      const el = prevFocus.current
      if (el !== null && el.isConnected) { try { el.focus() } catch { /* element may have gone away */ } }
    }
  }, [dialogOpen])

  const shownFiles = useMemo(() => {
    return filterManuscripts(st.files, filters, listQuery)
  }, [listQuery, filters, st.files])

  // One commit of a filter term: the draft box clears, the term becomes a chip.
  const addFilterTerm = (field: 'include' | 'exclude', raw: string): void => {
    const term = raw.trim()
    if (term === '') return
    const next: ListFilters = { ...filters, [field]: Array.from(new Set([...filters[field], term])) }
    setFilters(next)
    saveFilters(next)
    if (field === 'include') setIncludeDraft(''); else setExcludeDraft('')
  }
  const removeFilterTerm = (field: 'include' | 'exclude', term: string): void => {
    const next: ListFilters = { ...filters, [field]: filters[field].filter(x => x !== term) }
    setFilters(next)
    saveFilters(next)
  }
  const setKind = (kind: KindFilter): void => {
    const next: ListFilters = { ...filters, kind }
    setFilters(next)
    saveFilters(next)
  }
  const filtersActive = filters.kind !== 'all' || filters.include.length > 0 || filters.exclude.length > 0

  // Opening the list jumps to the document already on screen: on a long list the
  // next chapter the user wants is right below it, not at the top of the file.
  useEffect(() => {
    if (!showList || st.current === undefined) return
    const rows = listBoxRef.current?.querySelectorAll('[data-je-file]') ?? []
    for (const row of Array.from(rows)) {
      if (row.getAttribute('data-je-file') === st.current) {
        try { row.scrollIntoView({ block: 'center' }) } catch { /* no layout in tests */ }
        break
      }
    }
  }, [showList, st.current])

  // Re-place the bar with its measured size: the width is language-dependent and
  // the height decides whether the below-the-text spot still fits.
  useLayoutEffect(() => {
    const bar = selbarRef.current
    const root = rootRef.current
    if (bar === null || root === null || selMenu === undefined) return
    const size = { width: bar.offsetWidth, height: bar.offsetHeight }
    if (size.width === 0 && size.height === 0) return
    selbarSize.current = size
    const box = root.getBoundingClientRect()
    const at = selbarPlacement(
      {
        left: selMenu.bounds.left - box.left,
        right: selMenu.bounds.right - box.left,
        top: selMenu.bounds.top - box.top,
        bottom: selMenu.bounds.bottom - box.top,
      },
      { width: root.clientWidth, height: root.clientHeight },
      size,
    )
    bar.style.left = `${at.x}px`
    bar.style.top = `${at.y}px`
  }, [selMenu])

  const quoteFor = (bounds: SelectionBounds): { quote: string; fromSource: boolean } => {
    // A few characters picked out of the middle of a paragraph must quote as
    // those characters, not as the paragraph around them. Inside one block, map
    // the selection back to the source; when that mapping is exact the slice
    // keeps any marker the selection actually covers, and when it is not, the
    // selected text itself is quoted (precise, without source markers).
    if (st.doc !== undefined && bounds.blockText !== undefined && bounds.startInBlock !== undefined && bounds.endInBlock !== undefined
      && bounds.coversBlock !== true && bounds.startLine !== undefined && bounds.endLine !== undefined) {
      const blockSource = st.doc.text.split('\n').slice(bounds.startLine - 1, bounds.endLine).join('\n')
      const exact = sourceSliceForSelection(blockSource, bounds.blockText, bounds.startInBlock, bounds.endInBlock)
      if (exact !== undefined && exact.trim().length > 0) return { quote: exact.slice(0, MAX_QUOTE_CHARS), fromSource: true }
      return { quote: bounds.text.slice(0, MAX_QUOTE_CHARS), fromSource: false }
    }
    if (st.doc !== undefined && bounds.startLine !== undefined && bounds.endLine !== undefined) {
      const lines = st.doc.text.split('\n').slice(bounds.startLine - 1, bounds.endLine)
      const src = lines.join('\n').trim()
      if (src.length > 0) return { quote: src.slice(0, MAX_QUOTE_CHARS), fromSource: true }
    }
    return { quote: bounds.text.slice(0, MAX_QUOTE_CHARS), fromSource: false }
  }

  const openDialog = (action: ReviewAction): void => {
    if (selMenu === undefined) return
    const { quote, fromSource } = quoteFor(selMenu.bounds)
    setDialog({ action, bounds: selMenu.bounds, quote, fromSource, description: '', scope, instruction: action.instruction, sending: false })
    setSelMenu(undefined)
  }

  const send = async (): Promise<void> => {
    if (dialog === undefined || dialog.sending) return
    const actionLabel = dialog.action.label ?? t(dialog.action.labelKey)
    const copy = {
      tag: t('prompt.tag'),
      file: t('prompt.file'),
      lines: t('prompt.lines'),
      instruction: (dialog.instruction ?? t('prompt.instruction')).replace('{action}', actionLabel),
      quoteStart: t('prompt.quoteStart'),
      quoteEnd: t('prompt.quoteEnd'),
      descriptionLabel: t('prompt.descriptionLabel'),
      emptyDescription: t('prompt.emptyDescription'),
      // How (action nuance) and how far (chosen scope) are separate lines: the
      // scope used to be welded into the action wording and could not be changed.
      actionNotes: {
        modify: t('action.note.modify'),
        insert: t('action.note.insert'),
        delete: t('action.note.delete'),
        // Custom actions carry their own instruction, so they land here.
        default: t('action.note.default'),
      },
      scopes: Object.fromEntries(EDIT_SCOPES.map(s => [s, t(`scope.line.${s}`)])),
    }
    const text = buildReviewMessage({
      action: dialog.action,
      actionLabel,
      path: st.current ?? '',
      startLine: dialog.bounds.startLine,
      endLine: dialog.bounds.endLine,
      selection: dialog.quote,
      description: dialog.description,
      scope: dialog.scope,
      copy,
    })
    setDialog({ ...dialog, sending: true, error: undefined })
    try {
      const binding = deps.sessions.binding(sessionId)
      if (binding === undefined) {
        setDialog(d => (d === undefined ? d : { ...d, sending: false, error: t('dialog.unavailable') }))
        return
      }
      // Steer interrupts the running turn; when idle it falls back to queue
      // (matching the official client's placement rule).
      const mode = sendMode === 'steer' && running ? 'steer' : 'queue'
      // A prompt answers at *insertion*, so an unanswered call means the reply was
      // lost (typical through a tunnel), not that the agent is slow. `submitWithRecovery`
      // re-sends the identical request (the Host accepts it once) and falls back to
      // observing whether the Session took it, instead of spinning on "sending".
      const wasRunning = liveSession.current.running
      const marker = text.slice(0, 160)
      const outcome = await submitWithRecovery({
        send: () => binding.session.prompt([{ type: 'text', text }], mode),
        landed: () => liveSession.current.queuedBlob.includes(marker)
          || (liveSession.current.running && !wasRunning),
      })
      if (outcome.kind === 'error') {
        // A transport failure ("Failed to fetch", "NetworkError") says nothing the
        // user can act on and hides the real question: did the request get through?
        const transport = /failed to fetch|networkerror|ERR_NETWORK|load failed/i.test(outcome.message)
        const shown = outcome.message ? (transport ? `${t('dialog.networkLost')}\n(${outcome.message})` : outcome.message) : t('dialog.noReply')
        setDialog(d => (d === undefined ? d : { ...d, sending: false, error: shown }))
        return
      }
      setDialog(undefined)
      window.getSelection()?.removeAllRanges()
      if (outcome.kind === 'landed') setNotice(t('dialog.lostReply'))
    } catch (error) {
      setDialog(d => (d === undefined ? d : { ...d, sending: false, error: String((error as Error)?.message ?? error) }))
    }
  }

  // Reading anchor: when a silent reload replaces blocks, keep the block that
  // sat at the container's middle in place, so edited insertions elsewhere do
  // not drag the paragraph the user is reading off-screen.
  const lastBlocksRef = useRef(st.blocks)
  const anchorRef = useRef<{ line: number; top: number } | undefined>()
  useLayoutEffect(() => {
    const body = bodyRef.current
    if (body === null) return
    if (st.blocks !== lastBlocksRef.current) {
      lastBlocksRef.current = st.blocks
      const anchor = anchorRef.current
      if (anchor !== undefined && st.changedRanges.length > 0) {
        const el = body.querySelector(`[data-je-s="${anchor.line}"]`) as HTMLElement | null
        if (el !== null) {
          const box = body.getBoundingClientRect()
          const newTop = el.getBoundingClientRect().top - box.top + body.scrollTop
          const delta = newTop - anchor.top
          if (Math.abs(delta) > 2) body.scrollTop += delta
        }
      }
      anchorRef.current = undefined
    }
  }, [st.blocks, st.changedRanges])

  const changedStarts = useMemo(() => {
    const set = new Set<number>()
    for (const b of st.blocks) {
      for (const r of st.changedRanges) {
        if (b.start <= r.end && b.end >= r.start) { set.add(b.start); break }
      }
    }
    return set
  }, [st.changedRanges, st.blocks])

  // Render the document memoized: status ticks must not re-render long books.
  const docEl = useMemo(
    () => renderBlocks(st.blocks, { changedStarts, resolveImage, resolveLink }),
    [st.blocks, changedStarts, resolveImage, resolveLink, imgTick],
  )

  const recordAnchor = useCallback((): void => {
    const body = bodyRef.current
    if (body === null) return
    const box = body.getBoundingClientRect()
    const mid = box.top + box.height / 2
    const els = Array.from(body.querySelectorAll<HTMLElement>('[data-je-s]'))
    let best: { line: number; top: number } | undefined
    let bestDist = Infinity
    for (const el of els) {
      const r = el.getBoundingClientRect()
      const dist = Math.abs(r.top + Math.min(r.height, 60) / 2 - mid)
      if (dist < bestDist) {
        bestDist = dist
        best = { line: Number(el.getAttribute('data-je-s')), top: r.top - box.top + body.scrollTop }
      }
    }
    anchorRef.current = best
  }, [])

  // Keep the reading anchor warm: it records the block at the container middle
  // (in content coordinates) after each render and whenever the user scrolls.
  useEffect(() => {
    const body = bodyRef.current
    if (body === null) return
    let raf = 0
    const onScroll = (): void => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        recordAnchor()
        if (bodyRef.current !== null) store.saveScroll(bodyRef.current.scrollTop)
      })
    }
    body.addEventListener('scroll', onScroll, { passive: true })
    recordAnchor()
    return () => {
      body.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [st.blocks, recordAnchor, store])

  // Apply the remembered scroll offset once per restored open.
  useEffect(() => {
    if (st.docStatus !== 'ready' || st.restoreScroll === undefined || st.current === undefined) return
    const key = `${st.current}:${st.restoreScroll}`
    if (appliedRestore.current === key) return
    appliedRestore.current = key
    const body = bodyRef.current
    if (body !== null) body.scrollTop = st.restoreScroll
  }, [st.docStatus, st.restoreScroll, st.current])

  // Jump the viewport to the first changed block (from the "updated" toast).
  const jumpToFirstChange = (): void => {
    const body = bodyRef.current
    if (body === null || st.changedRanges.length === 0) return
    const range = st.changedRanges[0]
    const block = st.blocks.find(b => b.start <= range.end && b.end >= range.start)
    if (block === undefined) return
    const el = body.querySelector(`[data-je-s="${block.start}"]`)
    if (el !== null) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  return (
    <div className="je-root" data-je-panel ref={rootRef}>
      <style>{styles as unknown as string}</style>

      <div className="je-bar">
        <span className={`je-dot ${running ? 'je-dot-run' : 'je-dot-idle'}`} aria-hidden="true" />
        <span className="je-status">{running ? t('status.running') : t('status.idle')}</span>
        {queuedCount > 0 && <span className="je-queued" title={t('status.queued')}>⏳{queuedCount}</span>}
        <span className="je-spacer" />
        {st.current !== undefined && (
          <span className={`je-watch ${st.watching ? 'je-watch-on' : 'je-watch-off'}`} title={st.watching ? t('watch.on') : t('watch.off')}>
            {st.watching ? '⦿' : '◌'}
          </span>
        )}
        {/* Opening the list must not re-walk the tree: on a remote link a walk is
            one round trip per directory. The ⟳ inside the list does that on demand. */}
        {/* Both are switches, not one-way openers: a control that only opens is a
            second click the user has to hunt for elsewhere (the ✕ inside). */}
        <button
          type="button"
          className={`je-btn ${showList ? 'je-btn-on' : ''}`}
          aria-expanded={showList}
          onClick={() => {
            const next = !showList
            setShowList(next)
            if (next) {
              setShowActions(false)
              // Opening must not re-walk the tree (one round trip per directory
              // on a remote link); an empty list is the one case that needs it.
              if (st.files.length === 0) store.refreshList()
            }
          }}
          title={t('list.title')}
        >☰</button>
        <button
          type="button"
          className={`je-btn ${showActions ? 'je-btn-on' : ''}`}
          aria-expanded={showActions}
          onClick={() => { const next = !showActions; setShowActions(next); if (next) setShowList(false) }}
          title={t('settings.title')}
        >⚙</button>
        {st.current !== undefined && (
          <button type="button" className="je-btn" onClick={() => { recordAnchor(); store.reload() }} title={t('doc.reload')}>⟳</button>
        )}
      </div>

      {notice !== undefined && <div className="je-msg je-notice" role="status">{notice}</div>}

      {showActions && (
        <div className="je-listbox" role="group" aria-label={t('settings.title')}>
          <div className="je-listbox-head">
            <span>{t('settings.title')}</span>
            <span className="je-spacer" />
            <button type="button" className="je-btn" onClick={() => setShowActions(false)} aria-label={t('list.close')}>✕</button>
          </div>
          <div className="je-settings-row">
            <span className="je-hint">{t('settings.replace')}</span>
            <span className="je-spacer" />
            <button type="button" className={`je-seg ${!replace ? 'je-seg-on' : ''}`} onClick={() => toggleReplace(false)}>{t('settings.off')}</button>
            <button type="button" className={`je-seg ${replace ? 'je-seg-on' : ''}`} onClick={() => toggleReplace(true)}>{t('settings.on')}</button>
          </div>
            <div className="je-note">{t('settings.replaceHint')}</div>
            <div className="je-settings-row">
              <span className="je-hint">{t('settings.watch')}</span>
              <span className="je-spacer" />
              <button type="button" className={`je-seg ${watch ? 'je-seg-on' : ''}`} onClick={() => toggleWatch(true)}>{t('settings.on')}</button>
              <button type="button" className={`je-seg ${!watch ? 'je-seg-on' : ''}`} onClick={() => toggleWatch(false)}>{t('settings.off')}</button>
            </div>
            <div className="je-note">{t('settings.watchHint')}</div>
          <div className="je-settings-row"><span className="je-hint">{t('action.editTitle')}</span></div>
          <div className="je-note">{t('action.editHint')}</div>
          {customActions.map(a => (
            <div key={a.id} className="je-action-row">
              <input
                className="je-input je-action-label"
                value={a.label}
                placeholder={t('action.labelPlaceholder')}
                onChange={e => { const next = customActions.map(x => x.id === a.id ? { ...x, label: e.target.value } : x); setCustomActions(next); persistActions(next) }}
              />
              <input
                className="je-input je-action-instr"
                value={a.instruction}
                placeholder={t('action.instructionPlaceholder').replace('{action}', a.label || t('action.custom'))}
                onChange={e => { const next = customActions.map(x => x.id === a.id ? { ...x, instruction: e.target.value } : x); setCustomActions(next); persistActions(next) }}
              />
              <button
                type="button"
                className="je-btn"
                title={t('action.remove')}
                onClick={() => { const next = customActions.filter(x => x.id !== a.id); setCustomActions(next); persistActions(next) }}
              >✕</button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="je-btn2"
              onClick={() => { const next = [...customActions, { id: `c${Date.now().toString(36)}`, label: '', instruction: '' }]; setCustomActions(next); persistActions(next) }}
            >+ {t('action.add')}</button>
          </div>
          <div className="je-settings-row">
            <span className="je-hint">{t('settings.version')}</span>
            <span className="je-spacer" />
            <span className="je-note" title={t('settings.versionHint')}>v{PLUGIN_VERSION}</span>
          </div>
        </div>
      )}

      {showList && (
        <div className="je-listbox" role="navigation" aria-label={t('list.title')} ref={listBoxRef}>
          <div className="je-listbox-head">
            <span>{t('list.title')}</span>
            <button
              type="button"
              className="je-btn"
              onClick={() => store.refreshList()}
              title={t('list.refresh')}
              aria-label={t('list.refresh')}
            >⟳</button>
            <input
              className="je-search"
              type="search"
              value={listQuery}
              placeholder={t('list.search')}
              aria-label={t('list.search')}
              onChange={e => setListQuery(e.target.value)}
            />
            {listQuery.trim() !== '' && <span className="je-note">{shownFiles.length}/{st.files.length}</span>}
            {st.listTruncated && <span className="je-note">· {t('list.truncated')}</span>}
            {st.listErrors > 0 && (
              <span className="je-note" title={(st.listErrorDetails ?? []).join('\n')}>· {t('list.partialErrors').replace('{n}', String(st.listErrors))}</span>
            )}
            <span className="je-spacer" />
            <button type="button" className="je-btn" onClick={() => setShowList(false)} aria-label={t('list.close')}>✕</button>
          </div>
          <div className="je-filterrow">
            <select
              className="je-select"
              value={filters.kind}
              aria-label={t('list.kind')}
              onChange={e => setKind(e.target.value as KindFilter)}
            >
              <option value="all">{t('list.kind.all')}</option>
              <option value="md">{t('list.kind.md')}</option>
              <option value="txt">{t('list.kind.txt')}</option>
            </select>
            <span className="je-chips">
              {filters.include.map(term => (
                <button key={term} type="button" className="je-chip" title={t('list.chipRemove')} onClick={() => removeFilterTerm('include', term)}>{term} ✕</button>
              ))}
            </span>
            <input
              className="je-search je-filterinput"
              type="text"
              value={includeDraft}
              placeholder={t('list.includePlaceholder')}
              aria-label={t('list.include')}
              onChange={e => setIncludeDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addFilterTerm('include', includeDraft) } }}
            />
            <span className="je-chips">
              {filters.exclude.map(term => (
                <button key={term} type="button" className="je-chip je-chip-out" title={t('list.chipRemove')} onClick={() => removeFilterTerm('exclude', term)}>{term} ✕</button>
              ))}
            </span>
            <input
              className="je-search je-filterinput"
              type="text"
              value={excludeDraft}
              placeholder={t('list.excludePlaceholder')}
              aria-label={t('list.exclude')}
              onChange={e => setExcludeDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addFilterTerm('exclude', excludeDraft) } }}
            />
            {filtersActive && (
              <button type="button" className="je-btn" onClick={() => { setFilters(EMPTY_FILTERS); saveFilters(EMPTY_FILTERS) }}>{t('list.clearFilters')}</button>
            )}
          </div>
          {st.listScanning && (
            <div className="je-msg">
              {st.files.length > 0
                ? t('list.scanning').replace('{n}', String(st.listDirs))
                : t('list.loading')}
              <div
                className="je-progress"
                role="progressbar"
                aria-label={t('list.scanning').replace('{n}', String(st.listDirs))}
                aria-valuemin={0}
                aria-valuemax={MAX_WALK_CALLS}
                aria-valuenow={st.listDirs}
              >
                {/* One listing per directory, capped, so the cap is the scale. */}
                <span className="je-progress-fill" style={{ width: `${Math.max(3, Math.min(100, Math.round((st.listDirs / MAX_WALK_CALLS) * 100)))}%` }} />
              </div>
              {st.listCachedAt !== undefined && <span className="je-note">{t('list.cached')}</span>}
              <button type="button" className="je-btn" onClick={() => store.cancelList()}>{t('list.cancel')}</button>
            </div>
          )}
          {st.listStatus === 'error' && (
            <div className="je-msg">{t('list.error')}
              <button type="button" className="je-btn" onClick={() => store.retry()}>{t('list.retry')}</button>
            </div>
          )}
          {st.listStatus === 'ready' && st.files.length === 0 && (
            <div className="je-msg">
              {t('list.empty')}
              {(st.listErrorDetails ?? []).length > 0 && (
                <div className="je-note je-empty-detail">
                  {st.listErrorDetails!.map(d => <div key={d}>{d}</div>)}
                  <button type="button" className="je-btn" onClick={() => store.retry()}>{t('list.retry')}</button>
                </div>
              )}
            </div>
          )}
          <ul className="je-files">
            {(listQuery.trim() !== '' || filtersActive) && shownFiles.length === 0 && (
              <li><div className="je-msg">{t('list.searchEmpty')}</div></li>
            )}
            {shownFiles.map(f => (
              <li key={f.path}>
                <button
                  type="button"
                  data-je-file={f.path}
                  className={`je-file ${st.current === f.path ? 'je-file-on' : ''}`}
                  onClick={() => { recordAnchor(); store.open(f.path); setShowList(false) }}
                >
                  <span className="je-file-path">{f.path}</span>
                  {f.size !== undefined && <span className="je-file-size">{formatBytes(f.size)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {st.current !== undefined && (
        <div className="je-crumb" title={st.current}>
          <span className="je-crumb-path">{st.current}</span>
          {st.doc !== undefined && <span className="je-crumb-meta">{st.doc.lines} {t('doc.lines')}</span>}
        </div>
      )}

      <div className="je-body" ref={bodyRef} onMouseUp={onMouseUp}>
        {st.docStatus === 'none' && st.current === undefined && (
          <div className="je-msg">
            {t('doc.notSelected')}
            <button type="button" className="je-btn" onClick={() => setShowList(true)}>{t('list.title')}</button>
          </div>
        )}
        {st.docStatus === 'loading' && <div className="je-msg">{t('doc.loading')}</div>}
        {st.docStatus === 'missing' && (
          <div className="je-msg">
            {t('doc.missing')}
            <button type="button" className="je-btn" onClick={() => store.retry()}>{t('doc.retryLoad')}</button>
            <button type="button" className="je-btn" onClick={() => setShowList(true)}>{t('list.title')}</button>
          </div>
        )}
        {st.docError !== undefined && st.docStatus === 'ready' && <div className="je-note">{st.docError}</div>}
        {/* A background refresh that failed or read a mid-write empty file: the
            text on screen is the last good one, and this says so with a way out. */}
        {st.docRefreshError !== undefined && st.docStatus === 'ready' && (
          <div className="je-msg je-notice" role="status">
            {st.docRefreshError}
            <button type="button" className="je-btn" onClick={() => { recordAnchor(); store.reload() }}>{t('doc.reload')}</button>
          </div>
        )}
        {st.docStatus === 'ready' && (
          <article className="je-doc">
            {st.frontmatter !== undefined && st.frontmatter.trim() !== '' && (
              <details className="je-fm"><summary>{t('doc.frontmatter')}</summary><pre>{st.frontmatter}</pre></details>
            )}
            {docEl}
            {st.doc?.truncated === true && <div className="je-note">{t('doc.truncated')}</div>}
          </article>
        )}
      </div>

      {st.refreshedAt !== undefined && now - st.refreshedAt < toastTtl && (
        <div className="je-toast" role="status">
          {t('status.updated')}
          {st.changedRanges.length > 0 && (
            <button type="button" className="je-btn" onClick={jumpToFirstChange}>{t('status.viewChanges')}</button>
          )}
        </div>
      )}

      {selMenu !== undefined && (
        <div className="je-selbar" ref={selbarRef} style={{ left: selMenu.x, top: selMenu.y }} role="toolbar">
          {[...REVIEW_ACTIONS, ...customActions
            .filter(a => a.label.trim() !== '' && a.instruction.trim() !== '')
            .map(a => ({ id: a.id, labelKey: '', label: a.label, instruction: a.instruction }))].map(a => (
            <button key={a.id} type="button" className="je-selbtn" onMouseDown={e => e.preventDefault()} onClick={() => openDialog(a)}>{a.label ?? t(a.labelKey)}</button>
          ))}
        </div>
      )}

      {dialog !== undefined && (
        <div className="je-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { setDialog(undefined); window.getSelection()?.removeAllRanges() } }}>
          <div className="je-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('dialog.title')}>
            <div className="je-dialog-head">{t('dialog.title').replace('{action}', dialog.action.label ?? t(dialog.action.labelKey))}</div>
            <div className="je-dialog-meta">
              {st.current}{dialog.bounds.startLine !== undefined ? ` · ${t('prompt.lines')} ${dialog.bounds.startLine}${dialog.bounds.endLine !== undefined && dialog.bounds.endLine !== dialog.bounds.startLine ? `–${dialog.bounds.endLine}` : ''}` : ''}{dialog.fromSource ? ` · ${t('dialog.sourceQuote')}` : ` · ${t('dialog.pickedQuote')}`}
            </div>
            <div className="je-dquote">{dialog.quote.length > 600 ? `${dialog.quote.slice(0, 600)}…` : dialog.quote}</div>
            <textarea
              className="je-input"
              autoFocus
              rows={4}
              placeholder={t('dialog.descriptionPlaceholder')}
              value={dialog.description}
              onChange={e => { escArmed.current = false; setDialog(d => (d === undefined ? d : { ...d, description: e.target.value, error: undefined })) }}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !dialog.sending) void send() }}
            />
            {dialog.error !== undefined && <div className="je-error">{dialog.error}</div>}
            <div className="je-mode">
              <span className="je-hint">{t('dialog.mode')}</span>
              <button type="button" className={`je-seg ${sendMode === 'queue' ? 'je-seg-on' : ''}`} onClick={() => { setSendMode('queue'); storeMode('queue') }}>{t('mode.queue')}</button>
              <button type="button" className={`je-seg ${sendMode === 'steer' ? 'je-seg-on' : ''}`} disabled={!running} title={running ? t('mode.steerHint') : t('mode.steerIdle')} onClick={() => { setSendMode('steer'); storeMode('steer') }}>{t('mode.steer')}</button>
              {sendMode === 'steer' && !running && <span className="je-note">{t('mode.steerIdle')}</span>}
            </div>
            <div className="je-settings-row">
              <span className="je-hint" title={t('scope.hint')}>{t('scope.label')}</span>
              <span className="je-spacer" />
              {EDIT_SCOPES.map(s => (
                <button
                  key={s}
                  type="button"
                  className={`je-seg ${dialog.scope === s ? 'je-seg-on' : ''}`}
                  title={t(`scope.line.${s}`)}
                  aria-pressed={dialog.scope === s}
                  onClick={() => { setDialog({ ...dialog, scope: s }); setScope(s); storeScope(s) }}
                >{t(`scope.${s}`)}</button>
              ))}
            </div>
            <div className="je-dialog-actions">
              <span className="je-hint">{t('dialog.hint')}</span>
              <button type="button" className="je-btn2" onClick={() => { setDialog(undefined); window.getSelection()?.removeAllRanges() }}>{t('dialog.cancel')}</button>
              <button type="button" className="je-btn2 je-btn2-primary" disabled={dialog.sending} onClick={() => void send()}>
                {dialog.sending ? t('dialog.sending') : t('dialog.send')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Human-readable byte size. */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** MIME type for inline image previews, by extension; undefined = not previewable. */
function imageMime(path: string): string | undefined {
  const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  switch (ext) {
    case 'png': return 'image/png'
    case 'jpg': case 'jpeg': return 'image/jpeg'
    case 'gif': return 'image/gif'
    case 'webp': return 'image/webp'
    case 'bmp': return 'image/bmp'
    case 'svg': return 'image/svg+xml'
    case 'avif': return 'image/avif'
    default: return undefined
  }
}

/**
 * Render-failure guard: turns a crash inside the panel into a readable card
 * instead of an empty div (host error boundaries would otherwise swallow it).
 */
export class PanelBoundary extends React.Component<{ t: (key: string) => string; children?: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error }
  }
  render(): React.ReactNode {
    const e = this.state.error
    if (e === undefined) return this.props.children ?? null
    return (
      <div className="je-crash">
        <div>{this.props.t('panel.error')}</div>
        <pre>{String(e.message ?? e)}{(e.stack ?? '').split('\n').slice(1, 4).join('\n')}</pre>
      </div>
    )
  }
}
