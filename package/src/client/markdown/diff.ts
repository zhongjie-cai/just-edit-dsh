/**
 * Line-level change ranges between two versions of a document.
 * Trims the common prefix/suffix, runs a DP LCS on the (usually small) middle,
 * and merges touched regions. Falls back to one whole-middle range when the
 * middle is too large for quadratic time.
 */

/** Inclusive 1-based line range. */
export interface LineRange {
  start: number
  end: number
}

/** Cap on the middle section size for the quadratic LCS (≈4M cells). */
const LCS_CELL_LIMIT = 4_000_000

/**
 * Compute the changed line ranges between two line arrays.
 * @param before - lines of the previous text.
 * @param after - lines of the fresh text.
 * @returns disjoint inclusive ranges in `after`'s numbering (1-based).
 */
export function changedLineRanges(before: string[], after: string[]): LineRange[] {
  // Common prefix and suffix.
  let lo = 0
  while (lo < before.length && lo < after.length && before[lo] === after[lo]) lo++
  let hiB = before.length - 1
  let hiA = after.length - 1
  while (hiB >= lo && hiA >= lo && before[hiB] === after[hiA]) { hiB--; hiA-- }
  if (hiB < lo && hiA < lo) return [] // identical

  const midB = before.slice(lo, hiB + 1)
  const midA = after.slice(lo, hiA + 1)
  if (midB.length === 0 || midA.length === 0 || midB.length * midA.length > LCS_CELL_LIMIT) {
    // Pure insert/delete, or a huge rewrite: one coarse range over `after`.
    return hiA >= lo ? [{ start: lo + 1, end: hiA + 1 }] : []
  }

  // Standard LCS DP over the middles; then mark unmatched `after` lines.
  const n = midB.length
  const m = midA.length
  // dp rows of (n+1) x (m+1) as one flat Int32Array.
  const dp = new Int32Array((n + 1) * (m + 1))
  const at = (i: number, j: number): number => i * (m + 1) + j
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[at(i, j)] = midB[i] === midA[j]
        ? dp[at(i + 1, j + 1)] + 1
        : Math.max(dp[at(i + 1, j)], dp[at(i, j + 1)])
    }
  }
  const touched: boolean[] = new Array(m).fill(false)
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (midB[i] === midA[j]) { i++; j++ }
    else if (dp[at(i + 1, j)] >= dp[at(i, j + 1)]) i++
    else { touched[j] = true; j++ }
  }
  while (j < m) { touched[j] = true; j++ }

  // Merge touched runs (gaps of 2 lines keep runs separate).
  const ranges: LineRange[] = []
  let k = 0
  while (k < m) {
    if (!touched[k]) { k++; continue }
    const s = k
    while (k < m && (touched[k] || (k + 1 < m && touched[k + 1]))) k++
    ranges.push({ start: lo + s + 1, end: lo + k })
    k++
  }
  return ranges
}
