/**
 * A pragmatic Markdown subset parser for manuscript review.
 *
 * Blocks carry 1-based source line ranges (`start`/`end`) so the DOM can map a
 * text selection back to approximate source lines (DESIGN D6). Raw HTML is not
 * parsed: it survives as escaped text and the React renderer never emits HTML,
 * which closes the injection surface (NFR security).
 *
 * Supported: ATX headings, thematic breaks, fenced code, blockquotes (lazy
 * continuation), ordered/unordered/task lists (nested by indent), tables with
 * alignment, paragraphs. Not supported (v1): setext headings, reference links,
 * footnotes, definition lists, HTML blocks.
 */

export type Align = 'left' | 'center' | 'right' | 'none'

export interface MdHeading { kind: 'heading'; level: number; text: string; start: number; end: number }
export interface MdParagraph { kind: 'paragraph'; lines: string[]; start: number; end: number }
export interface MdCode { kind: 'code'; lang: string; lines: string[]; start: number; end: number }
export interface MdQuote { kind: 'quote'; children: MdBlock[]; start: number; end: number }
export interface MdHr { kind: 'hr'; start: number; end: number }
export interface MdListItem { content: MdBlock[]; checkbox?: 'off' | 'on'; start: number; end: number }
export interface MdList { kind: 'list'; ordered: boolean; start: number; end: number; items: MdListItem[] }
export interface MdTable { kind: 'table'; header: string[]; aligns: Align[]; rows: string[][]; start: number; end: number }

export type MdBlock = MdHeading | MdParagraph | MdCode | MdQuote | MdHr | MdList | MdTable

/**
 * One-paragraph-per-line blocks for plain `.txt` manuscripts: line breaks are
 * structural there, and every block maps to exactly one source line, which
 * keeps selection→line quoting exact. Blank lines separate (and drop).
 * @param text - complete file text (LF-normalized).
 * @returns paragraph blocks, one per non-blank line.
 */
export function plainTextBlocks(text: string): MdBlock[] {
  const lines = text.split('\n')
  const blocks: MdBlock[] = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().length === 0) continue
    blocks.push({ kind: 'paragraph', lines: [lines[i]], start: i + 1, end: i + 1 })
  }
  return blocks
}

/** One source line paired with its 1-based number in the original document. */
export interface SrcLine { text: string; line: number }

const RE_HEADING = /^(#{1,6})(?:[ \t]+(.*?))?[ \t]*#*[ \t]*$/
const RE_FENCE = /^([ \t]*)(`{3,}|~{3,})[ \t]*(\S*)/
const RE_HR = /^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const RE_QUOTE = /^[ \t]{0,3}>[ \t]?/
const RE_LIST = /^([ \t]*)([-+*]|\d{1,9}[.)])([ \t]+)(.*)$/
const RE_TASK = /^\[([ xX])\][ \t]+(.*)$/
const RE_TABLE_DELIM = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/

/**
 * Parse lines into blocks (CommonMark-flavoured subset, line-oriented).
 * @param lines - the document split on `\n`, no trailing newline needed.
 * @returns blocks in source order, 1-based line ranges included.
 */
export function parseMarkdown(lines: string[]): MdBlock[] {
  return parseLines(lines.map((text, i) => ({ text, line: i + 1 })))
}

/**
 * Split a leading YAML frontmatter fence from the body.
 * @param text - complete document text.
 * @returns frontmatter source and body, or undefined when absent.
 */
export function splitFrontmatter(text: string): { source: string; bodyStart: number } | undefined {
  const lines = text.split('\n')
  if (lines.length < 2 || lines[0].trim() !== '---') return undefined
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---' || lines[i].trim() === '...') {
      return { source: lines.slice(1, i).join('\n'), bodyStart: i + 1 }
    }
  }
  return undefined
}

function parseLines(lines: SrcLine[]): MdBlock[] {
  const blocks: MdBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const text = line.text

    if (text.trim() === '') { i++; continue }

    // Fenced code: consume until the closing fence or EOF.
    const fence = RE_FENCE.exec(text)
    if (fence) {
      const marker = fence[2]
      const lang = fence[3] ?? ''
      const start = line.line
      const body: string[] = []
      let j = i + 1
      for (; j < lines.length; j++) {
        const close = RE_FENCE.exec(lines[j].text)
        if (close && close[2][0] === marker[0] && close[2].length >= marker.length && close[3] === '' && lines[j].text.trim().length <= marker.length) break
        body.push(dedent(lines[j].text, fence[1]))
      }
      blocks.push({ kind: 'code', lang, lines: body, start, end: lines[Math.min(j, lines.length - 1)].line })
      i = j + 1
      continue
    }

    // Thematic break (checked before headings and list bullets).
    if (RE_HR.test(text)) {
      blocks.push({ kind: 'hr', start: line.line, end: line.line })
      i++
      continue
    }

    // ATX heading.
    const heading = RE_HEADING.exec(text)
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: (heading[2] ?? '').trim(), start: line.line, end: line.line })
      i++
      continue
    }

    // Blockquote: gather quoted lines with lazy continuation, strip the mark, recurse.
    if (RE_QUOTE.test(text)) {
      const start = line.line
      const inner: SrcLine[] = []
      let j = i
      for (; j < lines.length; j++) {
        if (RE_QUOTE.test(lines[j].text)) inner.push({ text: lines[j].text.replace(RE_QUOTE, ''), line: lines[j].line })
        else if (lines[j].text.trim() !== '' && inner.length > 0 && !startsBlock(lines[j].text)) inner.push({ text: lines[j].text, line: lines[j].line })
        else break
      }
      blocks.push({ kind: 'quote', children: parseLines(inner), start, end: inner[inner.length - 1].line })
      i = j
      continue
    }

    // Table: a header row followed by a delimiter row.
    if (looksLikeRow(text) && i + 1 < lines.length && RE_TABLE_DELIM.test(lines[i + 1].text) && lines[i + 1].text.includes('-')) {
      const header = splitRow(text)
      const aligns = splitRow(lines[i + 1].text).map(cell => alignOf(cell))
      const rows: string[][] = []
      let j = i + 2
      const start = line.line
      for (; j < lines.length && looksLikeRow(lines[j].text); j++) {
        const cells = splitRow(lines[j].text)
        while (cells.length < aligns.length) cells.push('')
        rows.push(cells.slice(0, aligns.length))
      }
      blocks.push({ kind: 'table', header, aligns, rows, start, end: lines[j - 1].line })
      i = j
      continue
    }

    // Lists: consecutive list items at this indent level; nested levels recurse.
    if (RE_LIST.test(text)) {
      const group: SrcLine[] = []
      let j = i
      const opener = RE_LIST.exec(text) as RegExpExecArray
      const baseIndent = widthOf(opener[1])
      const ordered = /\d/.test(opener[2][0])
      while (j < lines.length) {
        const marker = RE_LIST.exec(lines[j].text)
        if (marker) {
          // A sibling marker at the same indent that flips list kind starts a new list.
          if (widthOf(marker[1]) === baseIndent && (/\d/.test(marker[2][0]) !== ordered)) break
          group.push(lines[j])
        }
        else if (lines[j].text.trim() !== '' && group.length > 0 && !startsBlock(lines[j].text)) group.push(lines[j])
        else if (lines[j].text.trim() === '' && group.length > 0 && j + 1 < lines.length && (RE_LIST.test(lines[j + 1].text) || isContinuation(lines[j + 1].text))) { group.push(lines[j]); j++ }
        else break
        j++
      }
      const parsed = parseList(group)
      if (parsed) { blocks.push(parsed); i = j; continue }
      // Not parseable as a list: fall through to paragraph.
    }

    // Paragraph: lines until blank or a block start.
    {
      const start = line.line
      const para: string[] = []
      let j = i
      for (; j < lines.length; j++) {
        if (lines[j].text.trim() === '' || startsBlock(lines[j].text)) break
        para.push(lines[j].text.trim())
      }
      blocks.push({ kind: 'paragraph', lines: para, start, end: lines[Math.max(i, j - 1)].line })
      i = j
    }
  }
  return blocks
}

/** Whether a line opens a new block (ends paragraph/list laziness). */
function startsBlock(text: string): boolean {
  return RE_HEADING.test(text) || RE_FENCE.test(text) || RE_HR.test(text) || RE_QUOTE.test(text) || RE_LIST.test(text)
}

/** Indented continuation of a list item. */
function isContinuation(text: string): boolean {
  return /^[ \t]{2,}\S/.test(text)
}

/** Remove the fence's own indent from a code line. */
function dedent(text: string, indent: string): string {
  if (indent.length === 0) return text
  if (text.startsWith(indent)) return text.slice(indent.length)
  return text.replace(/^[ \t]{1,indent.length}/, '')
}

/** Parse a group of lines that begins with a list marker into one list. */
function parseList(group: SrcLine[]): MdList | undefined {
  const first = RE_LIST.exec(group[0].text)
  if (!first) return undefined
  const baseIndent = widthOf(first[1])
  const ordered = /\d/.test(first[2][0])
  const items: MdListItem[] = []

  // Split the group into item chunks at this indent level.
  let k = 0
  while (k < group.length) {
    const marker = RE_LIST.exec(group[k].text)
    if (!marker || widthOf(marker[1]) > baseIndent) {
      // Deeper lines belong to the current item (nesting handled inside).
      k++
      continue
    }
    const itemStart = group[k].line
    const markerWidth = marker[1].length + marker[2].length + marker[3].length
    const chunk: SrcLine[] = [{ text: marker[4], line: group[k].line }]
    let endLine = group[k].line
    let m = k + 1
    for (; m < group.length; m++) {
      const nextMarker = RE_LIST.exec(group[m].text)
      if (nextMarker && widthOf(nextMarker[1]) <= baseIndent) break
      // De-indent continuation and nested content by the marker width.
      chunk.push({ text: undent(group[m].text, markerWidth), line: group[m].line })
      endLine = group[m].line
    }
    let checkbox: 'off' | 'on' | undefined
    const task = RE_TASK.exec(chunk[0].text)
    if (task) { checkbox = task[1].toLowerCase() === 'x' ? 'on' : 'off'; chunk[0] = { text: task[2], line: chunk[0].line } }
    // Nested lists and extra paragraphs inside the chunk parse as nested blocks.
    const content = parseLines(chunk.filter((l, idx) => idx > 0 ? l.text.trim() !== '' : true))
    items.push({ content, checkbox, start: itemStart, end: endLine })
    k = m
  }
  if (items.length === 0) return undefined
  return { kind: 'list', ordered, start: group[0].line, end: group[group.length - 1].line, items }
}

/** Tab-expanded visual width of leading whitespace. */
function widthOf(ws: string): number {
  let w = 0
  for (const ch of ws) w += ch === '\t' ? 4 : 1
  return w
}

/** Remove up to `n` leading spaces/tabs from a continuation line. */
function undent(text: string, n: number): string {
  let i = 0
  while (i < n && i < text.length && (text[i] === ' ' || text[i] === '\t')) i++
  return text.slice(i)
}

/** Whether a line plausibly forms a table row. */
function looksLikeRow(text: string): boolean {
  return text.includes('|') && text.trim() !== ''
}

/** Split a table row into cells (leading/trailing pipes dropped). */
function splitRow(text: string): string[] {
  let t = text.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|')) t = t.slice(0, -1)
  const cells: string[] = []
  let current = ''
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (ch === '\\' && t[i + 1] === '|') { current += '|'; i++; continue }
    if (ch === '|') { cells.push(current.trim()); current = ''; continue }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

/** Alignment from a delimiter cell. */
function alignOf(cell: string): Align {
  const t = cell.trim()
  const left = t.startsWith(':')
  const right = t.endsWith(':')
  if (left && right) return 'center'
  if (right) return 'right'
  if (left) return 'left'
  return 'none'
}
