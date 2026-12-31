/**
 * Map a rendered selection back to the **exact** source substring it came from.
 *
 * The panel quotes text the agent has to find again in the file, so a quote
 * should be (a) exactly what the user picked and (b) in source form, keeping any
 * Markdown marker that belongs to the pick. Alignment walks the source once per
 * rendered character: the source must match the rendered character, and on the way
 * it may step over what the renderer never emits (markers, escapes, whitespace) or
 * over a balanced group that contributes no text at that point (a link
 * destination, an image's `alt`). Because both readings can be possible, the walk
 * backtracks — the leftmost consistent alignment wins.
 *
 * The result is only used when the pick's own span is gap-free apart from
 * emphasis markers and whitespace. A jump over anything else means part of the
 * source in between does not belong to what the user selected, and then quoting
 * the raw selection is the honest answer.
 */

/** Characters the renderer never emits, so a mismatch may step over one. */
const SKIPPABLE = new Set(['*', '_', '~', '`', '\\', '[', ']', '(', ')', '#', '>', '|', '!', ' ', '\t', '\r', '\n'])

/** A gap inside the pick that still means "this source text is the pick". */
const INNER_GAP = /^[\s*_~`\\]*$/

/** How far the walk may roam before the block is declared unalignable. */
const MAX_STEPS = 4000

/**
 * Align rendered block text to its source.
 * @param source - the block's Markdown source (may span several lines).
 * @param rendered - the block's rendered text, as selected in the DOM.
 * @param upto - align only the first `upto` rendered characters: a construct
 *               further down the block must not spoil a mapping only needed up to
 *               the pick.
 * @returns one entry per aligned rendered character — its index in `source` — or
 *          undefined when the two cannot be lined up.
 */
export function alignRenderedToSource(source: string, rendered: string, upto: number): number[] | undefined {
  const limit = Math.min(upto, rendered.length)
  if (limit <= 0) return undefined
  const dead = new Set<string>()
  let steps = 0

  const walk = (r: number, p: number): number[] | undefined => {
    if (r >= limit) return []
    if (steps++ > MAX_STEPS) return undefined
    const key = `${r}:${p}`
    if (dead.has(key)) return undefined
    const ch = rendered[r]
    if (source[p] === ch) {
      const rest = walk(r + 1, p + 1)
      if (rest !== undefined) { rest.unshift(p); return rest }
    }
    for (const next of skips(source, p)) {
      if (next === p) continue
      const rest = walk(r, next)
      if (rest !== undefined) return rest
    }
    dead.add(key)
    return undefined
  }

  return walk(0, 0)
}

/** Positions the source may advance to from `p` without consuming a rendered character. */
function skips(source: string, p: number): number[] {
  const out: number[] = []
  const ch = source[p]
  if (ch === undefined) return out
  // A balanced group: `(https://…)`, `[label]`, `![alt]`. Tried before the
  // single-character step so that a label the user did select still matches
  // character by character when it can.
  if (ch === '(' || ch === '[') {
    const close = matchGroup(source, p)
    if (close > p) out.push(close + 1)
  }
  if (SKIPPABLE.has(ch)) out.push(p + 1)
  return out
}

/** Index closing the group opened at `at` (nesting counted, escapes honored), or -1. */
function matchGroup(source: string, at: number): number {
  const open = source[at]
  const close = open === '(' ? ')' : ']'
  let depth = 0
  for (let i = at; i < source.length; i++) {
    if (source[i] === '\\') { i++; continue }
    if (source[i] === open) depth++
    else if (source[i] === close) { depth--; if (depth === 0) return i }
  }
  return -1
}

/**
 * The source substring behind one selection, or undefined when it cannot be
 * attributed exactly.
 * @param source - the block's Markdown source.
 * @param rendered - the block's rendered text.
 * @param start - selection start in rendered characters.
 * @param end - selection end in rendered characters (exclusive).
 * @returns the exact source slice, or undefined to fall back to the selection text.
 */
export function sourceSliceForSelection(
  source: string,
  rendered: string,
  start: number,
  end: number,
): string | undefined {
  if (start < 0 || end <= start || end > rendered.length) return undefined
  const map = alignRenderedToSource(source, rendered, end)
  if (map === undefined || map.length < end) return undefined
  const from = map[start]
  const to = map[end - 1]
  if (from === undefined || to === undefined || to < from) return undefined
  for (let r = start; r + 1 < end; r++) {
    const gap = source.slice(map[r] + 1, map[r + 1])
    if (gap.length > 0 && !INNER_GAP.test(gap)) return undefined
  }
  return source.slice(from, to + 1)
}
