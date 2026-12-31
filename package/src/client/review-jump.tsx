/**
 * In-message jump chip for a review request the panel sent.
 *
 * The user-text rule (registered in `index.ts`) recognizes the message header
 * `【<tag> · <action>】<fileLabel>：<path>（<linesLabel> N[–M]）` and turns that
 * one line into a node with id `just-edit-review`. This component renders that
 * node in place of the raw header: the same words stay visible, but the whole
 * span becomes a button that jumps to the passage in the review panel — the
 * symmetric counterpart of the chat-tool review card's file link.
 *
 * It receives only `{ node, raw }` from the slot framework; the opener comes
 * from the module-scoped bridge in `jump.ts`.
 */
import { createElement } from 'react'
import { jumpToReview } from './jump.ts'
import './panel.module.css'

interface ChipNode {
  data?: { file?: string; line?: number; end?: number }
}

export function ReviewJumpChip({ node, raw }: { node?: ChipNode; raw?: string }) {
  const data = node?.data ?? {}
  const file = typeof data.file === 'string' ? data.file : undefined
  const canJump = file !== undefined
  const hint = file === undefined
    ? ''
    : `${file}${data.line !== undefined ? ` #${data.line}${data.end !== undefined && data.end !== data.line ? `–${data.end}` : ''}` : ''}`
  return createElement(
    'button',
    {
      type: 'button',
      className: 'je-jumpchip',
      title: hint || undefined,
      disabled: !canJump,
      // DSH Go's phone layout forces 44x44 touch targets on controls inside the
      // conversation slot, which would break this inline chip's flow. Opt the
      // subtree out of that adaptation; the chip keeps its authored geometry.
      'data-dsh-adapt': 'off',
      onClick: () => { if (file !== undefined) jumpToReview({ file, line: data.line, end: data.end }) },
    },
    raw ?? hint,
  )
}
