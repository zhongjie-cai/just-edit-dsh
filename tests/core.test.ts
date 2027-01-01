import { describe, expect, it } from 'vitest'
import { parseMarkdown } from '../package/src/client/markdown/parse.ts'
import { headingAnchors, headingSlug } from '../package/src/client/markdown/render.tsx'
import { plainTextBlocks } from '../package/src/client/markdown/parse.ts'
import { parseInline, classifyUrl } from '../package/src/client/markdown/inline.ts'
import { buildReviewMessage } from '../package/src/client/prompt.ts'
import { countLines, isManuscriptPath, walkManuscripts, relativizePath, absoluteUnder, parseFileResource, locationOf, sessionWorkspace, resolveDocLink, fileAddress, MAX_WALK_CALLS, callWithin } from '../package/src/client/fs.ts'
import { selbarPlacement } from '../package/src/client/selection.ts'
import { sourceSliceForSelection } from '../package/src/client/markdown/quote.ts'
import { EMPTY_FILTERS, filterManuscripts, matcher, matchesKind } from '../package/src/client/list-filters.ts'
import { submitWithRecovery } from '../package/src/client/submit.ts'
import { createStore } from '../package/src/client/store.ts'
import type { FilesRemote } from '../package/src/client/fs.ts'
import { changedLineRanges } from '../package/src/client/markdown/diff.ts'

describe('block parser', () => {
  it('anchors: heading slugs stay readable for CJK and drop markup', () => {
    expect(headingSlug('第二节 修订')).toBe('第二节-修订')
    expect(headingSlug('## `Hello`, **World**!')).toBe('hello-world')
    expect(headingSlug('  ')).toBe('section')
  })

  it('anchors: the table numbers repeats and follows render order', () => {
    const blocks = parseMarkdown([
      '# 第一节',
      '',
      '> ## 第二节',
      '',
      '- ### 列表里的标题',
      '',
      '## 第二节',
    ])
    expect(headingAnchors(blocks).map(a => `${a.index}:${a.slug}`)).toEqual([
      '1:第一节',
      '2:第二节',
      '3:列表里的标题',
      '4:第二节-1',
    ])
  })

  it('parses headings and paragraphs with line ranges', () => {
    const blocks = parseMarkdown(['# 标题', '', '第一段第一行', '第一段第二行', '', '## 第二节'])
    expect(blocks.map(b => b.kind)).toEqual(['heading', 'paragraph', 'heading'])
    expect(blocks[0]).toMatchObject({ level: 1, text: '标题', start: 1, end: 1 })
    expect(blocks[1]).toMatchObject({ start: 3, end: 4, lines: ['第一段第一行', '第一段第二行'] })
  })

  it('fenced code keeps content verbatim and closes on same-length fence', () => {
    const blocks = parseMarkdown(['```ts', 'const a = 1 // ```', '```', 'after'])
    expect(blocks[0]).toMatchObject({ kind: 'code', lang: 'ts', lines: ['const a = 1 // ```'], start: 1, end: 3 })
    expect(blocks[1]).toMatchObject({ kind: 'paragraph', lines: ['after'], start: 4 })
  })

  it('thematic break is hr, not a paragraph', () => {
    const blocks = parseMarkdown(['text', '---', 'more'])
    expect(blocks.map(b => b.kind)).toEqual(['paragraph', 'hr', 'paragraph'])
  })

  it('blockquote strips marks and recurses', () => {
    const blocks = parseMarkdown(['> ## quote heading', '> quoted body'])
    expect(blocks[0]).toMatchObject({ kind: 'quote', start: 1, end: 2 })
    const children = (blocks[0] as { children: { kind: string }[] }).children
    expect(children.map(c => c.kind)).toEqual(['heading', 'paragraph'])
  })

  it('lists: unordered, ordered, nested, task items', () => {
    const blocks = parseMarkdown(['- one', '- [x] two', '  - nested', '1. first', '2. second'])
    expect(blocks[0]).toMatchObject({ kind: 'list', ordered: false })
    const items = (blocks[0] as { items: { checkbox?: string; content: unknown[] }[] }).items
    expect(items[1].checkbox).toBe('on')
    expect(((items[1].content as { kind: string }[]) ?? []).length).toBeGreaterThan(0)
    expect(blocks[1]).toMatchObject({ kind: 'list', ordered: true, items: [
      { content: [{ kind: 'paragraph', lines: ['first'] }] },
      { content: [{ kind: 'paragraph', lines: ['second'] }] },
    ] })
  })

  it('tables: header, alignment, cells', () => {
    const blocks = parseMarkdown(['| a | b |', '|:---|---:|', '| 1 | 2 |', '| 3 |'])
    const t = blocks[0] as { kind: string; header: string[]; aligns: string[]; rows: string[][]; end: number }
    expect(t.kind).toBe('table')
    expect(t.header).toEqual(['a', 'b'])
    expect(t.aligns).toEqual(['left', 'right'])
    expect(t.rows).toEqual([['1', '2'], ['3', '']])
    expect(t.end).toBe(4)
  })

  it('escaped html stays text (no html blocks)', () => {
    const blocks = parseMarkdown(['<div>raw</div>'])
    expect(blocks[0]).toMatchObject({ kind: 'paragraph', lines: ['<div>raw</div>'] })
  })
})

describe('inline parser', () => {
  it('code spans protect emphasis inside', () => {
    const nodes = parseInline('use `a *not em* b` here')
    expect(nodes).toContainEqual({ kind: 'code', text: 'a *not em* b' })
  })

  it('links and images', () => {
    const nodes = parseInline('[text](ch02.md) and ![fig](images/a.png)')
    expect(nodes[0]).toMatchObject({ kind: 'link', url: 'ch02.md' })
    expect(nodes.find(n => n.kind === 'image')).toMatchObject({ kind: 'image', alt: 'fig', url: 'images/a.png' })
  })

  it('strong/em/del nesting', () => {
    const nodes = parseInline('**bold with *em* inside** and ~~gone~~')
    expect(nodes[0]).toMatchObject({ kind: 'strong' })
    expect(nodes.find(n => n.kind === 'del')).toBeDefined()
  })

  it('backslash escapes suppress tokens', () => {
    const nodes = parseInline('a \\* literal \\* b')
    const text = nodes.filter(n => n.kind === 'text').map(n => (n as { text: string }).text).join('')
    expect(text).toBe('a * literal * b')
  })

  it('url classification', () => {
    expect(classifyUrl('https://x.com')).toBe('external')
    expect(classifyUrl('ch02.md')).toBe('internal')
    expect(classifyUrl('#sec')).toBe('anchor')
  })
})

describe('review message', () => {
  it('contains tag, path, lines, selection, description, constraint', () => {
    const action = { id: 'modify' as const, labelKey: 'action.modify' }
    const text = buildReviewMessage({
      action,
      actionLabel: '修改',
      path: 'novel/ch01.md',
      startLine: 12,
      endLine: 15,
      selection: '他缓缓站起身。',
      description: '让节奏更紧凑',
      scope: 'paragraph',
      copy: {
        tag: '稿件审阅', file: '文件', lines: '约第',
        instruction: '请对下面选中的原文执行「修改」：',
        quoteStart: '<<<选中原文开始', quoteEnd: '选中原文结束>>>',
        descriptionLabel: '补充描述', emptyDescription: '（无补充描述）',
        actionNotes: { modify: 'N-M', insert: 'N-I', delete: 'N-D', default: 'N-DEF' },
        scopes: { paragraph: 'S-P', document: 'S-D', directory: 'S-R', workspace: 'S-W' },
      },
    })
    expect(text).toContain('【稿件审阅 · 修改】文件：novel/ch01.md（约第 12–15）')
    expect(text).toContain('他缓缓站起身。')
    expect(text).toContain('补充描述：让节奏更紧凑')
    expect(text).toContain('N-M', 'the action says how')
    expect(text).toContain('S-P', 'the scope says how far')
  })

  it('empty description falls back', () => {
    const action = { id: 'delete' as const, labelKey: 'action.delete' }
    const text = buildReviewMessage({
      copy: {
        tag: 'T', file: 'F', lines: 'L', instruction: 'I', quoteStart: '<', quoteEnd: '>',
        descriptionLabel: 'D', emptyDescription: '（空）',
        actionNotes: { modify: 'N-M', insert: 'N-I', delete: 'N-D', default: 'N-DEF' },
        scopes: { paragraph: 'S-P', document: 'S-D', directory: 'S-R', workspace: 'S-W' },
      },
      action, actionLabel: '删除', path: 'a.md', selection: 'x', description: '  ', scope: 'paragraph',
    })
    expect(text).toContain('D：（空）')
    expect(text).toContain('N-D')
  })

  it('the 增加 action asks for new prose; unknown ids take the default constraint', () => {
    const copy = {
      tag: 'T', file: 'F', lines: 'L', instruction: 'I', quoteStart: '<', quoteEnd: '>',
      descriptionLabel: 'D', emptyDescription: '（空）',
      actionNotes: { modify: 'N-M', insert: 'N-I', delete: 'N-D', default: 'N-DEF' },
      scopes: { paragraph: 'S-P', document: 'S-D', directory: 'S-R', workspace: 'S-W' },
    }
    const added = buildReviewMessage({
      action: { id: 'insert', labelKey: 'action.insert' }, actionLabel: '增加',
      path: 'a.md', selection: 'x', description: '再多给点细节', copy, scope: 'paragraph',
    })
    expect(added).toContain('【T · 增加】')
    expect(added).toContain('N-I')
    const custom = buildReviewMessage({
      action: { id: 'c4b8d9', labelKey: '', label: '扩写' }, actionLabel: '扩写',
      path: 'a.md', selection: 'x', description: '', copy, scope: 'paragraph',
    })
    expect(custom, 'a generated custom id falls back').toContain('N-DEF')
  })

  it('the chosen scope replaces the reach limit in the prompt', () => {
    const copy = {
      tag: 'T', file: 'F', lines: 'L', instruction: 'I', quoteStart: '<', quoteEnd: '>',
      descriptionLabel: 'D', emptyDescription: '（空）',
      actionNotes: { modify: 'N-M', insert: 'N-I', delete: 'N-D', default: 'N-DEF' },
      scopes: { paragraph: 'S-P', document: 'S-D', directory: 'S-R', workspace: 'S-W' },
    }
    const base = {
      action: { id: 'modify', labelKey: 'action.modify' }, actionLabel: '修改',
      path: 'a.md', selection: 'x', description: '', copy,
    }
    for (const [scope, marker] of [['paragraph', 'S-P'], ['document', 'S-D'], ['directory', 'S-R'], ['workspace', 'S-W']] as const) {
      const text = buildReviewMessage({ ...base, scope })
      expect(text, `${scope} carries its own limit`).toContain(marker)
      const others = [['S-P'], ['S-D'], ['S-R'], ['S-W']].filter(m => m[0] !== marker)
      for (const other of others) expect(text, `${scope} does not carry ${other}`).not.toContain(other[0])
    }
    // An unknown scope still lands on the conservative default.
    expect(buildReviewMessage({ ...base, scope: 'nonsense' as never })).toContain('S-P')
  })
})

describe('workspace walk', () => {
  it('line diff: single edit stays local after prefix trim', () => {
    const a = ['l1', 'l2', 'l3', 'l4', 'l5']
    const b = ['l1', 'l2', 'L3 edited', 'l4', 'l5']
    expect(changedLineRanges(a, b)).toEqual([{ start: 3, end: 3 }])
  })

  it('line diff: insertion in the middle only marks inserted lines', () => {
    const a = ['p1', 'p2', 'p3', 'p4']
    const b = ['p1', 'p2', 'new paragraph', '', 'p3', 'p4']
    const ranges = changedLineRanges(a, b)
    expect(ranges.length).toBeGreaterThan(0)
    for (const r of ranges) {
      for (let line = r.start; line <= r.end; line++) {
        expect(['p1', 'p2', 'p3', 'p4']).not.toContain(b[line - 1])
      }
    }
  })

  it('line diff: identical documents produce no ranges', () => {
    const a = ['x', 'y']
    expect(changedLineRanges(a, [...a])).toEqual([])
  })

  // The 0.4.0+ contract: `list` takes an absolute WorkspaceLocation and the
  // listing's `path` is relative to the authorized root ('' for the root).
  const ROOT = '/w'
  const makeRemote = (tree: Record<string, { name: string; type: 'file' | 'directory' }[]>): FilesRemote => ({
    async list(_s, location) {
      const entries = tree[location.path]
      if (entries === undefined) return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      const rel = location.path === ROOT ? '' : location.path.slice(ROOT.length + 1)
      return { ok: true, value: { path: rel, entries, truncated: false } }
    },
      async read() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes() { throw new Error('unused') },
    })

  it('walks recursively, skipping dot entries and non-manuscripts', async () => {
    const remote = makeRemote({
      '/w': [{ name: 'novel', type: 'directory' }, { name: '.just-edit', type: 'directory' }, { name: 'README.md', type: 'file' }, { name: 'main.go', type: 'file' }],
      '/w/novel': [{ name: 'ch01.md', type: 'file' }, { name: 'draft.markdown', type: 'file' }, { name: 'sub', type: 'directory' }, { name: '.hidden.md', type: 'file' }],
      '/w/novel/sub': [{ name: 'notes.MD', type: 'file' }],
    })
    const listing = await walkManuscripts(remote, 's', { root: ROOT }, new AbortController().signal)
    expect(listing.files.map(f => f.path)).toEqual(['README.md', 'novel/ch01.md', 'novel/draft.markdown', 'novel/sub/notes.MD'])
    expect(listing.truncated).toBe(false)
  })

  it('prunes dependency/build directories so a remote walk stays cheap', async () => {
    const remote = makeRemote({
      '/w': [{ name: 'docs', type: 'directory' }, { name: 'node_modules', type: 'directory' }, { name: 'dist', type: 'directory' }],
      '/w/docs': [{ name: 'guide.md', type: 'file' }],
      '/w/node_modules/pkg': [{ name: 'readme.md', type: 'file' }],
      '/w/dist': [{ name: 'notes.md', type: 'file' }],
    })
    const seen: string[] = []
    const listing = await walkManuscripts(remote, 's', { root: ROOT }, new AbortController().signal, p => seen.push(String(p.dirs)))
    expect(listing.files.map(f => f.path)).toEqual(['docs/guide.md'])
    // Only the root and docs were listed — the pruned trees never cost a round trip.
    expect(Number(seen.at(-1))).toBe(2)
  })

  it('caps the number of listings and reports the walk as truncated', async () => {
    // A fan-out wider than the cap: the walk must stop, not hang.
    const wide = Array.from({ length: MAX_WALK_CALLS + 20 }, (_, i) => ({ name: `d${i}`, type: 'directory' as const }))
    const remote = makeRemote({ '/w': wide })
    const listing = await walkManuscripts(remote, 's', { root: ROOT }, new AbortController().signal)
    expect(listing.truncated, 'the cap stops the walk').toBe(true)
    expect(listing.errors).toContain(`listings: cap ${MAX_WALK_CALLS}`)
  })

  it('extension test is case-insensitive', () => {
    expect(isManuscriptPath('a/b.MARKDOWN')).toBe(true)
    expect(isManuscriptPath('a/b.txt')).toBe(true)
    expect(isManuscriptPath('a/b.TXT')).toBe(true)
    expect(isManuscriptPath('noext')).toBe(false)
  })

  it('plainTextBlocks makes one paragraph per non-blank line, with exact line anchors', () => {
    const blocks = plainTextBlocks('第一行\n\n第二行\n第三行\n')
    expect(blocks.length).toBe(3)
    expect(blocks[0]).toMatchObject({ kind: 'paragraph', start: 1, end: 1, lines: ['第一行'] })
    expect(blocks[2]).toMatchObject({ kind: 'paragraph', start: 4, end: 4, lines: ['第三行'] })
  })

  it('notes failing directories with their error codes and keeps walking', async () => {
    const remote: FilesRemote = {
      async list(_s, location) {
        if (location.path === '/w') return { ok: true, value: { path: '', entries: [{ name: 'secret', type: 'directory' as const }, { name: 'ok', type: 'directory' as const }], truncated: false } }
        if (location.path === '/w/secret') return { ok: false, error: { code: 'workspace-file/permission-denied', message: 'denied' } }
        if (location.path === '/w/ok') return { ok: true, value: { path: 'ok', entries: [{ name: 'a.md', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes() { throw new Error('unused') },
    }
    const listing = await walkManuscripts(remote, 's', { root: '/w' }, new AbortController().signal)
    expect(listing.errors).toEqual(['secret: workspace-file/permission-denied'])
    expect(listing.files.map(f => f.path)).toEqual(['ok/a.md'])
  })

  it('counts lines like the wire contract', () => {
    expect(countLines('')).toBe(0)
    expect(countLines('a')).toBe(1)
    expect(countLines('a\nb')).toBe(2)
  })
})

describe('file-resource address handling', () => {
  it('parses the session and (decoded) path out of a file address', () => {
    expect(parseFileResource('dsh-resource://file/session/s1/novel/ch01.md')).toEqual({ sessionId: 's1', path: 'novel/ch01.md' })
    expect(parseFileResource('dsh-resource://file/session/s1/%2Fw%2Fnovel%2Fch01.md')).toEqual({ sessionId: 's1', path: '/w/novel/ch01.md' })
    expect(parseFileResource('sidebar://just-edit-review')).toBeUndefined()
    expect(parseFileResource('dsh-resource://file/session/s1')).toBeUndefined()
  })
  it('reads the execution host an address names', () => {
    expect(parseFileResource('dsh-resource://file/session/s1/%2Fw%2Fa.md?host=exec1')).toEqual({ sessionId: 's1', path: '/w/a.md', hostId: 'exec1' })
    // The host query never leaks into the path (extension checks depend on it).
    const parsed = parseFileResource('dsh-resource://file/session/s1/photo.png?host=exec1')
    expect(parsed?.path).toBe('photo.png')
    expect(parseFileResource('dsh-resource://file/session/s1/a.md?x=1')?.hostId).toBeUndefined()
  })
  it('builds wire locations with the selected host', () => {
    expect(locationOf({ root: '/w' }, 'novel/ch01.md')).toEqual({ path: '/w/novel/ch01.md' })
    expect(locationOf({ root: '/rw', hostId: 'exec1' }, 'novel/ch01.md')).toEqual({ path: '/rw/novel/ch01.md', hostId: 'exec1' })
    // An opener-named host wins for that single read.
    expect(locationOf({ root: '/w' }, '/other/a.md', 'exec9')).toEqual({ path: '/other/a.md', hostId: 'exec9' })
  })
  it('prefers the workingDirectoryHost projection over the local directory', () => {
    const sessions = {
      binding: () => ({
        session: {
          workingDirectory: () => '/w',
          projections: { faceOf: (key: string) => ({ getSnapshot: () => (key === 'workingDirectoryHost' ? { id: 'exec1', cwd: '/rw' } : undefined) }) },
        },
      }),
    }
    expect(sessionWorkspace(sessions, 's1')).toEqual({ root: '/rw', hostId: 'exec1' })
    // A malformed or null host projection means the local Session directory.
    const local = { binding: () => ({ session: { workingDirectory: () => '/w', projections: { faceOf: () => ({ getSnapshot: () => null }) } } }) }
    expect(sessionWorkspace(local, 's1')).toEqual({ root: '/w' })
  })
  it('relativizes an absolute path under the Session root', () => {
    expect(relativizePath('/w', '/w/novel/ch01.md')).toBe('novel/ch01.md')
    // A Windows drive is prefixed with a slash in the address; the root uses backslashes.
    expect(relativizePath('D:\\Code\\repo', '/D:/Code/repo/README.md')).toBe('README.md')
    // Trailing slashes on either side normalize away.
    expect(relativizePath('/w/', '/w/a/b.txt')).toBe('a/b.txt')
  })
  it('leaves a path untouched when it is not under the root or the root is unknown', () => {
    expect(relativizePath('/other', '/w/novel/ch01.md')).toBe('/w/novel/ch01.md')
    expect(relativizePath(undefined, '/w/novel/ch01.md')).toBe('/w/novel/ch01.md')
    expect(relativizePath('', 'novel/ch01.md')).toBe('novel/ch01.md')
  })
  it('joins the root into the absolute location the 0.4.0+ wire requires', () => {
    expect(absoluteUnder('/w', '')).toBe('/w')
    expect(absoluteUnder('/w', '.')).toBe('/w')
    expect(absoluteUnder('/w', 'novel/ch01.md')).toBe('/w/novel/ch01.md')
    // Windows root: the join follows the root's separator style.
    expect(absoluteUnder('D:\\Code\\repo', 'novel/ch01.md')).toBe('D:\\Code\\repo\\novel\\ch01.md')
    // Already-absolute inputs pass through, normalizing the `/C:/` address form.
    expect(absoluteUnder('/w', '/D:/Code/repo/README.md')).toBe('D:/Code/repo/README.md')
    expect(absoluteUnder(undefined, '/w/a.md')).toBe('/w/a.md')
    // No root: a relative path passes through (legacy tolerance).
    expect(absoluteUnder(undefined, 'novel/ch01.md')).toBe('novel/ch01.md')
  })
  it('round-trips an address it builds itself', () => {
    const address = fileAddress('s1', '/w/novel/shot.png', 'exec1')
    expect(parseFileResource(address)).toEqual({ sessionId: 's1', path: '/w/novel/shot.png', hostId: 'exec1' })
    // Windows separators normalize to `/` in the address; `absoluteUnder` and
    // the Host both accept that form.
    expect(parseFileResource(fileAddress('s1', 'D:\\w\\ch01.md'))?.path).toBe('D:/w/ch01.md')
  })
  it('resolves a document link the way the file system would', () => {
    // Relative to the linking document.
    expect(resolveDocLink('/w/novel/ch01.md', 'ch02.md')).toBe('/w/novel/ch02.md')
    expect(resolveDocLink('/w/novel/ch01.md', '../design/spec.md')).toBe('/w/design/spec.md')
    expect(resolveDocLink('/w/novel/sub/ch01.md', './a.md')).toBe('/w/novel/sub/a.md')
    // Repository-root convention: `/` resolves against the workspace root.
    expect(resolveDocLink('/w/novel/ch01.md', '/README.md', '/w')).toBe('/w/README.md')
    // Fragments, queries, and encodings are handled.
    expect(resolveDocLink('/w/a.md', 'b.md#sec')).toBe('/w/b.md')
    expect(resolveDocLink('/w/a.md', 'my%20file.md')).toBe('/w/my file.md')
    // A Windows document path keeps its separators.
    expect(resolveDocLink('D:\\w\\novel\\ch01.md', 'ch02.md')).toBe('D:\\w\\novel\\ch02.md')
    // Nothing usable remains after stripping the fragment.
    expect(resolveDocLink('/w/a.md', '#top')).toBeUndefined()
  })
})

describe('selection bar placement', () => {
  const bar = { width: 80, height: 32 }
  it('puts the bar under the selected text, clear of the browser/phone selection UI', () => {
    const at = selbarPlacement({ left: 20, right: 140, top: 100, bottom: 114 }, { width: 400, height: 300 }, bar)
    expect(at.y, 'a gap below the selection').toBe(122)
    expect(at.x, 'centered on the selection').toBe(40)
  })
  it('flips above only when the bar would not fit below inside the panel', () => {
    const at = selbarPlacement({ left: 20, right: 140, top: 250, bottom: 264 }, { width: 400, height: 300 }, bar)
    expect(at.y).toBe(210)
  })
  it('keeps the bar inside the panel when neither side fits', () => {
    const at = selbarPlacement({ left: 20, right: 140, top: 40, bottom: 60 }, { width: 400, height: 100 }, bar)
    expect(at.y).toBe(64)
  })
  it('clamps the bar horizontally for long localized labels', () => {
    const right = selbarPlacement({ left: 300, right: 390, top: 10, bottom: 24 }, { width: 400, height: 300 }, { width: 160, height: 32 })
    expect(right.x).toBe(232)
    const left = selbarPlacement({ left: 0, right: 30, top: 10, bottom: 24 }, { width: 400, height: 300 }, { width: 160, height: 32 })
    expect(left.x).toBe(4)
  })
})

describe('quoting a partial selection from the source', () => {
  it('slices exactly the characters picked out of a paragraph', () => {
    const src = '他缓缓站起身，望向窗外。'
    expect(sourceSliceForSelection(src, src, 1, 4)).toBe('缓缓站')
    expect(sourceSliceForSelection(src, src, 7, 11)).toBe('望向窗外')
    expect(sourceSliceForSelection(src, src, 9, 12)).toBe('窗外。')
  })
  it('keeps the markers the selection covers and drops the ones it does not', () => {
    const src = '他**缓缓**站起身'
    const rendered = '他缓缓站起身'
    expect(sourceSliceForSelection(src, rendered, 1, 3), 'inside the bold span').toBe('缓缓')
    expect(sourceSliceForSelection(src, rendered, 0, 1), 'before it').toBe('他')
    expect(sourceSliceForSelection(src, rendered, 3, 6), 'after it').toBe('站起身')
  })
  it('maps a link label without its destination, and refuses a selection that spans the construct', () => {
    const src = '见[这里](https://example.com)吧'
    const rendered = '见这里吧'
    expect(sourceSliceForSelection(src, rendered, 1, 3)).toBe('这里')
    expect(sourceSliceForSelection(src, rendered, 0, 4), 'the destination is not part of the pick').toBeUndefined()
  })
  it('survives a soft-wrapped paragraph, where the renderer drops the newline', () => {
    const src = '第一段\n续的第二段'
    const rendered = '第一段续的第二段'
    expect(sourceSliceForSelection(src, rendered, 2, 6)).toBe('段\n续的第')
  })
  it('refuses to align text that is not the same block', () => {
    expect(sourceSliceForSelection('# 标题', '完全不同的文字', 0, 3)).toBeUndefined()
    expect(sourceSliceForSelection('abc', 'abc', 2, 2), 'empty selection').toBeUndefined()
    expect(sourceSliceForSelection('abc', 'abc', 0, 9), 'past the end').toBeUndefined()
  })
})

describe('list filters', () => {
  const files = [
    { path: 'novel/ch01.md' },
    { path: 'novel/ch01.markdown' },
    { path: 'notes/todo.txt' },
    { path: 'design/spec.md' },
  ]
  it('groups by extension', () => {
    expect(matchesKind('a.markdown', 'md')).toBe(true)
    expect(matchesKind('a.txt', 'md')).toBe(false)
    expect(matchesKind('a.txt', 'txt')).toBe(true)
    expect(matchesKind('a.md', 'txt')).toBe(false)
    expect(filterManuscripts(files, { ...EMPTY_FILTERS, kind: 'txt' }, '').map(f => f.path)).toEqual(['notes/todo.txt'])
    expect(filterManuscripts(files, { ...EMPTY_FILTERS, kind: 'md' }, '').map(f => f.path)).toEqual(['novel/ch01.md', 'novel/ch01.markdown', 'design/spec.md'])
  })
  it('treats a compilable term as a regular expression and a broken one as plain text', () => {
    expect(matcher('ch0\\d')('novel/ch01.md')).toBe(true)
    expect(matcher('^novel/')('design/spec.md')).toBe(false)
    // A half-typed pattern must filter, not throw: it degrades to a substring test.
    expect(() => matcher('ch0(')('novel/ch01.md')).not.toThrow()
    expect(matcher('ch0(')('novel/ch01.md'), 'no literal "ch0(" in the path').toBe(false)
    expect(matcher('todo')('notes/todo.txt'), 'plain text term').toBe(true)
    expect(matcher('CH01')('novel/ch01.md'), 'case-insensitive').toBe(true)
  })
  it('includes are ANDed and excludes hide', () => {
    const both = filterManuscripts(files, { kind: 'all', include: ['novel', 'ch01'], exclude: [] }, '')
    expect(both.map(f => f.path)).toEqual(['novel/ch01.md', 'novel/ch01.markdown'])
    const minus = filterManuscripts(files, { kind: 'all', include: [], exclude: ['\\.markdown$'] }, '')
    expect(minus.map(f => f.path)).toEqual(['novel/ch01.md', 'notes/todo.txt', 'design/spec.md'])
    expect(filterManuscripts(files, { kind: 'all', include: [], exclude: ['.*'] }, '').length).toBe(0)
    expect(filterManuscripts(files, EMPTY_FILTERS, 'todo').map(f => f.path)).toEqual(['notes/todo.txt'])
  })
})

describe('wire call deadline', () => {
  it('turns a stalled call into an error instead of an endless wait', async () => {
    const started = Date.now()
    const result = await callWithin(
      'list x',
      () => new Promise(resolve => { void resolve }),
      new AbortController().signal,
      40,
    )
    expect(result.ok, 'the deadline answers').toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('client/timeout')
      expect(result.error.message).toContain('list x')
    }
    expect(Date.now() - started, 'within the deadline').toBeLessThan(3000)
  })
  it('retries one stalled read, which is how a half-open tunnel recovers', async () => {
    let calls = 0
    const result = await callWithin(
      'list y',
      () => {
        calls += 1
        return calls === 1
          ? new Promise(resolve => { void resolve })
          : Promise.resolve({ ok: true, value: 'second attempt' })
      },
      new AbortController().signal,
      40,
      1,
    )
    expect(calls, 'one retry after the stall').toBe(2)
    expect(result.ok, 'the retry answered').toBe(true)
  })
  it('does not retry an answer that carries a real error', async () => {
    let calls = 0
    const result = await callWithin(
      'list z',
      () => { calls += 1; return Promise.resolve({ ok: false, error: { code: 'workspace-file/not-found', message: 'gone' } }) },
      new AbortController().signal,
      40,
      2,
    )
    expect(calls, 'an error is an answer').toBe(1)
    expect(result.ok).toBe(false)
  })
  it('aborts the call it is wrapping when the deadline or the caller fires', async () => {
    let sawSignal: AbortSignal | undefined
    const outer = new AbortController()
    const result = await callWithin('read y', sig => new Promise<never>(() => { sawSignal = sig }), outer.signal, 30)
    expect(result.ok).toBe(false)
    expect(sawSignal?.aborted, 'the stalled call is released').toBe(true)
    outer.abort()
    const aborted = await callWithin('read z', sig => new Promise<never>(() => { void sig }), outer.signal, 60000)
    expect(aborted.ok).toBe(false)
    if (!aborted.ok) expect(aborted.error.code).toBe('client/aborted')
  })
})

describe('sending with a lost reply', () => {
  it('waits between attempts, because a dead socket needs a moment to be replaced', async () => {
    const stamps: number[] = []
    const started = Date.now()
    const outcome = await submitWithRecovery({
      send: () => { stamps.push(Date.now() - started); return Promise.resolve({ ok: false, error: { code: 'gateway/internal', message: 'Failed to fetch' } }) },
      landed: () => false,
      timeoutMs: 50,
      pollMs: 25,
      attempts: 3,
      backoffMs: [120, 240],
    })
    expect(outcome.kind).toBe('error')
    expect(stamps.length).toBe(3)
    expect(stamps[1] - stamps[0], 'first pause').toBeGreaterThanOrEqual(100)
    expect(stamps[2] - stamps[1], 'second pause').toBeGreaterThanOrEqual(200)
  })
})

describe('background refresh safety', () => {
  /** A workspaceFiles fake whose reads can be made to fail or come back empty. */
  function makeRefreshRemote() {
    const waiting: ((value: IteratorResult<unknown>) => void)[] = []
    let mode: 'ok' | 'fail' | 'empty' = 'ok'
    let version = 0
    let text = '# 标题\n\n第一段正文。\n\n第二段正文。\n'
    const remote = {
      async list(_s: unknown, location: { path: string }) {
        if (location.path === '' || location.path === '.' || location.path === '/w') {
          return { ok: true, value: { path: '', entries: [{ name: 'ch01.md', type: 'file' as const, size: 40 }], truncated: false } }
        }
        return { ok: true, value: { path: '', entries: [], truncated: false } }
      },
      async read(_s: unknown, location: { path: string }, options: { offset: number }) {
        if (mode === 'fail') return { ok: false, error: { code: 'gateway/internal', message: 'Failed to fetch' } }
        const body = mode === 'empty' ? '' : text
        return { ok: true, value: { absolutePath: '/w/ch01.md', version: `v${++version}`, offset: options.offset, text: body, lines: body.split('\n').length, eof: true } }
      },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _l: unknown, signal?: AbortSignal) {
        return {
          [Symbol.asyncIterator]() {
            return {
              next: () => new Promise<{ done: boolean; value?: unknown }>(resolve => {
                waiting.push(resolve)
                signal?.addEventListener('abort', () => resolve({ done: true }))
              }),
            }
          },
        }
      },
      emit() { for (const resolve of waiting.splice(0)) resolve({ done: false, value: { kind: 'change', change: { absolutePath: '/w/ch01.md', version: 'x' } } }) },
      set(next: 'ok' | 'fail' | 'empty', newText?: string) { mode = next; if (newText !== undefined) text = newText },
    }
    return remote
  }
  const wait = async (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

  it('keeps the document when a watch-driven reload fails, and says so', async () => {
    const remote = makeRefreshRemote()
    const store = createStore({ remote: remote as never, sessionId: 's', t: key => key })
    store.open('ch01.md')
    await wait(50)
    let snap = store.getSnapshot()
    expect(snap.docStatus, 'opened').toBe('ready')
    expect(snap.blocks.length, 'rendered').toBeGreaterThan(0)

    remote.set('fail')
    remote.emit()
    await wait(600)
    snap = store.getSnapshot()
    expect(snap.docStatus, 'a failed refresh does not blank the page').toBe('ready')
    expect(snap.blocks.length, 'the text on screen survives').toBeGreaterThan(0)
    expect(snap.docRefreshError, 'and the panel says what happened').toBe('doc.refreshFailed')

    // Recovery keeps the reader's place: the ⟳ path passes the remembered offset.
    store.saveScroll(320)
    remote.set('ok', '# 标题\n\n改过的第一段。\n')
    store.reload()
    await wait(60)
    snap = store.getSnapshot()
    expect(snap.docStatus).toBe('ready')
    expect(snap.docRefreshError, 'the note clears on success').toBeUndefined()
    expect(snap.restoreScroll, 'the reading position is restored').toBe(320)
    store.dispose()
  })

  it('refuses to paint a mid-write empty read over good content', async () => {
    const remote = makeRefreshRemote()
    const store = createStore({ remote: remote as never, sessionId: 's', t: key => key })
    store.open('ch01.md')
    await wait(50)
    const before = store.getSnapshot().blocks.length

    remote.set('empty')
    remote.emit()
    await wait(600)
    const snap = store.getSnapshot()
    expect(snap.blocks.length, 'the previous render stands').toBe(before)
    expect(snap.docStatus).toBe('ready')
    expect(snap.docRefreshError).toBe('doc.refreshEmpty')
    store.dispose()
  })
})

describe('sending with a lost reply — settlement paths', () => {
  const never = () => new Promise<never>(() => { /* no reply */ })
  it('a real reply wins', async () => {
    const outcome = await submitWithRecovery({
      send: async () => ({ ok: true }),
      landed: () => false,
      timeoutMs: 50,
      pollMs: 25,
    })
    expect(outcome.kind).toBe('accepted')
  })
  it('settles as delivered once the Session shows the request, without waiting out the deadline', async () => {
    const started = Date.now()
    let sends = 0
    const outcome = await submitWithRecovery({
      send: () => { sends += 1; return never() },
      landed: () => sends > 0 && Date.now() - started > 60,
      timeoutMs: 4000,
      pollMs: 25,
    })
    expect(outcome.kind, 'observed delivery beats the missing reply').toBe('landed')
    expect(Date.now() - started, 'no full deadline spent waiting').toBeLessThan(3000)
  })
  it('re-sends the identical request while nothing shows up (the Host accepts it once)', async () => {
    let sends = 0
    const outcome = await submitWithRecovery({
      send: () => {
        sends += 1
        return sends < 3 ? never() : Promise.resolve({ ok: true })
      },
      landed: () => false,
      timeoutMs: 40,
      pollMs: 25,
      attempts: 3,
    })
    expect(sends, 'two stalls then an answer').toBe(3)
    expect(outcome.kind).toBe('accepted')
  })
  it('reports an error instead of pretending, when nothing answers and nothing shows', async () => {
    const outcome = await submitWithRecovery({
      send: async () => ({ ok: false, error: { code: 'session/not-found', message: 'no such session' } }),
      landed: () => false,
      timeoutMs: 40,
      pollMs: 25,
    })
    expect(outcome.kind).toBe('error')
    if (outcome.kind === 'error') expect(outcome.message).toBe('no such session')
  })
})
