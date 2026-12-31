/** The review panel view: status header, manuscript list, rendered document, selection bar, dialog. */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import styles from './panel.module.css'
import { createStore } from './store.ts'
import type { PanelState } from './store.ts'
import { renderBlocks } from './markdown/render.tsx'
import { selectionBounds } from './selection.ts'
import type { SelectionBounds } from './selection.ts'
import { buildReviewMessage, REVIEW_ACTIONS } from './prompt.ts'
import type { ReviewAction } from './prompt.ts'

/** Panel dependencies captured by `apply` (see index.ts). */
export interface PanelDeps {
  remote: unknown
  sessions: { binding(id: unknown): { session: { prompt(content: { type: string; text: string }[], mode: 'queue' | 'steer', signal?: AbortSignal): Promise<{ ok: boolean; error?: { message: string } }> } } | undefined }
}

/** One open selection-menu occurrence, in panel-local coordinates. */
interface SelMenu {
  bounds: SelectionBounds
  x: number
  y: number
  below: boolean
}

/** One open request dialog. */
interface DialogState {
  action: ReviewAction
  bounds: SelectionBounds
  description: string
  error?: string
  sending: boolean
}

/**
 * Panel body mounted by the right-Sidebar slot.
 * @param props - session scope (sessionId, useSession), locale copy, and deps.
 * @returns the review panel.
 */
export function ReviewPanel(props: any): React.ReactNode {
  const { sessionId, t, useSession, deps } = props as { sessionId: unknown; t: (k: string) => string; useSession?: () => any; deps: PanelDeps }
  const store = useMemo(() => createStore({ remote: deps.remote as any, sessionId, t }), [sessionId, deps])
  useEffect(() => () => store.dispose(), [store])
  const st: PanelState = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)

  const snap = useSession !== undefined ? useSession() : undefined
  const running: boolean = snap?.running === true
  const queuedCount: number = (snap?.pendingSubmissions ?? []).filter(
    (p: { text?: string }) => typeof p.text === 'string' && p.text.startsWith(`【${t('prompt.tag')}`),
  ).length

  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const [selMenu, setSelMenu] = useState<SelMenu | undefined>()
  const [dialog, setDialog] = useState<DialogState | undefined>()
  const [showList, setShowList] = useState<boolean>(st.docStatus !== 'ready')
  const [now, setNow] = useState(() => Date.now())

  // Toast lifetime + running clock.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const updatedFresh = st.refreshedAt !== undefined && now - st.refreshedAt < 4000

  // Dismiss the selection bar on outside click or Escape.
  useEffect(() => {
    if (selMenu === undefined && dialog === undefined) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { setSelMenu(undefined); setDialog(d => (d !== undefined ? undefined : d)) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selMenu, dialog])

  const onMouseUp = (): void => {
    const body = bodyRef.current
    const root = rootRef.current
    if (body === null || root === null) return
    const bounds = selectionBounds(body)
    if (bounds === undefined) { setSelMenu(undefined); return }
    const box = root.getBoundingClientRect()
    const below = bounds.top < 40
    const x = Math.min(Math.max(8, (bounds.left + bounds.right) / 2 - box.left), Math.max(8, box.width - 150))
    const y = below ? bounds.bottom - box.top + 8 : bounds.top - box.top - 40
    setSelMenu({ bounds, x, y, below })
  }

  const openDialog = (action: ReviewAction): void => {
    if (selMenu === undefined) return
    setDialog({ action, bounds: selMenu.bounds, description: '', sending: false })
    setSelMenu(undefined)
  }

  const send = async (): Promise<void> => {
    if (dialog === undefined) return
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
      selection: dialog.bounds.text,
      description: dialog.description,
      copy,
    })
    setDialog({ ...dialog, sending: true, error: undefined })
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
  }

  const changedStarts = useMemo(() => {
    const set = new Set<number>()
    for (const b of st.blocks) {
      for (const r of st.changedRanges) {
        if (b.start <= r.end && b.end >= r.start) { set.add(b.start); break }
      }
    }
    return set
  }, [st.changedRanges, st.blocks])

  return (
    <div className="je-root" data-je-panel ref={rootRef}>
      <style>{styles as unknown as string}</style>

      <div className="je-bar">
        <span className={`je-dot ${running ? 'je-dot-run' : 'je-dot-idle'}`} aria-hidden="true" />
        <span className="je-status">{running ? t('status.running') : t('status.idle')}</span>
        {queuedCount > 0 && <span className="je-queued" title={t('status.queued')}>⏳{queuedCount}</span>}
        <span className="je-spacer" />
        <button type="button" className="je-btn" onClick={() => { store.refreshList(); setShowList(true) }} title={t('list.title')}>☰</button>
        {st.current !== undefined && (
          <button type="button" className="je-btn" onClick={() => store.open(st.current as string)} title={t('doc.reload')}>⟳</button>
        )}
      </div>

      {showList && (
        <div className="je-listbox" role="navigation" aria-label={t('list.title')}>
          <div className="je-listbox-head">
            <span>{t('list.title')}</span>
            {st.listTruncated && <span className="je-note">· {t('list.truncated')}</span>}
            <span className="je-spacer" />
            <button type="button" className="je-btn" onClick={() => setShowList(false)} aria-label={t('list.close')}>✕</button>
          </div>
          {st.listStatus === 'loading' && <div className="je-msg">{t('list.loading')}</div>}
          {st.listStatus === 'error' && (
            <div className="je-msg">{t('list.error')}
              <button type="button" className="je-btn" onClick={() => store.retry()}>{t('list.retry')}</button>
            </div>
          )}
          {st.listStatus === 'ready' && st.files.length === 0 && <div className="je-msg">{t('list.empty')}</div>}
          <ul className="je-files">
            {st.files.map(f => (
              <li key={f.path}>
                <button
                  type="button"
                  className={`je-file ${st.current === f.path ? 'je-file-on' : ''}`}
                  onClick={() => { store.open(f.path); setShowList(false) }}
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
          {st.doc?.lines !== undefined && <span className="je-crumb-meta">{st.doc.lines} {t('doc.lines')} · {st.doc.text.length > 0 ? formatBytes(st.doc.text.length) : ''}</span>}
        </div>
      )}

      <div className="je-body" ref={bodyRef} onMouseUp={onMouseUp} onMouseDown={e => { if ((e.target as HTMLElement).closest('.je-selbar') === null) setSelMenu(undefined) }}>
        {st.docStatus === 'none' && st.current === undefined && <div className="je-msg">{t('doc.notSelected')}</div>}
        {st.docStatus === 'loading' && <div className="je-msg">{t('doc.loading')}</div>}
        {st.docStatus === 'missing' && <div className="je-msg">{t('doc.missing')}</div>}
        {st.docError !== undefined && st.docStatus === 'ready' && <div className="je-note">{st.docError}</div>}
        {st.docStatus === 'ready' && (
          <article className="je-doc">
            {st.frontmatter !== undefined && st.frontmatter.trim() !== '' && (
              <details className="je-fm"><summary>{t('doc.frontmatter')}</summary><pre>{st.frontmatter}</pre></details>
            )}
            {renderBlocks(st.blocks, { changedStarts })}
            {st.doc?.truncated === true && <div className="je-note">{t('doc.truncated')}</div>}
          </article>
        )}
      </div>

      {updatedFresh && <div className="je-toast" role="status">{t('status.updated')}</div>}

      {selMenu !== undefined && (
        <div className="je-selbar" style={{ left: selMenu.x, top: selMenu.y }} role="toolbar">
          {REVIEW_ACTIONS.map(a => (
            <button key={a.id} type="button" className="je-selbtn" onClick={() => openDialog(a)}>{t(a.labelKey)}</button>
          ))}
        </div>
      )}

      {dialog !== undefined && (
        <div className="je-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDialog(undefined) }}>
          <div className="je-dialog" role="dialog" aria-modal="true" aria-label={t('dialog.title')}>
            <div className="je-dialog-head">{t('dialog.title').replace('{action}', t(dialog.action.labelKey))}</div>
            <div className="je-dialog-meta">
              {st.current}{dialog.bounds.startLine !== undefined ? ` · ${t('prompt.lines')} ${dialog.bounds.startLine}${dialog.bounds.endLine !== undefined && dialog.bounds.endLine !== dialog.bounds.startLine ? `–${dialog.bounds.endLine}` : ''}` : ''}
            </div>
            <div className="je-quote">{dialog.bounds.text.length > 600 ? `${dialog.bounds.text.slice(0, 600)}…` : dialog.bounds.text}</div>
            <textarea
              className="je-input"
              autoFocus
              rows={4}
              placeholder={t('dialog.descriptionPlaceholder')}
              value={dialog.description}
              onChange={e => setDialog(d => (d === undefined ? d : { ...d, description: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void send() }}
            />
            {dialog.error !== undefined && <div className="je-error">{dialog.error}</div>}
            <div className="je-dialog-actions">
              <span className="je-hint">{t('dialog.hint')}</span>
              <button type="button" className="je-btn2" onClick={() => setDialog(undefined)}>{t('dialog.cancel')}</button>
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
