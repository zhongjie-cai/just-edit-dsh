/**
 * Host half of the bundle: the `review_request` tool.
 *
 * A review request can thus be raised from ANY surface — TUI, native clients,
 * headless runs — without the web panel: the tool records a structured
 * 「稿件审阅」block into the conversation, visible to the human in whichever
 * client they use, and returns it to the agent as canonical text.
 *
 * Deliberately dependency-free: the plugin may be installed as a directory
 * link (DSH Desktop "Add plugin"), where Node resolution of `@deepseek-ai/*`
 * imports would fail at the link location. `ctx.tools.register` accepts a
 * plain `ToolDefinition` object (its `parameters`/`output.schema` are already
 * JSON Schema), so no builder imports are needed. The product client half
 * (`client.js`) stays the only browser-side module.
 */

export const inject = ['tools']

/** Tag of the request block; mirrors the panel's `prompt.tag` copy. */
const DEFAULT_TAG = '稿件审阅'

/**
 * Assemble the request text, mirroring the panel message structure so a
 * receiving agent can recognize either origin.
 * @param tag - request block tag.
 * @param args - validated tool arguments.
 * @returns the request message body.
 */
function buildMessage(tag, args) {
  const action = typeof args.action === 'string' && args.action.trim() !== '' ? args.action.trim() : '审阅'
  let where = `文件：${args.file.trim()}`
  if (Number.isInteger(args.startLine)) {
    where += `（约第 ${args.startLine}${Number.isInteger(args.endLine) && args.endLine !== args.startLine ? `–${args.endLine}` : ''} 行）`
  }
  const parts = [
    `【${tag} · ${action}】${where}`,
    '',
    args.note.trim(),
  ]
  if (typeof args.quote === 'string' && args.quote.trim() !== '') {
    parts.push('', '<<<段落开始', args.quote.trim(), '段落结束>>>')
  }
  parts.push('', '回复方式：在网页端「稿件审阅」面板中选中相关段落发起动作，或直接在本对话中给出修改意见。')
  return parts.join('\n')
}

/**
 * Register the tool for one activation.
 * @param ctx - Host context (cordis); `tools` is injected.
 * @param config - entry config from the profile patch (`{}` when unset).
 */
export function apply(ctx, config = {}) {
  if (config?.enabled === false) return
  const tag = typeof config?.tag === 'string' && config.tag.trim() !== '' ? config.tag.trim() : DEFAULT_TAG

  ctx.tools.register({
    name: 'review_request',
    host: 'independent',
    description:
      'Record a manuscript review request for the human reviewer: a named passage of a manuscript file plus what to do with it. '
      + 'Use it when the review should reach the human outside the web review panel (native clients, TUI, headless), or when the agent wants the human to review a specific passage. '
      + 'The request is recorded as a call card in the conversation (title 「稿件审阅」, with a clickable file+line link) and its text is returned here verbatim. '
      + 'When telling the human about it, point them to this call card — in the web GUI its file link opens the Manuscript review panel on that passage; do NOT claim the review panel shows the request by itself. '
      + 'The human answers either from the review panel (select → action → send) or by replying in the conversation.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['file', 'note'],
      properties: {
        file: { type: 'string', description: 'Workspace-relative manuscript path, e.g. novel/ch01.md.' },
        action: { type: 'string', description: 'What the reviewer is asked to do (e.g. 修改, 扩写, 校对); default 审阅.' },
        startLine: { type: 'integer', description: 'Approximate first source line of the passage (1-based).' },
        endLine: { type: 'integer', description: 'Approximate last source line of the passage.' },
        quote: { type: 'string', description: 'The passage text; recommended so the reviewer sees it without opening the file.' },
        note: { type: 'string', description: 'The request to the reviewer, written in the user-facing language.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['message'],
        properties: {
          message: { type: 'string', description: 'The assembled request block.' },
          file: { type: 'string', description: 'The manuscript path as given.' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: value.message }],
    },
    presentCall: args => ({
      card: 'generic',
      title: `${tag} · ${typeof args?.file === 'string' ? args.file : ''}`,
      kind: 'other',
      rawInput: typeof args?.note === 'string' ? args.note : '',
    }),
    execute: async (args) => {
      const a = args && typeof args === 'object' ? args : {}
      if (typeof a.file !== 'string' || a.file.trim() === '') throw new Error('review_request: `file` is required')
      if (typeof a.note !== 'string' || a.note.trim() === '') throw new Error('review_request: `note` is required')
      if (a.quote !== undefined && typeof a.quote !== 'string') throw new Error('review_request: `quote` must be a string')
      for (const key of ['startLine', 'endLine']) {
        if (a[key] !== undefined && !Number.isInteger(a[key])) throw new Error(`review_request: \`${key}\` must be an integer`)
      }
      const message = buildMessage(tag, a)
      return { message, file: a.file.trim() }
    },
  })
}
