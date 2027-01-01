/**
 * Manuscript list filters: extension group, plus include/exclude terms that are
 * treated as regular expressions when they compile and as plain substrings when
 * they do not. Kept out of the view so the matching rules are unit-testable.
 */
import { MANUSCRIPT_EXTENSIONS } from './fs.ts'

/** Extension groups offered in the list header. */
export type KindFilter = 'all' | 'md' | 'txt'

export interface ListFilters {
  kind: KindFilter
  /** Every term must match (path-wise). */
  include: string[]
  /** Any matching term hides the entry. */
  exclude: string[]
}

export const EMPTY_FILTERS: ListFilters = { kind: 'all', include: [], exclude: [] }

const MARKDOWN_EXTENSIONS = ['md', 'markdown']
const TEXT_EXTENSIONS = ['txt']

/** Extension of a path, lower-cased without the dot ('' when there is none). */
function extensionOf(path: string): string {
  const dot = path.lastIndexOf('.')
  return dot < 0 ? '' : path.slice(dot + 1).toLowerCase()
}

/** Whether a path belongs to the requested extension group. */
export function matchesKind(path: string, kind: KindFilter): boolean {
  if (kind === 'all') return true
  const ext = extensionOf(path)
  if (kind === 'md') return MARKDOWN_EXTENSIONS.includes(ext)
  if (kind === 'txt') return TEXT_EXTENSIONS.includes(ext)
  // An unknown group must not silently show everything.
  return MANUSCRIPT_EXTENSIONS.includes(ext)
}

/**
 * Compile one term into a path predicate.
 * A term that is a valid regular expression is used as one (case-insensitive);
 * anything else is a case-insensitive substring — a half-typed pattern should
 * filter, not error out.
 * @param term - the label text the user entered.
 * @returns a predicate over workspace-relative paths.
 */
export function matcher(term: string): (path: string) => boolean {
  const text = term.trim()
  if (text === '') return () => true
  try {
    const re = new RegExp(text, 'i')
    return path => re.test(path)
  } catch {
    const lower = text.toLowerCase()
    return path => path.toLowerCase().includes(lower)
  }
}

/**
 * Apply the search box, the extension group, and the include/exclude labels.
 * @param files - the listed manuscripts.
 * @param filters - the active filters.
 * @param query - the free-text search box.
 * @returns the entries to show, in the listing's own order.
 */
export function filterManuscripts<T extends { path: string }>(
  files: readonly T[],
  filters: ListFilters,
  query: string,
): T[] {
  const q = query.trim().toLowerCase()
  const include = filters.include.map(matcher)
  const exclude = filters.exclude.map(matcher)
  return files.filter(entry => {
    if (q !== '' && !entry.path.toLowerCase().includes(q)) return false
    if (!matchesKind(entry.path, filters.kind)) return false
    if (!include.every(test => test(entry.path))) return false
    return !exclude.some(test => test(entry.path))
  })
}

const STORAGE_KEY = 'just-edit-review:filters'

/** Read the saved filters; anything malformed falls back to no filters. */
export function loadFilters(): ListFilters {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return EMPTY_FILTERS
    const parsed = JSON.parse(raw) as Partial<ListFilters>
    const kind: KindFilter = parsed.kind === 'md' || parsed.kind === 'txt' ? parsed.kind : 'all'
    const terms = (value: unknown): string[] => Array.isArray(value)
      ? value.filter((t): t is string => typeof t === 'string' && t.trim() !== '').slice(0, 20)
      : []
    return { kind, include: terms(parsed.include), exclude: terms(parsed.exclude) }
  } catch {
    return EMPTY_FILTERS
  }
}

/** Persist the filters for this browser. */
export function saveFilters(filters: ListFilters): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
  } catch { /* storage-less host: filters just do not survive a reload */ }
}
