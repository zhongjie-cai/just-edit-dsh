/**
 * Workspace file access over the `workspaceFiles` Remote namespace.
 * All calls return the RemoteResult union ({ ok, value } | { ok, error }); this
 * module never throws across the wire boundary and normalizes paths to
 * `/`-joined workspace-relative strings for display. Since DSH 0.4.0 the wire
 * takes absolute `WorkspaceLocation` paths, so every call site joins the
 * Session's absolute root with the relative path (`absoluteUnder`).
 */

/** One manuscript entry: workspace-relative path plus listing metadata. */
export interface ManuscriptEntry {
  /** Workspace-relative `/`-joined path, e.g. `novel/ch01.md`. */
  path: string
  /** Byte size when the backend reported one. */
  size?: number
}

/** Outcome of one recursive manuscript walk. */
export interface Listing {
  files: ManuscriptEntry[]
  /** True when a backend entry cap or this module's own caps dropped files. */
  truncated: boolean
  /** Directories that failed to list; the walk continues past them. */
  errors: string[]
}

/** One fully accumulated document text. */
export interface DocumentText {
  /** Resolved absolute path in the execution world (for watch and re-read). */
  absolutePath: string
  /** Opaque freshness token of the last page read. */
  version: string
  /** Complete text with LF line endings (per the wire contract). */
  text: string
  /** Line count of the held text. */
  lines: number
  /** True when the host cut the read short (byte cap); the text is partial. */
  truncated: boolean
}

/** Extensions treated as manuscripts. v1.1 adds plain `.txt` (REQUIREMENTS Q5 resolved). */
export const MANUSCRIPT_EXTENSIONS = ['md', 'markdown', 'txt']

/**
 * The address the chat/preview layers open a workspace file under:
 * `dsh-resource://file/session/<sessionId>/<absolute path>`. The path segment is
 * percent-encoded. We parse it locally (no external util) so the client bundle
 * gains no new module-loader dependency, and a malformed address is simply "not
 * a file resource" rather than a throw.
 */
const FILE_RESOURCE_PREFIX = 'dsh-resource://file/session/'

/** The session, (absolute) path, and optional execution host one address names. */
export function parseFileResource(address: unknown): { sessionId: string; path: string; hostId?: string } | undefined {
  if (typeof address !== 'string' || !address.startsWith(FILE_RESOURCE_PREFIX)) return undefined
  const tail = address.slice(FILE_RESOURCE_PREFIX.length)
  const slash = tail.indexOf('/')
  if (slash <= 0) return undefined
  const sessionId = tail.slice(0, slash)
  const rest = tail.slice(slash + 1)
  // `?host=<hostId>` selects a non-local execution host (0.4.0 addresses).
  const mark = rest.indexOf('?')
  const encoded = mark === -1 ? rest : rest.slice(0, mark)
  if (encoded === '') return undefined
  let path: string
  try { path = decodeURIComponent(encoded) } catch { path = encoded }
  let hostId: string | undefined
  if (mark !== -1) {
    try {
      const host = new URLSearchParams(rest.slice(mark + 1)).get('host')
      if (typeof host === 'string' && host !== '') hostId = host
    } catch { /* an unparsable query simply means the local host */ }
  }
  return { sessionId, path, hostId }
}

/** The last path segment, tolerant of `/` and Windows `\` separators. */
export function basenameOfPath(path: string): string {
  const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return i === -1 ? path : path.slice(i + 1)
}

/**
 * A Session's workspace root (absolute), read defensively. Since 0.3.0-rc.4
 * the held Session exposes `workingDirectory()` directly (the old
 * `/client/directories` entry is gone for Client plugins); projection faces
 * and list rows remain as fallbacks. Never throws on a partial or unknown
 * face: an unavailable root simply yields `undefined`.
 */
export function sessionWorkingDirectory(sessions: any, sessionId: unknown): string | undefined {
  try {
    const held = sessions?.binding?.(sessionId)?.session
    const direct = typeof held?.workingDirectory === 'function' ? held.workingDirectory() : undefined
    if (typeof direct === 'string' && direct !== '') return direct
    const live = held?.projections?.faceOf?.('workingDirectory')?.getSnapshot?.()
    if (typeof live === 'string' && live !== '') return live
    const snap = sessions?.list?.getSnapshot?.()
    if (snap !== undefined && snap !== null) {
      const values = snap.projectionsBySession?.[sessionId as string]?.values?.workingDirectory
        ?? snap.byId?.[sessionId as string]?.projectionValues?.workingDirectory
        ?? snap.byId?.[sessionId as string]?.cwd
      if (typeof values === 'string' && values !== '') return values
    }
  } catch { /* unknown session directory */ }
  return undefined
}

/**
 * Where a Session's files actually live: the absolute directory plus the
 * execution host serving it. A Session whose tool calls run on a remote
 * execution host carries a `workingDirectoryHost` projection (`{ id, cwd }`):
 * that directory is the workspace root, and every file call must name the host
 * or the Host reads the local filesystem instead. With no selected host, the
 * Session's own `workingDirectory()` is the root and `hostId` stays unset.
 */
export interface WorkspaceRef {
  root?: string
  hostId?: string
}

/** The same defensive read as above, resolved together with the host. */
export function sessionWorkspace(sessions: any, sessionId: unknown): WorkspaceRef | undefined {
  try {
    const host = sessions?.binding?.(sessionId)?.session?.projections?.faceOf?.('workingDirectoryHost')?.getSnapshot?.()
    if (host !== null && typeof host === 'object'
      && typeof (host as any).id === 'string' && (host as any).id !== ''
      && typeof (host as any).cwd === 'string' && (host as any).cwd !== '') {
      return { root: (host as any).cwd, hostId: (host as any).id }
    }
  } catch { /* no projection face: fall through to the local directory */ }
  const root = sessionWorkingDirectory(sessions, sessionId)
  return root === undefined ? undefined : { root }
}

/**
 * The wire coordinates for a workspace-relative (or already absolute) path.
 * `hostId` rides only when a non-local execution host is selected, or when one
 * address or menu target named it for this single open.
 */
export function locationOf(workspace: WorkspaceRef | undefined, path: string, hostOverride?: string): { path: string; hostId?: string } {
  const hostId = hostOverride ?? workspace?.hostId
  const location: { path: string; hostId?: string } = { path: absoluteUnder(workspace?.root, path) }
  if (hostId !== undefined && hostId !== '') location.hostId = hostId
  return location
}

/**
 * Resolve a Markdown link target to an absolute file path the way the file
 * system would from the linking document: a relative target resolves against
 * the document's directory, a leading `/` against the workspace root (the
 * repository-relative convention common in prose), and `.`/`..` segments
 * collapse. A link's fragment and query (`ch02.md#sec`) are dropped.
 * @returns the absolute path, or undefined when nothing usable remains.
 */
export function resolveDocLink(docAbsolutePath: string, url: string, root?: string): string | undefined {
  if (typeof url !== 'string') return undefined
  const bare = url.split('#')[0].split('?')[0].trim()
  if (bare === '') return undefined
  let decoded = bare
  try { decoded = decodeURIComponent(bare) } catch { /* keep the raw text */ }
  const sep = docAbsolutePath.includes('\\') && !docAbsolutePath.includes('/') ? '\\' : '/'
  const base = decoded.startsWith('/')
    ? (root ?? '/')
    : (docAbsolutePath.split(/[\\/]/).slice(0, -1).join(sep) || sep)
  const joined = `${base}${sep}${decoded.replace(/^\/+/, '')}`
  const parts: string[] = []
  for (const segment of joined.split(/[\\/]+/)) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') { parts.pop(); continue }
    parts.push(segment)
  }
  const rebuilt = `${joined.startsWith('/') ? sep : ''}${parts.join(sep)}`
  return rebuilt === '' || rebuilt === sep ? undefined : rebuilt
}

/**
 * Build the resource address the right Sidebar routes to a tab type, mirroring
 * the product's own shape: `dsh-resource://file/session/<id>/<absolute path>`
 * with each segment percent-encoded, plus `?host=<hostId>` for a Session whose
 * tool calls run on a remote execution host. Manuscript addresses come back
 * through {@link parseFileResource}.
 */
export function fileAddress(sessionId: unknown, absolutePath: string, hostId?: string): string {
  const encoded = absolutePath.split(/[\\/]/).map(segment => encodeURIComponent(segment)).join('/')
  const query = hostId === undefined || hostId === '' ? '' : `?host=${encodeURIComponent(hostId)}`
  return `${FILE_RESOURCE_PREFIX}${encodeURIComponent(String(sessionId))}/${encoded}${query}`
}

/**
 * Turn a file-resource address path into a workspace-relative path. The chat
 * layer resolves a link to an absolute path (e.g. `/D:/repo/README.md`) before
 * building the address, while the panel tracks manuscripts by their
 * root-relative path (the list's identity). When the file is under the root,
 * return the remainder; otherwise return the path untouched.
 */
export function relativizePath(workingDirectory: string | undefined, filePath: string): string {
  if (workingDirectory === undefined || workingDirectory === '') return filePath
  const norm = (p: string): string => p.replace(/\\/g, '/').replace(/\/+$/, '').replace(/^\/(?=[A-Za-z]:\/)/, '')
  const file = norm(filePath)
  const dir = norm(workingDirectory)
  if (dir === '') return filePath
  if (file === dir) return filePath
  if (file.startsWith(dir + '/')) return file.slice(dir.length + 1)
  return filePath
}

/**
 * Join the Session's absolute root with a `/`-joined relative path into the
 * absolute path the 0.4.0+ wire requires. An already-absolute input (including
 * the `/C:/…` address form) is normalized and returned as-is; the empty
 * relative path names the root itself. With no root known the input passes
 * through, so a host that still accepted relative paths keeps working.
 */
export function absoluteUnder(root: string | undefined, path: string): string {
  const clean = path.replace(/\\/g, '/')
  if (clean === '' || clean === '.') return (root ?? '.').replace(/[\\/]+$/, '')
  // Strip the address-style leading slash before a Windows drive letter.
  const candidate = /^\/(?=[A-Za-z]:)/.test(clean) ? clean.slice(1) : clean
  if (/^[A-Za-z]:\//.test(candidate)) return candidate.replace(/\/+$/, '')
  if (candidate.startsWith('/')) return candidate.replace(/\/+$/, '')
  if (root === undefined || root === '') return path
  const sep = root.includes('\\') ? '\\' : '/'
  const base = root.replace(/[\\/]+$/, '')
  const rel = clean.split('/').filter(s => s !== '' && s !== '.').join(sep)
  return rel === '' ? base : `${base}${sep}${rel}`
}


export const MAX_WALK_DEPTH = 12
export const MAX_WALK_FILES = 2000

/**
 * Each `list` is a wire round trip. A remote client (phone browser, another
 * machine) pays that latency per directory, so a workspace full of build or
 * dependency trees would crawl for minutes. Directories below are pruned, and
 * the walk stops after MAX_WALK_CALLS listings and reports the result as
 * truncated instead of hanging the panel.
 */
export const SKIP_DIRECTORY_NAMES = [
  'node_modules', 'bower_components', 'dist', 'build', 'out', 'target', 'coverage',
  'vendor', '__pycache__', '.venv', 'venv', '.next', '.nuxt', '.cache', '.turbo',
  '.pnpm-store', '.gradle', '.m2', 'Caches', '.parcel-cache',
]

export const MAX_WALK_CALLS = 240

/**
 * Wall-clock budget for one walk. 240 sequential listings over a phone link are
 * already minutes at worst, so the walk stops on the budget as well and keeps
 * whatever it found — the panel would otherwise spin long after the user gave up.
 */
export const MAX_WALK_MS = 60000

/**
 * Deadline for a single wire call. A remote client can sit on a half-open socket
 * (a phone network dropping it, a host that stopped answering): with no deadline
 * the panel stays in "loading" until the whole tab is closed. Turning the stall
 * into an error makes it visible and retryable.
 */
export const RPC_TIMEOUT_MS = 12000

/**
 * Run one wire call under a deadline, linked to the caller's cancellation.
 * @param label - names the call in the timeout error.
 * @param call - receives a signal that aborts on timeout or on caller abort.
 * @param signal - the caller's cancellation.
 * @param timeoutMs - overrides the default deadline.
 * @param retries - extra attempts when a call stalls (reads are idempotent, and a
 *                  stall through a tunnel is normally a half-open connection: the
 *                  request went out and the reply did not come back, so one fresh
 *                  attempt answers).
 * @returns the call's result, or a `client/timeout` error result after the retries.
 */
export async function callWithin<T>(
  label: string,
  call: (signal: AbortSignal) => Promise<RemoteResult<T>>,
  signal: AbortSignal,
  timeoutMs: number = RPC_TIMEOUT_MS,
  retries = 0,
): Promise<RemoteResult<T>> {
  for (let attempt = 0; ; attempt++) {
    const result = await callOnce(label, call, signal, timeoutMs)
    if (result.ok || attempt >= retries) return result
    if (result.error.code !== 'client/timeout') return result
  }
}

/** One attempt under the deadline; see {@link callWithin}. */
async function callOnce<T>(
  label: string,
  call: (signal: AbortSignal) => Promise<RemoteResult<T>>,
  signal: AbortSignal,
  timeoutMs: number,
): Promise<RemoteResult<T>> {
  if (signal.aborted) return { ok: false, error: { code: 'client/aborted', message: `${label}: aborted` } }
  const inner = new AbortController()
  const onOuter = (): void => inner.abort()
  signal.addEventListener('abort', onOuter, { once: true })
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      call(inner.signal),
      new Promise<RemoteResult<T>>(resolve => {
        timer = setTimeout(() => resolve({ ok: false, error: { code: 'client/timeout', message: `${label}: no answer in ${timeoutMs}ms` } }), timeoutMs)
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    signal.removeEventListener('abort', onOuter)
    // Release a call that is still pending behind us.
    inner.abort()
  }
}

/**
 * Remote face narrowed to what this module uses (generated client shape).
 * Since 0.4.0 the second argument of every call is a `WorkspaceLocation`:
 * an absolute `path` (relative only for `readBytes` next to an absolute
 * `options.baseFile`), with `hostId` omitted for the local execution host.
 */
export interface FilesRemote {
  list(sessionId: unknown, location: { path: string; hostId?: string }, signal?: AbortSignal): Promise<RemoteResult<{ path: string; entries: readonly { name: string; type: 'file' | 'directory' | 'other'; size?: number }[]; truncated: boolean }>>
  read(sessionId: unknown, location: { path: string; hostId?: string }, range: { offset?: number; limit?: number }, signal?: AbortSignal): Promise<RemoteResult<{ absolutePath: string; version: string; offset: number; text: string; lines: number; eof: boolean; bytes?: number }>>
  stat(sessionId: unknown, location: { path: string; hostId?: string }, signal?: AbortSignal): Promise<RemoteResult<{ absolutePath: string; version: string; bytes?: number }>>
  readBytes(sessionId: unknown, location: { path: string; hostId?: string }, options: { baseFile?: string; range?: { offset: number; length: number } }, signal?: AbortSignal): Promise<RemoteResult<{ absolutePath: string; version: string; offset: number; data: Uint8Array | number[]; eof: boolean; bytes?: number }>>
  changes(sessionId: unknown, location: { path: string; hostId?: string }, signal?: AbortSignal): AsyncIterable<{ kind: 'ready' } | { kind: 'change'; change: { absolutePath: string; version?: string; absent?: true } }>
}

/** The Remote wire result union used by every generated call. */
export type RemoteResult<T> = { ok: true; value: T } | { ok: false; error: { code: string; message: string; details?: unknown } }

/** True when the name starts with a dot (skip rule shared by files and directories). */
export function isHiddenName(name: string): boolean {
  return name.startsWith('.')
}

/** Whether a workspace path names a manuscript by extension (case-insensitive). */
export function isManuscriptPath(path: string, extensions: readonly string[] = MANUSCRIPT_EXTENSIONS): boolean {
  const dot = path.lastIndexOf('.')
  if (dot < 0) return false
  return extensions.includes(path.slice(dot + 1).toLowerCase())
}

/**
 * Walk the session workspace from the root and collect manuscripts.
 * Skips dot-entries, dependency/build directories, and caps depth, file count,
 * and the number of listings; keeps going past directories it cannot read.
 * @param remote - the workspaceFiles remote face.
 * @param sessionId - the scoped session identity.
 * @param workspace - the Session's absolute root and execution host.
 * @param signal - cancellation for the whole walk.
 * @param onProgress - called after each directory, with the entries found so
 *   far, so a slow remote walk can render progressively instead of waiting.
 * @returns sorted files plus truncation and error notes.
 */
export async function walkManuscripts(
  remote: FilesRemote,
  sessionId: unknown,
  workspace: WorkspaceRef | undefined,
  signal: AbortSignal,
  onProgress?: (progress: { files: readonly ManuscriptEntry[]; dirs: number; truncated: boolean }) => void,
): Promise<Listing> {
  const files: ManuscriptEntry[] = []
  const errors: string[] = []
  let truncated = false
  let dirs = 0
  const started = Date.now()
  // Queue of (dir, depth). Root is the empty workspace path.
  const queue: { dir: string; depth: number }[] = [{ dir: '', depth: 0 }]
  while (queue.length > 0) {
    if (signal.aborted) { truncated = true; break }
    if (dirs >= MAX_WALK_CALLS) { truncated = true; errors.push(`listings: cap ${MAX_WALK_CALLS}`); break }
    if (Date.now() - started > MAX_WALK_MS) { truncated = true; errors.push(`listings: budget ${MAX_WALK_MS}ms`); break }
    const { dir, depth } = queue.shift() as { dir: string; depth: number }
    dirs += 1
    // 0.4.0 lists by absolute location; the empty relative path names the root.
    const result = await callWithin(
      `list ${dir || '/'}`,
      sig => remote.list(sessionId, locationOf(workspace, dir), sig),
      signal,
      RPC_TIMEOUT_MS,
      1,
    )
    if (!result.ok) {
      // A missing root or an unreadable directory is noted, not fatal.
      if (result.error.code !== 'workspace-file/not-found') errors.push(`${dir || '/'}: ${result.error.code}`)
      continue
    }
    if (result.value.truncated) truncated = true
    // Child relatives come from the listing's own root-relative `path`
    // (authoritative: it reflects the root the Host actually matched).
    const listed = result.value.path.replace(/\/+$/, '')
    for (const entry of result.value.entries) {
      if (isHiddenName(entry.name)) continue
      if (entry.type === 'directory' && SKIP_DIRECTORY_NAMES.includes(entry.name)) continue
      const child = listed === '' ? entry.name : `${listed}/${entry.name}`
      if (entry.type === 'directory') {
        if (depth < MAX_WALK_DEPTH) queue.push({ dir: child, depth: depth + 1 })
        else truncated = true
      } else if (entry.type === 'file' && isManuscriptPath(child)) {
        if (files.length >= MAX_WALK_FILES) { truncated = true; continue }
        files.push({ path: child, size: entry.size })
      }
    }
    onProgress?.({ files, dirs, truncated })
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  return { files, truncated, errors }
}

/** Page size for accumulation; the host caps each page at its configured maxLines. */
const READ_PAGE_LIMIT = 2000

/**
 * Read one whole (capped) text file by paging `read` from line 1.
 * @param remote - the workspaceFiles remote face.
 * @param sessionId - the scoped session identity.
 * @param path - workspace-relative or absolute file path.
 * @param signal - cancellation.
 * @param afterVersion - skip the reload when this matches the fresh version.
 * @param workspace - the Session's root and execution host for the location.
 * @returns the accumulated text, or the first wire error.
 */
export async function readDocument(
  remote: FilesRemote,
  sessionId: unknown,
  path: string,
  signal: AbortSignal,
  afterVersion?: string,
  workspace?: WorkspaceRef,
  hostOverride?: string,
): Promise<RemoteResult<DocumentText>> {
  const location = locationOf(workspace, path, hostOverride)
  const first = await callWithin(
    `read ${path}`,
    sig => remote.read(sessionId, location, { offset: 1, limit: READ_PAGE_LIMIT }, sig),
    signal,
    RPC_TIMEOUT_MS,
    1,
  )
  if (!first.ok) return first
  if (afterVersion !== undefined && first.value.version === afterVersion) {
    // Unchanged; still report the shape so callers can refresh metadata.
    return { ok: true, value: { absolutePath: first.value.absolutePath, version: first.value.version, text: first.value.text, lines: first.value.lines, truncated: !first.value.eof } }
  }
  let text = first.value.text
  let next = first.value.offset + first.value.lines
  let last = first.value
  while (!last.eof && !signal.aborted) {
    const page = await callWithin(
      `read ${path} @${next}`,
      sig => remote.read(sessionId, location, { offset: next, limit: READ_PAGE_LIMIT }, sig),
      signal,
      RPC_TIMEOUT_MS,
      1,
    )
    if (!page.ok) {
      // Byte-cap mid-file: return what we hold, marked truncated.
      if (page.error.code === 'workspace-file/too-large') {
        return { ok: true, value: { absolutePath: last.absolutePath, version: last.version, text, lines: countLines(text), truncated: true } }
      }
      return page
    }
    if (page.value.lines === 0) break
    text += `\n${page.value.text}`
    last = page.value
    next = page.value.offset + page.value.lines
  }
  return { ok: true, value: { absolutePath: last.absolutePath, version: last.version, text, lines: countLines(text), truncated: !last.eof } }
}

/** Line count of LF-joined text (empty text is zero lines). */
export function countLines(text: string): number {
  if (text.length === 0) return 0
  let n = 1
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++
  return n
}

/**
 * Watch one file through the `changes` stream and invoke the sink per frame.
 * Resolves when the stream ends; rejects only on caller abort or stream error.
 * @param remote - the workspaceFiles remote face.
 * @param sessionId - the scoped session identity.
 * @param path - workspace-relative or absolute path of the watched file.
 * @param signal - cancellation that also ends the stream.
 * @param onChange - sink for change frames (absent and version-carrying).
 * @param workspace - the Session's root and execution host for the location.
 */
export async function watchFile(
  remote: FilesRemote,
  sessionId: unknown,
  path: string,
  signal: AbortSignal,
  onChange: (change: { absolutePath: string; version?: string; absent?: true }) => void,
  workspace?: WorkspaceRef,
  hostOverride?: string,
): Promise<void> {
  const stream = remote.changes(sessionId, locationOf(workspace, path, hostOverride), signal)
  for await (const frame of stream) {
    if (signal.aborted) return
    if (frame.kind === 'change') onChange(frame.change)
  }
}
