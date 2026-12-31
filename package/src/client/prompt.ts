/**
 * Request assembly (DESIGN §6): a selection + action + optional description
 * becomes one self-explanatory user message. The message is plain text so it
 * replays through fork/resume like any chat input.
 */

/** One review action offered on the selection bar. */
export interface ReviewAction {
  /** Built-ins use 'modify' | 'insert' | 'delete'; custom actions get generated ids. */
  id: string
  /** Locale key for the action label. */
  labelKey: string
  /** Direct label for user-defined actions (wins over `labelKey`). */
  label?: string
}

export const REVIEW_ACTIONS: ReviewAction[] = [
  { id: 'modify', labelKey: 'action.modify' },
  // 'insert' rather than a looser 'adjust': 修改 already covers tone/structure tweaks,
  // so the second button adds something new instead of overlapping with the first.
  { id: 'insert', labelKey: 'action.insert' },
  { id: 'delete', labelKey: 'action.delete' },
]

/** Inputs for one request. */
export interface RequestInput {
  action: ReviewAction
  actionLabel: string
  path: string
  startLine?: number
  endLine?: number
  selection: string
  description: string
  /** Localized pieces supplied by the caller (kept out of code by design). */
  copy: {
    tag: string
    file: string
    lines: string
    instruction: string
    quoteStart: string
    quoteEnd: string
    descriptionLabel: string
    emptyDescription: string
    /** Per-action closing constraints; unknown ids (custom actions) fall back to `default`. */
    constraints: Record<string, string>
  }
}

/**
 * Build the message text.
 * @param input - assembled request parts.
 * @returns the user-message body to send.
 */
export function buildReviewMessage(input: RequestInput): string {
  const where = input.startLine !== undefined
    ? `${input.copy.file}：${input.path}（${input.copy.lines} ${input.startLine}${input.endLine !== undefined && input.endLine !== input.startLine ? `–${input.endLine}` : ''}）`
    : `${input.copy.file}：${input.path}`
  const description = input.description.trim().length > 0 ? input.description.trim() : input.copy.emptyDescription
  return [
    `【${input.copy.tag} · ${input.actionLabel}】${where}`,
    '',
    `${input.copy.instruction}`,
    '',
    `${input.copy.quoteStart}`,
    input.selection,
    `${input.copy.quoteEnd}`,
    '',
    `${input.copy.descriptionLabel}：${description}`,
    '',
    input.copy.constraints[input.action.id] ?? input.copy.constraints.default,
  ].join('\n')
}
