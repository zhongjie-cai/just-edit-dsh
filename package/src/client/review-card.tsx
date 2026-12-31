/**
 * Chat-stream card for a `review_request` tool call.
 *
 * Registered on the keyed `tool.call.toolview` slot (key = wire tool name), so
 * the request that the HOST-side tool raises renders as a readable review card
 * in the conversation — not a collapsed generic row. Arguments stream in, so
 * every field degrades independently; an unparseable or partial call still
 * shows whatever arrived.
 */
import React from 'react'
import styles from './panel.module.css'

/** Streaming argument access the chat layer provides; defensive typing on purpose. */
interface ArgsLike {
  text?: (key: string) => string | null | undefined
  number?: (key: string) => number | null | undefined
}

/** Props the slot supplies (subset used here). */
interface CardProps {
  block?: { args?: ArgsLike }
  openFile?: (path: string, options?: { line?: number }) => void
  t?: (key: string, params?: Record<string, unknown>) => string
  /** Opens the review panel on this manuscript (injected by apply); falls back to openFile. */
  openReview?: (params: { file: string; line?: number }) => boolean
}

/**
 * The review card.
 * @param props - call block, file-opening callback, and bound locale.
 * @returns the rendered card element.
 */
export function ReviewRequestCard({ block, openFile, openReview, t }: CardProps): React.ReactElement {
  const args: ArgsLike = block?.args ?? {}
  const text = (key: string): string => {
    try {
      const value = args.text?.(key)
      return typeof value === 'string' ? value.trim() : ''
    } catch {
      return ''
    }
  }
  const line = (key: string): number | undefined => {
    try {
      const value = args.number?.(key)
      if (typeof value === 'number' && Number.isInteger(value) && value >= 1) return value
    } catch {
      // fall through to the textual read below
    }
    const parsed = Number(text(key))
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : undefined
  }

  const file = text('file')
  const action = text('action') || t?.('card.defaultAction') || '审阅'
  const note = text('note')
  const quote = text('quote')
  const start = line('startLine')
  const end = line('endLine')
  const range = start === undefined ? '' : `#${start}${end !== undefined && end !== start ? `–${end}` : ''}`

  return (
    <div className="je-reviewcard">
      <style>{styles as unknown as string}</style>
      <div className="je-reviewcard-head">
        <span className="je-reviewcard-tag">{t?.('card.title') ?? '稿件审阅'}</span>
        <span className="je-reviewcard-action">{action}</span>
        {file !== '' && (
          <button
            type="button"
            className="je-reviewcard-file"
            title={t?.('card.open') ?? '打开稿件'}
            onClick={() => {
              const line = start === undefined ? undefined : start
              // Prefer the review panel; fall back to the generic editor, then to nothing.
              if (openReview !== undefined && openReview({ file, line })) return
              try {
                openFile?.(file, line === undefined ? undefined : { line })
              } catch {
                // A composition without an editor keeps the label as plain text.
              }
            }}
          >
            {file}
            {range !== '' ? ` ${range}` : ''}
          </button>
        )}
      </div>
      {note !== '' && <p className="je-reviewcard-note">{note}</p>}
      {quote !== '' && <blockquote className="je-reviewcard-quote">{quote}</blockquote>}
    </div>
  )
}
