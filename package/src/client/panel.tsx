/** The review panel view: status header, manuscript list, rendered document, selection bar, dialog. */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import styles from './panel.module.css'
import { createStore } from './store.ts'
import type { PanelState, StoreHandle } from './store.ts'
import { renderBlocks } from './markdown/render.tsx'
import { selectionBounds } from './selection.ts'
import type { SelectionBounds } from './selection.ts'
import { buildReviewMessage, REVIEW_ACTIONS } from './prompt.ts'
import type { ReviewAction } from './prompt.ts'

/** Panel dependencies captured by `apply` (stable per activation; see index.ts). */
export interface PanelDeps {
  remote: unknown
  sessions: { binding(id: unknown): { session: { prompt(content: { type: string; text: string }[], mode: 'queue' | 'steer', signal?: AbortSignal): Promise<{ ok: boolean; error?: { message: string } }> } } | undefined }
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
  error?: string
  sending: boolean
}

/** Upper bound on the quoted passage sent into the prompt. */
const MAX_QUOTE_CHARS = 8000

/**
 * Panel body mounted by the right-Sidebar slot.
 * @param props - session scope (sessionId, useSession), locale copy, and deps.
 * @returns the review panel.
 */
export function ReviewPanel(props: any): React.ReactNode {
  const { sessionId, t, useSession, deps } = props as { sessionId: unknown; t: (k: string) => string; useSession?: (selector: (snapshot: any) => any) => any; deps: PanelDeps }

  // Store lives in a ref: created once per session, disposed on unmount
  // (not inside useMemo, so a discarded render cannot spawn orphan IO).
  const storeRef = useRef<StoreHandle & { key?: unknown }>()
  if (storeRef.current === undefined || storeRef.current.key !== sessionId) {
    storeRef.current?.dispose()
    storeRef.current = Object.assign(
      createStore({ remote: deps.remote as any, sessionId, t }),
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
          const r = await (deps.remote as { readBytes?: (s: unknown, p: string, o: { baseFile?: string }) => Promise<{ ok: boolean; value?: { data?: Uint8Array | number[] } }> }).readBytes(sessionId, relUrl, { baseFile: doc.absolutePath })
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
  const listAutoOpened = useRef(false)
  const [now, setNow] = useState(() => Date.now())

  // Toast freshness window; the 1s tick runs only while it (or a clock) matters.
  const toastTtl = 2600
  const needTick = running || (st.refreshedAt !== undefined && now - st.refreshedAt < toastTtl)
  useEffect(() => {
    if (!needTick) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [needTick])

  // Auto-open the list exactly once when there is nothing to show instead.
  useEffect(() => {
    if (st.listStatus === 'ready' && !listAutoOpened.current && st.docStatus === 'none' && st.current === undefined && st.files.length > 0) {
      listAutoOpened.current = true
      setShowList(true)
    }
  }, [st.listStatus, st.docStatus, st.current, st.files.length])

  // Global dismissal: outside mousedown closes the selection bar; Escape closes
  // the bar, and closes the dialog (a second Escape within a window when the
  // draft is non-empty, so a stray keypress cannot eat a long description).
  const escArmed = useRef(false)
  useEffect(() => {
    if (selMenu === undefined && dialog === undefined) return
    const onDown = (event: MouseEvent): void => {
      const target = event.target as HTMLElement
      if (selMenu !== undefined && target.closest('.je-selbar') === null) setSelMenu(undefined)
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

  const onMouseUp = (): void => {
    const body = bodyRef.current
    const root = rootRef.current
    if (body === null || root === null) return
    const bounds = selectionBounds(body)
    if (bounds === undefined) { setSelMenu(undefined); return }
    const box = root.getBoundingClientRect()
    const below = bounds.top - box.top < 44
    const x = (bounds.left + bounds.right) / 2 - box.left
    const y = below ? bounds.bottom - box.top + 8 : bounds.top - box.top - 40
    setSelMenu({ bounds, x, y })
  }

  // Clamp the bar inside the panel using its measured width (language-dependent).
  useLayoutEffect(() => {
    const bar = selbarRef.current
    const root = rootRef.current
    if (bar === null || root === null || selMenu === undefined) return
    const w = bar.offsetWidth
    const max = Math.max(4, root.clientWidth - w - 8)
    const left = Math.min(Math.max(4, selMenu.x - w / 2), max)
    bar.style.left = `${left}px`
  }, [selMenu])

  const quoteFor = (bounds: SelectionBounds): { quote: string; fromSource: boolean } => {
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
    setDialog({ action, bounds: selMenu.bounds, quote, fromSource, description: '', sending: false })
    setSelMenu(undefined)
  }

  const send = async (): Promise<void> => {
    if (dialog === undefined || dialog.sending) return
    const actionLabel = t(dialog.action.labelKey)
    const copy = {
      tag: t('prompt.tag'),
      file: t('prompt.file'),
      lines: t('prompt.lines'),
      instruction: t('prompt.instruction').replace('{action}', actionLabel),
      quoteStart: t('prompt.quoteStart'),
      quoteEnd: t('prompt.quoteEnd'),
      descriptionLabel: t('prompt.descriptionLabel'),
      emptyDescription: t('prompt.emptyDescription'),
      constraints: { modify: t('prompt.constraint.modify'), adjust: t('prompt.constraint.adjust'), delete: t('prompt.constraint.delete') },
    }
    const text = buildReviewMessage({
      action: dialog.action,
      actionLabel,
      path: st.current ?? '',
      startLine: dialog.bounds.startLine,
      endLine: dialog.bounds.endLine,
      selection: dialog.quote,
      description: dialog.description,
      copy,
    })
    setDialog({ ...dialog, sending: true, error: undefined })
    try {
      const binding = deps.sessions.binding(sessionId)
      if (binding === undefined) {
        setDialog(d => (d === undefined ? d : { ...d, sending: false, error: t('dialog.unavailable') }))
        return
      }
      const result = await binding.session.prompt([{ type: 'text', text }], 'queue')
      if (!result.ok) {
        setDialog(d => (d === undefined ? d : { ...d, sending: false, error: result.error?.message ?? t('dialog.failed') }))
        return
      }
      setDialog(undefined)
      window.getSelection()?.removeAllRanges()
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
    () => renderBlocks(st.blocks, { changedStarts, resolveImage }),
    [st.blocks, changedStarts, resolveImage, imgTick],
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
        <button type="button" className="je-btn" onClick={() => { store.refreshList(); setShowList(true) }} title={t('list.title')}>☰</button>
        {st.current !== undefined && (
          <button type="button" className="je-btn" onClick={() => { recordAnchor(); store.open(st.current as string) }} title={t('doc.reload')}>⟳</button>
        )}
      </div>

      {showList && (
        <div className="je-listbox" role="navigation" aria-label={t('list.title')}>
          <div className="je-listbox-head">
            <span>{t('list.title')}</span>
            {st.listTruncated && <span className="je-note">· {t('list.truncated')}</span>}
            {st.listErrors > 0 && (
              <span className="je-note" title={(st.listErrorDetails ?? []).join('\n')}>· {t('list.partialErrors').replace('{n}', String(st.listErrors))}</span>
            )}
            <span className="je-spacer" />
            <button type="button" className="je-btn" onClick={() => setShowList(false)} aria-label={t('list.close')}>✕</button>
          </div>
          {st.listStatus === 'loading' && <div className="je-msg">{t('list.loading')}</div>}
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
            {st.files.map(f => (
              <li key={f.path}>
                <button
                  type="button"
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
          {REVIEW_ACTIONS.map(a => (
            <button key={a.id} type="button" className="je-selbtn" onMouseDown={e => e.preventDefault()} onClick={() => openDialog(a)}>{t(a.labelKey)}</button>
          ))}
        </div>
      )}

      {dialog !== undefined && (
        <div className="je-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { setDialog(undefined); window.getSelection()?.removeAllRanges() } }}>
          <div className="je-dialog" role="dialog" aria-modal="true" aria-label={t('dialog.title')}>
            <div className="je-dialog-head">{t('dialog.title').replace('{action}', t(dialog.action.labelKey))}</div>
            <div className="je-dialog-meta">
              {st.current}{dialog.bounds.startLine !== undefined ? ` · ${t('prompt.lines')} ${dialog.bounds.startLine}${dialog.bounds.endLine !== undefined && dialog.bounds.endLine !== dialog.bounds.startLine ? `–${dialog.bounds.endLine}` : ''}` : ''}{dialog.fromSource ? ` · ${t('dialog.sourceQuote')}` : ''}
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
