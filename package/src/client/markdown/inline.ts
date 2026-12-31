/**
 * Inline Markdown subset: code spans, links, images, strong, emphasis,
 * strikethrough, backslash escapes. Text stays text — the renderer never
 * produces raw HTML, so parsing can be permissive without an injection risk.
 */

export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong'; children: InlineNode[] }
  | { kind: 'em'; children: InlineNode[] }
  | { kind: 'del'; children: InlineNode[] }
  | { kind: 'link'; children: InlineNode[]; url: string }
  | { kind: 'image'; alt: string; url: string }

/**
 * Parse one inline source into nodes.
 * @param src - inline text of a leaf block (heading, paragraph line, cell…).
 * @returns node list; empty src yields one empty text node.
 */
export function parseInline(src: string): InlineNode[] {
  const root: InlineNode[] = []
  let buffer = ''
  let i = 0

  const flush = (): void => {
    if (buffer.length > 0) { root.push({ kind: 'text', text: buffer }); buffer = '' }
  }

  while (i < src.length) {
    const ch = src[i]

    if (ch === '\\' && i + 1 < src.length && /[\\`*_~\[\]()#!|]/.test(src[i + 1])) {
      buffer += src[i + 1]
      i += 2
      continue
    }

    if (ch === '`') {
      // Code span: run of backticks, closed by the same run length.
      let run = 0
      while (src[i + run] === '`') run++
      const close = findClosingBacktick(src, i + run, run)
      if (close !== -1) {
        flush()
        let code = src.slice(i + run, close)
        if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ')) code = code.slice(1, -1)
        root.push({ kind: 'code', text: code })
        i = close + run
        continue
      }
      buffer += '`'.repeat(run)
      i += run
      continue
    }

    if (ch === '!' && src[i + 1] === '[') {
      const consumed = tryLink(src, i + 1, true)
      if (consumed !== undefined) { flush(); root.push(consumed.node); i = consumed.next; continue }
    }

    if (ch === '[') {
      const consumed = tryLink(src, i, false)
      if (consumed !== undefined) { flush(); root.push(consumed.node); i = consumed.next; continue }
    }

    if (ch === '~' && src[i + 1] === '~') {
      const consumed = tryEmphasis(src, i, '~~', 'del')
      if (consumed !== undefined) { flush(); root.push(consumed.node); i = consumed.next; continue }
    }

    if (ch === '*' || ch === '_') {
      const double = src[i + 1] === ch
      const token = double ? ch.repeat(2) : ch
      const consumed = tryEmphasis(src, i, token, double ? 'strong' : 'em')
      if (consumed !== undefined) { flush(); root.push(consumed.node); i = consumed.next; continue }
    }

    buffer += ch
    i++
  }
  flush()
  return root
}

/** Index of the closing backtick run of `run` length, or -1. */
function findClosingBacktick(src: string, from: number, run: number): number {
  let i = from
  while (i < src.length) {
    if (src[i] === '\\') { i += 2; continue }
    if (src[i] === '`') {
      let n = 0
      while (src[i + n] === '`') n++
      if (n === run) return i
      i += n
      continue
    }
    i++
  }
  return -1
}

/**
 * Try to parse an image/link starting at the `[` (or the `![` handled by the caller).
 * @param src - full inline source.
 * @param at - index of `[`.
 * @param image - whether this is an image.
 * @returns the node plus the next index, or undefined when malformed.
 */
function tryLink(src: string, at: number, image: boolean): { node: InlineNode; next: number } | undefined {
  const labelEnd = matchBracket(src, at, '[', ']')
  if (labelEnd === -1) return undefined
  let i = labelEnd + 1
  if (src[i] === ' ') i++ // CommonMark allows one optional space (rare)
  if (src[i] !== '(') return undefined
  const destEnd = matchBracket(src, i, '(', ')')
  if (destEnd === -1) return undefined
  let dest = src.slice(i + 1, destEnd).trim()
  // Optional title: `(url "title")` — drop the trailing quoted part.
  const titleMatch = /^(\S+)?\s+(["'])(.*)\2$/.exec(dest)
  if (titleMatch) dest = titleMatch[1] ?? ''
  if (dest.startsWith('<') && dest.endsWith('>')) dest = dest.slice(1, -1)
  const label = src.slice(at + 1, labelEnd)
  if (image) return { node: { kind: 'image', alt: label, url: dest }, next: destEnd + 1 }
  return { node: { kind: 'link', children: parseInline(label), url: dest }, next: destEnd + 1 }
}

/**
 * Try emphasis with a fixed token on both ends.
 * Content must be non-empty and not end/start with whitespace on the flanking side.
 */
function tryEmphasis(src: string, at: number, token: string, kind: 'strong' | 'em' | 'del'): { node: InlineNode; next: number } | undefined {
  const len = token.length
  let i = at + len
  while (i < src.length) {
    if (src.startsWith(token, i)) {
      const inner = src.slice(at + len, i)
      if (inner.length > 0 && !/^\s|\s$/.test(inner)) {
        return { node: { kind, children: parseInline(inner) } as InlineNode, next: i + len }
      }
    }
    if (src[i] === '\\') { i += 2; continue }
    i++
  }
  return undefined
}

/** Index of the bracket closing `open` at `at`, nesting counted, -1 if absent. */
function matchBracket(src: string, at: number, open: string, close: string): number {
  let depth = 0
  for (let i = at; i < src.length; i++) {
    if (src[i] === '\\') { i++; continue }
    if (src[i] === open) depth++
    else if (src[i] === close) { depth--; if (depth === 0) return i }
  }
  return -1
}

/** Classify a link target for display policy (DESIGN: no in-app navigation yet). */
export function classifyUrl(url: string): 'external' | 'anchor' | 'internal' {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith('javascript:') && !url.startsWith('data:')) return url.startsWith('#') ? 'anchor' : 'external'
  if (url.startsWith('#')) return 'anchor'
  if (url.startsWith('/')) return 'internal'
  if (/^www\./i.test(url)) return 'external'
  return 'internal'
}
