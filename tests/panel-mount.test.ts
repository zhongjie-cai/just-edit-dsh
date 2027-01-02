/**
 * Mount tests: render the real panel (via apply's registered component) in
 * jsdom against a scripted workspaceFiles remote.
 * 1. Primary flow: list → pick a manuscript → rendered document + status.
 * 2. Core loop: programmatic text selection → action bar → dialog → the
 *    exact message delivered to session.prompt (source quote + template).
 */
// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest'
import React from 'react'

// Node 26 defines a built-in `localStorage` accessor that returns undefined
// unless the runner got --localstorage-file, and it shadows the jsdom one in
// this Vitest version. Tests (and the panel's storage-backed settings) need a
// working store, so install an in-memory shim when the environment has none.
// Browsers always provide a real one, so production code is unaffected.
if (typeof (globalThis as any).localStorage !== 'object' || (globalThis as any).localStorage === null) {
  const backing = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (backing.has(key) ? backing.get(key)! : null),
      setItem: (key: string, value: string) => { backing.set(key, String(value)) },
      removeItem: (key: string) => { backing.delete(key) },
      clear: () => { backing.clear() },
      key: (index: number) => Array.from(backing.keys())[index] ?? null,
      get length(): number { return backing.size },
    },
  })
}

// The real build inlines CSS as a default-exported string (css-text plugin);
// vitest would hand out a CSS-modules class map instead — mock to match.
vi.mock('../package/src/client/panel.module.css', () => ({ default: '.je-root{}' }))

beforeAll(() => {
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
})

const DOC = '# 第一章\n\n他缓缓站起身。\n\n第二段文字。'

/**
 * Scripted remote on the 0.4.0+ contract: locations are `{ path }` absolute,
 * listing paths are root-relative. The Session root in these tests is `/w`.
 */
function makeRemote() {
  return {
    async list(_s: unknown, location: { path: string }) {
      const p = location.path
      if (p === '/w') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }, { name: 'notes.txt', type: 'file' as const }], truncated: false } }
      if (p === '/w/novel') return { ok: true, value: { path: 'novel', entries: [{ name: 'ch01.md', type: 'file' as const, size: 96 }], truncated: false } }
      return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
    },
    async read(_s: unknown, location: { path: string }) {
      if (location.path !== '/w/novel/ch01.md') return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      return { ok: true, value: { absolutePath: '/w/novel/ch01.md', version: 'v1', offset: 1, text: DOC, lines: DOC.split('\n').length, eof: true } }
    },
    async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
    async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
    changes(_s: unknown, _location: { path: string }, signal?: AbortSignal) {
      return {
        [Symbol.asyncIterator]() {
          return {
            next: () => new Promise<{ done: boolean; value: undefined }>(resolve => {
              signal?.addEventListener('abort', () => resolve({ done: true, value: undefined }))
            }),
          }
        },
      }
    },
  }
}

/** Mount the registered panel; returns handles for driving and cleanup. */
async function mountPanel(remoteOverride?: ReturnType<typeof makeRemote>, opts?: { noSidebar?: boolean; execHost?: { id: string; cwd: string }; keepStorage?: boolean; stallPrompt?: boolean }) {
  const { zh } = await import('../package/src/client/locales.ts')
  const { apply } = await import('../package/src/client/index.ts')
  const t = (k: string) => zh[k] ?? k

  let Panel: ((props: any) => any) | undefined
  let ReviewCard: ((props: any) => any) | undefined
  let JumpChip: ((props: any) => any) | undefined
  const rules: Array<{ id: string; order: number; match: (text: string, from: number) => any }> = []
  const prompts: string[] = []
  const promptModes: string[] = []
  const openedTabs: Array<{ kind: string; params?: unknown }> = []
  const openedResources: string[] = []
  const menuContribs: any[] = []
  const slotEntries: Array<{ options: any; component: any }> = []
  let nav: { revision: number; params?: unknown; address?: string } = { revision: 0 }
  let tabDef: any
  const ctx = {
    effect: (fn: () => (() => void) | void) => { const d = fn(); return typeof d === 'function' ? d : undefined },
    locale: { register: () => undefined, bind: () => t },
    sidebarRightTabs: { register: (def: any) => { tabDef = def; return () => undefined } },
    uiConversation: {
      userText: { register: (rule: any) => { rules.push(rule); return () => undefined } },
    },
    sidebarRight: {
      openTab: (kind: string, options?: { params?: unknown }) => { openedTabs.push({ kind, params: options?.params }) },
      openResource: (address: string) => { openedResources.push(address) },
    },
    contextMenus: {
      register: (contribution: any) => { menuContribs.push(contribution); return () => undefined },
    },
    slots: {
      inject: (_slot: string, cb: () => unknown) => { cb(); return () => undefined },
      register: (options: any, component: any) => {
        slotEntries.push({ options, component })
        if (options.name === 'sidebar.right.pane.tab') Panel = component
        if (options.name === 'tool.call.toolview' && options.key === 'review_request') ReviewCard = component
        if (options.name === 'conversation.user.text.node' && options.key === 'just-edit-review') JumpChip = component
        return () => undefined
      },
    },
    remote: { workspaceFiles: remoteOverride ?? makeRemote() },
    sessions: {
      binding: () => ({
        session: {
          // 0.3.0-rc.4+: the held Session exposes the root directly.
          workingDirectory: () => '/w',
          // A Session whose tool calls run on a remote execution host carries
          // this projection; the panel must read files from that host.
          ...(opts?.execHost === undefined ? {} : {
            projections: {
              faceOf: (key: string) => ({ getSnapshot: () => (key === 'workingDirectoryHost' ? opts.execHost : undefined) }),
            },
          }),
          prompt: async (content: { type: string; text: string }[], mode: string) => {
            prompts.push(content[0].text)
            promptModes.push(mode)
            // A tunnel that swallows the response: the Host took the input, the
            // browser never learns it. The panel must recover from observation.
            if (opts?.stallPrompt === true) return new Promise<{ ok: boolean }>(() => { /* no reply */ })
            return { ok: true, value: { requestId: 'r1' } }
          },
        },
      }),
      list: { getSnapshot: () => ({ byId: { s1: { cwd: '/w' } }, projectionsBySession: {} }) },
    },
  }
  // Faithfully model the real Cordis context: reading a service that is not in
  // `inject` THROWS an AccessError (it does not return undefined). Without this
  // the fake would hide the very bug that once killed the whole client apply.
  if (opts?.noSidebar === true) {
    Object.defineProperty(ctx, 'sidebarRight', {
      get() { throw new Error('cannot get property "sidebarRight" without inject') },
    })
  }
  apply(ctx)
  if (Panel === undefined) throw new Error('panel component was not registered')
  if (ReviewCard === undefined) throw new Error('review card was not registered')

  const { createRoot } = await import('react-dom/client')
  const { act } = await import('react')
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  let sessionSnap: unknown = { running: false, pendingSubmissions: [] }
  // The host's `useSession`/`useTabInfo` are subscription-driven: when the outer
  // app changes a session or navigates the tab, the panel re-renders and re-reads
  // them. Model that — a test must not have to click some unrelated control to
  // make a navigation observable.
  const setSession = (s: unknown): void => { sessionSnap = s; snapshotDirty = true }
  const setNav = (n: { revision: number; params?: unknown; address?: string }): void => { nav = n; snapshotDirty = true }
  let snapshotDirty = false
  let bump: ((fn: (n: number) => number) => void) | undefined
  // Mirror the host contract: the selector argument is mandatory (the real one
  // throws "selector is not a function" when called argument-less).
  const PanelHarness = (): React.ReactElement => {
    const [, setTick] = React.useState(0)
    bump = setTick
    return React.createElement(Panel as any, {
      sessionId: 's1',
      t,
      useSession: (sel: (s: unknown) => unknown): unknown => sel(sessionSnap),
      useTabInfo: () => ({ tab: { navigation: nav } }),
      deps,
    })
  }
  const deps = {
    remote: ctx.remote.workspaceFiles,
    sessions: ctx.sessions,
    openResource: (address: string) => { openedResources.push(address) },
  }

  await act(async () => {
    root.render(React.createElement(PanelHarness))
  })
  const flush = async (n = 12): Promise<void> => {
    if (snapshotDirty) {
      snapshotDirty = false
      await act(async () => { bump?.(x => x + 1) })
    }
    for (let i = 0; i < n; i++) await act(async () => { await Promise.resolve() })
  }
  await flush()

  const cleanup = async (): Promise<void> => {
    await act(async () => { root.unmount() })
    host.remove()
    // Isolation: the store persists last-opened per session in localStorage,
    // and the jump bridge holds the opener for this activation.
    const { setReviewOpener } = await import('../package/src/client/jump.ts')
    setReviewOpener(undefined)
    // Isolation by default; a test that studies the listing cache opts out.
    if (opts?.keepStorage !== true) localStorage.clear()
  }
  const click = async (el: Element, type = 'click'): Promise<void> => {
    await act(async () => { el.dispatchEvent(new MouseEvent(type, { bubbles: true })) })
  }
  return { host, t, prompts, promptModes, flush, cleanup, act, click, setSession, setNav, ReviewCard, JumpChip, rules, openedTabs, tabDef, menuContribs, slotEntries, openedResources }
}

/** Open the list and the only manuscript. */
async function openDoc(host: HTMLElement, t: (k: string) => string, flush: (n?: number) => Promise<void>, click: (el: Element, type?: string) => Promise<void>): Promise<void> {
  const listButton = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))
  if (listButton === undefined) throw new Error('list button missing')
  await click(listButton)
  const fileButton = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes('novel/ch01.md'))
  if (fileButton === undefined) throw new Error('file button missing')
  await click(fileButton)
  await flush()
}

/** jsdom has no layout: give ranges a box so the action bar anchors. */
function patchRects(): () => void {
  const fakeRect = { width: 120, height: 14, top: 100, bottom: 114, left: 20, right: 140, x: 20, y: 100 }
  const rectsMethod = Range.prototype.getClientRects
  const rectMethod = Range.prototype.getBoundingClientRect
  Range.prototype.getClientRects = function () { return [fakeRect] as unknown as DOMRectList }
  Range.prototype.getBoundingClientRect = () => fakeRect as unknown as DOMRect
  return () => {
    Range.prototype.getClientRects = rectsMethod
    Range.prototype.getBoundingClientRect = rectMethod
  }
}

/** Select inside the given rendered line, raise the bar, and open the 修改 dialog. */
async function selectAndOpenDialog(host: HTMLElement, t: (k: string) => string, click: (el: Element, type?: string) => Promise<void>, line = 3): Promise<void> {
  const paragraph = host.querySelector(`p[data-je-s="${line}"]`)
  const textNode = paragraph?.firstChild
  if (paragraph === null || textNode === null) throw new Error('paragraph block not found')
  const range = document.createRange()
  range.setStart(textNode, 0)
  range.setEnd(textNode, Math.min(4, String(textNode.textContent ?? '').length))
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
  await click(host.querySelector('.je-body') as HTMLElement, 'mouseup')
  const bar = host.querySelector('.je-selbar')
  const modify = bar === null ? undefined : Array.from(bar.querySelectorAll('button')).find(b => b.textContent === t('action.modify'))
  if (bar === null || modify === undefined) throw new Error('action bar or modify button missing')
  await click(modify)
}

describe('panel mount', () => {
  it('lists, opens, and renders a manuscript with status widgets', async () => {
    const { host, t, flush, cleanup, click } = await mountPanel()
    expect(host.textContent).toContain(t('status.idle'))
    expect(host.textContent).toContain(t('doc.notSelected'))

    await openDoc(host, t, flush, click)

    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    expect(host.textContent).toContain('他缓缓站起身。')
    expect(host.textContent).toContain('第二段文字。')
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    expect(host.querySelector('.je-watch-on')).toBeTruthy()
    expect(host.textContent).not.toContain('notes.txt')

    await cleanup()
  })

  it('selection → action bar → dialog → sends the templated message with the source quote', async () => {
    // jsdom has no layout: give ranges a box so the action bar anchors.
    const fakeRect = { width: 120, height: 14, top: 100, bottom: 114, left: 20, right: 140, x: 20, y: 100 }
    const rectsMethod = Range.prototype.getClientRects
    const rectMethod = Range.prototype.getBoundingClientRect
    Range.prototype.getClientRects = function () { return [fakeRect] as unknown as DOMRectList }
    Range.prototype.getBoundingClientRect = () => fakeRect as unknown as DOMRect

    try {
      const { host, t, prompts, promptModes, flush, cleanup, act } = await mountPanel()
      const click = async (el: Element, type = 'click'): Promise<void> => {
        await act(async () => { el.dispatchEvent(new MouseEvent(type, { bubbles: true })) })
      }
      await openDoc(host, t, flush, click)

      // Select "他缓缓站起身。" inside the rendered paragraph.
      const paragraph = host.querySelector('p[data-je-s="3"]')
      if (paragraph === null) throw new Error('paragraph block not found')
      const textNode = paragraph.firstChild
      if (textNode === null) throw new Error('paragraph text node missing')
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, '他缓缓站起身。'.length)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)

      // Drag-end inside the body raises the action bar.
      const body = host.querySelector('.je-body') as HTMLElement
      await click(body, 'mouseup')
      const bar = host.querySelector('.je-selbar')
      expect(bar, 'action bar shows after selection').toBeTruthy()

      const modify = Array.from(bar!.querySelectorAll('button')).find(b => b.textContent === t('action.modify'))
      if (modify === undefined) throw new Error('modify action missing')
      await click(modify)

      // Dialog: action title, file+line meta, and the Markdown SOURCE quote.
      expect(host.textContent).toContain(t('dialog.title').replace('{action}', t('action.modify')))
      expect(host.textContent).toContain('novel/ch01.md')
      const quote = host.querySelector('.je-dquote')?.textContent
      expect(quote).toBe('他缓缓站起身。')

      // Type a description into the controlled textarea, then send.
      const textarea = host.querySelector('textarea') as HTMLTextAreaElement
      const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      await act(async () => {
        setValue?.call(textarea, '让节奏更紧凑')
        textarea.dispatchEvent(new Event('input', { bubbles: true }))
      })

      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))
      if (send === undefined) throw new Error('send button missing')
      await click(send)
      await flush(3)

      // The message the agent receives.
      expect(prompts).toHaveLength(1)
      expect(promptModes, 'default send mode is queue').toEqual(['queue'])
      const message = prompts[0]
      expect(message).toContain(`【${t('prompt.tag')} · ${t('action.modify')}】`)
      expect(message).toContain('novel/ch01.md')
      expect(message).toContain(t('prompt.quoteStart'))
      expect(message).toContain('他缓缓站起身。')
      expect(message).toContain(t('prompt.quoteEnd'))
      expect(message).toContain(`${t('prompt.descriptionLabel')}：让节奏更紧凑`)
      expect(message).toContain(t('action.note.modify'))
      expect(message, 'the reach limit defaults to the picked paragraph').toContain(t('scope.line.paragraph'))

      // Dialog closed after success.
      expect(host.querySelector('.je-dquote')).toBeNull()

      await cleanup()
    } finally {
      Range.prototype.getClientRects = rectsMethod
      Range.prototype.getBoundingClientRect = rectMethod
    }
  })

  it('live watch: a change frame reloads the document, flashes changed blocks, and raises the toast', async () => {
    // Scripted remote with a pushable changes feed and two document versions.
    const feed: unknown[] = []
    let wake: (() => void) | undefined
    let readCalls = 0
    const DOC2 = '# 第一章\n\n他缓缓站起身，望向窗外。\n\n第二段文字。'
    const remote = {
      async list(_s: unknown, location: { path: string }) {
        if (location.path === '/w') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }], truncated: false } }
        if (location.path === '/w/novel') return { ok: true, value: { path: 'novel', entries: [{ name: 'ch01.md', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read() {
        readCalls++
        const text = readCalls === 1 ? DOC : DOC2
        return { ok: true, value: { absolutePath: '/w/novel/ch01.md', version: readCalls === 1 ? 'v1' : 'v2', offset: 1, text, lines: text.split('\n').length, eof: true } }
      },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _location: { path: string }, signal?: AbortSignal) {
        return {
          [Symbol.asyncIterator]() {
            return {
              next: async (): Promise<IteratorResult<unknown>> => {
                for (;;) {
                  if (signal?.aborted) return { done: true, value: undefined }
                  const frame = feed.shift()
                  if (frame !== undefined) return { value: frame, done: false }
                  await new Promise<void>(resolve => { wake = resolve })
                }
              },
            }
          },
        }
      },
    }

    // Reuse mountPanel's ctx wiring by mounting with a custom remote.
    const mounted = await mountPanel(remote as never)
    const { host, t, flush, click, cleanup, act, setSession } = mounted
    await openDoc(host, t, flush, click)
    expect(host.textContent).toContain('他缓缓站起身。')

    // The agent (or an external editor) saves the file; the watcher nudges,
    // the store debounces 300ms and silently reloads.
    setSession({ running: true, pendingSubmissions: [{ requestId: 'r1', text: `【${t('prompt.tag')} · x`, time: Date.now(), placement: 'chat', attachments: [] }] })
    feed.push({ kind: 'change', change: { absolutePath: '/w/novel/ch01.md', version: 'v2' } })
    wake?.()
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 420)) })
    await flush(2)

    // Fresh content is rendered; the edited block is flagged for flashing.
    expect(host.textContent).toContain('他缓缓站起身，望向窗外。')
    expect(host.querySelector('p[data-je-s="3"][data-je-changed]')).toBeTruthy()
    // Toast with the jump affordance, and the running status surfaced.
    expect(host.querySelector('.je-toast')?.textContent).toContain(t('status.updated'))
    expect(host.querySelector('.je-toast')?.textContent).toContain(t('status.viewChanges'))
    expect(host.textContent).toContain(t('status.running'))
    expect(host.querySelector('.je-dot-run')).toBeTruthy()
    expect(host.querySelector('.je-queued')?.textContent).toBe('⏳1')

    await cleanup()
  })

  it('txt manuscripts render one paragraph per source line', async () => {
    const TXT = '第一行\n\n第二行\n第三行'
    const remote = {
      async list(_s: unknown, location: { path: string }) {
        if (location.path === '/w') return { ok: true, value: { path: '', entries: [{ name: 'plain.txt', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read() { return { ok: true, value: { absolutePath: '/w/plain.txt', version: 'v1', offset: 1, text: TXT, lines: TXT.split('\n').length, eof: true } } },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _location: { path: string }, signal?: AbortSignal) {
        return { [Symbol.asyncIterator]() { return { next: () => new Promise<IteratorResult<unknown>>(resolve => { signal?.addEventListener('abort', () => resolve({ done: true, value: undefined })) }) } } }
      },
    }
    const { host, t, flush, cleanup, click } = await mountPanel(remote as never)
    const listButton = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listButton)
    const fileButton = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes('plain.txt'))!
    await click(fileButton)
    await flush()
    const paras = host.querySelectorAll('article p[data-je-s]')
    expect(paras.length, 'one block per non-blank line').toBe(3)
    expect(host.querySelector('p[data-je-s="4"]')?.textContent).toBe('第三行')
    await cleanup()
  })

  it('steer mode: enabled only while running; sending uses mode steer and persists the choice', async () => {
    const undo = patchRects()
    try {
      const { host, t, promptModes, flush, cleanup, act, click, setSession } = await mountPanel()
      await openDoc(host, t, flush, click)
      await selectAndOpenDialog(host, t, click)

      // Idle: the steer segment is disabled.
      const steerIdle = Array.from(host.querySelectorAll('.je-seg')).find(b => b.textContent === t('mode.steer')) as HTMLButtonElement
      expect(steerIdle.disabled, 'steer disabled while idle').toBe(true)

      // The agent starts running; steer becomes available and is selected.
      // (The fake useSession is not subscription-driven: a panel state change
      // — opening the list — forces the re-render that re-reads the snapshot.)
      setSession({ running: true, pendingSubmissions: [] })
      const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
      await click(listBtn)
      await flush(2)
      const steer = Array.from(host.querySelectorAll('.je-seg')).find(b => b.textContent === t('mode.steer')) as HTMLButtonElement
      expect(steer.disabled).toBe(false)
      await click(steer)
      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))!
      await click(send)
      await flush(3)
      expect(promptModes).toEqual(['steer'])
      expect(localStorage.getItem('just-edit-review:mode')).toBe('steer')
      await cleanup()
    } finally {
      undo()
    }
  })

  it('list search filters files and shows a match counter', async () => {
    const { host, t, flush, cleanup, click, act } = await mountPanel()
    const listButton = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listButton)
    const search = host.querySelector('.je-search') as HTMLInputElement
    expect(search, 'search input in the list head').toBeTruthy()
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
      setValue?.call(search, 'ch01')
      search.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await flush(2)
    const rows = Array.from(host.querySelectorAll('.je-files .je-file')).map(b => b.textContent)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toContain('novel/ch01.md')
    expect(host.textContent).toContain('1/2')
    await cleanup()
  })

  it('Tab cycles focus inside the request dialog (focus trap)', async () => {
    const undo = patchRects()
    try {
      const { host, t, flush, cleanup, act, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      await selectAndOpenDialog(host, t, click)
      const dialog = host.querySelector('.je-dialog')
      if (dialog === null) throw new Error('dialog not open')
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex="0"]'))
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      await act(async () => { last.focus() })
      await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })) })
      expect(document.activeElement, 'Tab from the last control wraps to the first').toBe(first)
      await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })) })
      expect(document.activeElement, 'Shift+Tab from the first control wraps to the last').toBe(last)
      await cleanup()
    } finally {
      undo()
    }
  })

  it('selectionchange (keyboard selection) raises the action bar', async () => {
    const undo = patchRects()
    try {
      const { host, t, flush, cleanup, act, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      const paragraph = host.querySelector('p[data-je-s="3"]')
      const textNode = paragraph?.firstChild
      if (paragraph === null || textNode === null) throw new Error('paragraph not found')
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      await act(async () => {
        document.dispatchEvent(new Event('selectionchange'))
        await new Promise(resolve => setTimeout(resolve, 220))
      })
      expect(host.querySelector('.je-selbar'), 'bar appears without any mouse-up').toBeTruthy()
      await cleanup()
    } finally {
      undo()
    }
  })

  it('custom action: defined in the ⚙ editor, it joins the bar and drives the message template', async () => {
    const undo = patchRects()
    try {
      const { host, t, prompts, flush, cleanup, act, click } = await mountPanel()
      await openDoc(host, t, flush, click)

      // Open the editor, add one action, fill it in.
      const gear = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('settings.title'))!
      await click(gear)
      // The same popover carries the file-takeover switch ahead of the actions.
      expect(host.textContent, 'takeover switch shares the settings popover').toContain(t('settings.replace'))
      const add = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes(t('action.add')))!
      await click(add)
      const labelInput = host.querySelector('.je-action-label') as HTMLInputElement
      const instrInput = host.querySelector('.je-action-instr') as HTMLInputElement
      const setV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      await act(async () => { setV?.call(labelInput, '扩写'); labelInput.dispatchEvent(new Event('input', { bubbles: true })) })
      await act(async () => { setV?.call(instrInput, '把下面选中的段落扩展到约三倍长度，保持叙事声音一致：'); instrInput.dispatchEvent(new Event('input', { bubbles: true })) })
      await click(gear) // close the editor

      // The custom button now sits on the selection bar next to the built-ins.
      const paragraph = host.querySelector('p[data-je-s="3"]')
      const textNode = paragraph?.firstChild
      if (paragraph === null || textNode === null) throw new Error('paragraph not found')
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      await click(host.querySelector('.je-body') as HTMLElement, 'mouseup')
      const bar = host.querySelector('.je-selbar')!
      const custom = Array.from(bar.querySelectorAll('button')).find(b => b.textContent === '扩写')
      if (custom === undefined) throw new Error('custom action missing from the bar')
      await click(custom)

      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))!
      await click(send)
      await flush(3)

      expect(prompts).toHaveLength(1)
      const message = prompts[0]
      expect(message).toContain(`【${t('prompt.tag')} · 扩写】`)
      expect(message).toContain('把下面选中的段落扩展到约三倍长度，保持叙事声音一致：')
      expect(message, 'custom instruction replaces the generic one').not.toContain(t('prompt.instruction').replace('{action}', '扩写'))
      expect(message, 'custom actions fall back to the default note').toContain(t('action.note.default'))

      await cleanup()
    } finally {
      undo()
    }
  })

  it('review_request calls render as a chat card that jumps to the review panel (tool.call.toolview)', async () => {
    const { t, cleanup, click, act, ReviewCard, openedTabs } = await mountPanel()
    const host2 = document.createElement('div')
    document.body.appendChild(host2)
    const { createRoot } = await import('react-dom/client')
    const root2 = createRoot(host2)
    const opened: Array<[string, unknown]> = []
    const fields: Record<string, string> = {
      file: 'docs/PLAN.md',
      action: '扩写',
      note: '这一节的验收标准太模糊，请补可测条款。',
      quote: '## 验收\n- 面板可用',
    }
    const block = {
      args: {
        text: (key: string) => fields[key] ?? null,
        number: (key: string) => (key === 'startLine' ? 5 : key === 'endLine' ? 7 : undefined),
      },
    }
    await act(async () => {
      root2.render(React.createElement(ReviewCard as any, { block, t, openFile: (p: string, o: unknown) => opened.push([p, o]) }))
    })

    expect(host2.querySelector('.je-reviewcard-tag')?.textContent).toBe(t('card.title'))
    expect(host2.querySelector('.je-reviewcard-action')?.textContent).toBe('扩写')
    const fileBtn = host2.querySelector('.je-reviewcard-file') as HTMLButtonElement
    expect(fileBtn.textContent).toBe('docs/PLAN.md #5–7')
    expect(host2.querySelector('.je-reviewcard-note')?.textContent).toContain('验收标准太模糊')
    expect(host2.querySelector('.je-reviewcard-quote')?.textContent).toContain('面板可用')

    // The click lands in the review panel via openTab(page kind, params),
    // not in the generic editor (openFile stays a mere fallback).
    await click(fileBtn)
    expect(opened, 'editor fallback unused when the panel opener works').toHaveLength(0)
    expect(openedTabs).toEqual([{ kind: 'just-edit-review', params: { file: 'docs/PLAN.md', line: 5 } }])

    // A partial (streaming) call degrades to whatever arrived.
    await act(async () => { root2.unmount() })
    const root3 = createRoot(host2)
    await act(async () => {
      root3.render(React.createElement(ReviewCard as any, { block: { args: { text: () => null } }, t, openFile: () => undefined }))
    })
    expect(host2.querySelector('.je-reviewcard-tag')?.textContent).toBe(t('card.title'))
    expect(host2.querySelector('.je-reviewcard-action')?.textContent).toBe(t('card.defaultAction'))
    expect(host2.querySelector('.je-reviewcard-file')).toBeNull()

    await act(async () => { root3.unmount() })
    host2.remove()
    await cleanup()
  })

  it('navigation params drive the panel: the opener lands on the named manuscript', async () => {
    const { host, t, flush, cleanup, click, setNav } = await mountPanel()
    expect(host.textContent).toContain(t('doc.notSelected'))

    // Simulate openTab('just-edit-review', { params: { file } }) — revision bumps.
    setNav({ revision: 1, params: { file: 'novel/ch01.md' } })
    // The navigation itself drives the re-render (as the host's hook would).
    await flush()

    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    await cleanup()
  })

  it('a resource navigation (ordinary file link) opens from the address and reveals the line', async () => {
    const { host, t, flush, cleanup, click, setNav } = await mountPanel()
    expect(host.textContent).toContain(t('doc.notSelected'))

    // openResource('dsh-resource://file/session/<id>/<path>', { params:{line} }) —
    // the file lives in the address, the line in params; revision bumps.
    setNav({ revision: 1, address: 'dsh-resource://file/session/s1/novel/ch01.md', params: { line: 3 } })
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()

    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    // The line-3 target block was revealed and flashed.
    expect(host.querySelector('.je-jump-flash')).not.toBeNull()
    await cleanup()
  })

  it('relativizes an absolute chat file address against the Session working directory', async () => {
    // The chat layer resolves a body link to an absolute path before building
    // the address (`/w/novel/ch01.md`), but workspaceFiles.read wants a path
    // relative to the Session root. The panel must strip the root (`/w`).
    const { host, t, flush, cleanup, click, setNav } = await mountPanel()
    setNav({ revision: 1, address: 'dsh-resource://file/session/s1/%2Fw%2Fnovel%2Fch01.md' })
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()
    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    // The document is tracked under its workspace-relative path, not the absolute one.
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    await cleanup()
  })

  it('a resource navigation with an address but NO params opens the file without crashing', async () => {
    // The file-tree Shift+click routes through openResource(address) with no
    // params at all; the panel must open the document and must not read
    // `params.line` off an undefined `params` (this once tripped the boundary).
    const { host, t, flush, cleanup, click, setNav } = await mountPanel()
    setNav({ revision: 1, address: 'dsh-resource://file/session/s1/novel/ch01.md' })
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()
    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    await cleanup()
  })

  it('reads manuscripts from the Session remote execution host', async () => {
    const seen: Array<{ path: string; hostId?: string }> = []
    const remote = {
      async list(_s: unknown, location: { path: string; hostId?: string }) {
        seen.push(location)
        if (location.path === '/rw') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }], truncated: false } }
        if (location.path === '/rw/novel') return { ok: true, value: { path: 'novel', entries: [{ name: 'ch01.md', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read(_s: unknown, location: { path: string; hostId?: string }) {
        seen.push(location)
        if (location.path !== '/rw/novel/ch01.md') return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
        return { ok: true, value: { absolutePath: '/rw/novel/ch01.md', version: 'v1', offset: 1, text: DOC, lines: DOC.split('\n').length, eof: true } }
      },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _l: { path: string; hostId?: string }, signal?: AbortSignal) {
        return { [Symbol.asyncIterator]() { return { next: () => new Promise<IteratorResult<unknown>>(resolve => { signal?.addEventListener('abort', () => resolve({ done: true, value: undefined })) }) } } }
      },
    }
    const { host, t, flush, cleanup, click, setNav } = await mountPanel(remote as never, { execHost: { id: 'exec1', cwd: '/rw' } })

    // A chat link on that Session: its address names the host with `?host=`.
    setNav({ revision: 1, address: 'dsh-resource://file/session/s1/%2Frw%2Fnovel%2Fch01.md?host=exec1', params: { line: 3 } })
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()

    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    // Tracked relative to the host's root, not the raw absolute path.
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    const fileCalls = seen.filter(l => l.path.endsWith('ch01.md'))
    expect(fileCalls.length, 'the document was read').toBeGreaterThan(0)
    expect(fileCalls.every(l => l.hostId === 'exec1'), 'every file call named the execution host').toBe(true)
    await cleanup()
  })

  it('follows a relative file link inside a manuscript and hands other types to the Sidebar', async () => {
    const TEXT = '# 第一章\n\n见 [下一章](ch02.md)、[设计](../design/spec.md)、[首个](#第二节)、[次个](#第二节-1)、[AB](#ab)、[无](#nosuch)。\n\n## 第二节\n\n甲。\n\n## 第二节\n\n乙。\n\n### A.B\n\n丙。\n'
    const TEXT2 = '# 第二章\n\n回到 [截图](shot.png)。\n'
    const remote = {
      async list(_s: unknown, location: { path: string }) {
        if (location.path === '/w') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }], truncated: false } }
        if (location.path === '/w/novel') return { ok: true, value: { path: 'novel', entries: [{ name: 'ch01.md', type: 'file' as const }, { name: 'ch02.md', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read(_s: unknown, location: { path: string }) {
        if (location.path === '/w/novel/ch01.md') return { ok: true, value: { absolutePath: location.path, version: 'v1', offset: 1, text: TEXT, lines: TEXT.split('\n').length, eof: true } }
        if (location.path === '/w/novel/ch02.md') return { ok: true, value: { absolutePath: location.path, version: 'v1', offset: 1, text: TEXT2, lines: TEXT2.split('\n').length, eof: true } }
        if (location.path === '/w/design/spec.md') return { ok: true, value: { absolutePath: location.path, version: 'v1', offset: 1, text: '# 设计\n\n规格。\n', lines: 3, eof: true } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _l: { path: string }, signal?: AbortSignal) {
        return { [Symbol.asyncIterator]() { return { next: () => new Promise<IteratorResult<unknown>>(resolve => { signal?.addEventListener('abort', () => resolve({ done: true, value: undefined })) }) } } }
      },
    }
    const { host, t, flush, cleanup, click, openedResources } = await mountPanel(remote as never)
    await openDoc(host, t, flush, click)

    // The link is a real affordance naming the resolved absolute target,
    // relative to the linking document (ch02.md) and via `..` (../design/spec.md).
    const next = host.querySelector('a.je-a-file[data-je-href="/w/novel/ch02.md"]')
    expect(next, 'a relative link must be followable, not just styled').toBeTruthy()
    expect(host.querySelector('a.je-a-file[data-je-href="/w/design/spec.md"]'), '../ resolves from the document').toBeTruthy()

    // In-document anchors reveal their heading, address repeats exactly, and
    // tolerate a `-`-insensitive spelling; a missing target gets no affordance.
    const h2s = () => Array.from(host.querySelectorAll('h2'))
    const first = host.querySelector('a.je-a-file[data-je-href$="(#第二节)"]')
    const second = host.querySelector('a.je-a-file[data-je-href$="(#第二节-1)"]')
    expect([first, second], 'repeat suffix anchors address each heading').toEqual([expect.anything(), expect.anything()])
    await click(first!)
    expect(h2s()[0].classList.contains('je-jump-flash'), 'the first repeat flashes').toBe(true)
    expect(h2s()[1].classList.contains('je-jump-flash'), 'the second stays put').toBe(false)
    await click(second!)
    expect(h2s()[1].classList.contains('je-jump-flash'), 'the second repeat flashes').toBe(true)
    // `#ab` finds the heading `A.B` (slug `a-b`) through the tolerant pass.
    await click(host.querySelector('a.je-a-file[data-je-href$="(#a-b)"]')!)
    expect(host.querySelector('h3')?.classList.contains('je-jump-flash')).toBe(true)
    expect(host.querySelector('a.je-a-file[data-je-href*="nosuch"]'), 'no match, no dead link').toBeNull()

    // Clicking switches the panel, tracked by its workspace-relative identity.
    await click(next!)
    await flush()
    expect(host.querySelector('h1')?.textContent).toBe('第二章')
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch02.md')

    // A non-manuscript target hands a resource address to the right Sidebar.
    // The absolute path keeps its leading separator (an empty first segment),
    // which `parseFileResource` reads back as an absolute path.
    const shot = host.querySelector('a.je-a-file[data-je-href="/w/novel/shot.png"]')!
    await click(shot)
    expect(openedResources).toEqual(['dsh-resource://file/session/s1//w/novel/shot.png'])
    await cleanup()
  })

  it('the manuscript claim respects the takeover flag and a Shift-click', async () => {
    const { setReplacePreview, noteShiftClick } = await import('../package/src/client/settings.ts')
    setReplacePreview(false)
    const { cleanup, act, tabDef } = await mountPanel()
    const md = 'dsh-resource://file/session/s1/home/x.md'
    // Flag off, no Shift: manuscripts stay with the built-in preview.
    expect(tabDef.canOpen(md)).toBe(false)
    // A Shift+click claims that manuscript into the panel, but not other types.
    noteShiftClick()
    expect(tabDef.canOpen(md)).toBe(true)
    expect(tabDef.canOpen('dsh-resource://file/session/s1/home/photo.png')).toBe(false)
    // Flag on: manuscripts are taken over globally; non-manuscripts never are.
    await act(async () => { setReplacePreview(true) })
    expect(tabDef.canOpen('dsh-resource://file/session/s1/home/notes.txt')).toBe(true)
    expect(tabDef.canOpen('dsh-resource://file/session/s1/home/photo.png')).toBe(false)
    await act(async () => { setReplacePreview(false) })
    await cleanup()
  })

  it('the file context menu offers the review panel for manuscripts only', async () => {
    const { cleanup, t, menuContribs, openedTabs } = await mountPanel()
    const contribution = menuContribs.find(c => c.id === 'just-edit-review')
    expect(contribution, 'menu contribution registered for file targets').toBeTruthy()
    expect(contribution.target).toBe('file')
    // Menu targets carry an absolute path since 0.4.0; the action maps it to the
    // panel's workspace-relative identity and keeps the line.
    const actions = contribution.resolve({ sessionId: 's1', path: '/w/novel/ch01.md', line: 5 })
    expect(actions.map((a: any) => a.label)).toEqual([t('menu.open')])
    actions[0].run()
    expect(openedTabs[openedTabs.length - 1]).toEqual({ kind: 'just-edit-review', params: { file: 'novel/ch01.md', line: 5 } })
    expect(contribution.resolve({ sessionId: 's1', path: '/w/photo.png' })).toEqual([])
    await cleanup()
  })

  it('the plugin settings page carries the takeover switch and drives the claim', async () => {
    const { setReplacePreview, getReplacePreview } = await import('../package/src/client/settings.ts')
    setReplacePreview(false)
    const { host, t, cleanup, act, click, slotEntries, tabDef } = await mountPanel()

    const entry = slotEntries.find(e => e.options.name === 'plugins.row.config')
    expect(entry, 'a plugins.row.config entry is what makes the row carry settings').toBeTruthy()
    expect(entry.options.key, 'keyed by <package>#<row id> as the patch declares').toBe('@zhongjie-cai/just-edit-review#just-edit-review')

    // Render the contributed page form.
    const host2 = document.createElement('div')
    document.body.appendChild(host2)
    const { createRoot } = await import('react-dom/client')
    const root2 = createRoot(host2)
    await act(async () => { root2.render(React.createElement(entry.component, { view: 'page' })) })
    expect(host2.textContent).toContain(t('settings.replace'))
    const on = Array.from(host2.querySelectorAll('button')).find(b => b.textContent === t('settings.on'))!
    await click(on)
    expect(getReplacePreview(), 'the plugin page writes the shared flag').toBe(true)
    expect(tabDef.canOpen('dsh-resource://file/session/s1/home/x.md'), 'manuscripts taken over globally').toBe(true)

    // The panel's gear switch follows without a remount.
    const gear = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('settings.title'))!
    await click(gear)
    expect(Array.from(host.querySelectorAll('.je-seg-on')).map(b => b.textContent)).toContain(t('settings.on'))

    // The summary view is a one-liner for the row card.
    await act(async () => { root2.unmount() })
    const root3 = createRoot(host2)
    await act(async () => { root3.render(React.createElement(entry.component, { view: 'summary' })) })
    expect(host2.textContent).toContain(t('settings.on'))
    await act(async () => { root3.unmount() })
    host2.remove()

    await act(async () => { setReplacePreview(false) })
    await cleanup()
  })

  it('quotes the characters actually picked, not the paragraph around them', async () => {
    const restore = patchRects()
    try {
      const { host, t, prompts, flush, cleanup, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      // The source line is 「他缓缓站起身。」; pick 缓缓站 out of its middle.
      const paragraph = host.querySelector('p[data-je-s="3"]')
      const textNode = paragraph?.firstChild
      if (paragraph === null || textNode === null) throw new Error('paragraph block not found')
      const range = document.createRange()
      range.setStart(textNode, 1)
      range.setEnd(textNode, 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      await click(host.querySelector('.je-body') as HTMLElement, 'mouseup')
      const modify = Array.from(host.querySelectorAll('.je-selbar button')).find(b => b.textContent === t('action.modify'))
      if (modify === undefined) throw new Error('modify action missing')
      await click(modify)

      expect(host.querySelector('.je-dquote')?.textContent, 'the dialog previews the pick').toBe('缓缓站')
      expect(host.textContent).toContain(t('dialog.sourceQuote'))

      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))!
      await click(send)
      await flush(3)
      expect(prompts).toHaveLength(1)
      const message = prompts[0]
      const quoted = message.slice(
        message.indexOf(t('prompt.quoteStart')) + t('prompt.quoteStart').length,
        message.indexOf(t('prompt.quoteEnd')),
      ).trim()
      expect(quoted, 'the agent is asked about the picked characters only').toBe('缓缓站')
      await cleanup()
    } finally {
      restore()
    }
  })

  it('paints a cached listing while a stalled wire revalidates, with progress and a stop', async () => {
    // First mount walks a small tree and leaves a cached listing behind.
    const first = await mountPanel(undefined, { keepStorage: true })
    await first.flush()
    await first.cleanup()

    // Second mount: the wire never answers a listing. A remote client that had to
    // start from an empty "listing…" panel would look frozen; the cache paints now
    // and the walk revalidates under a progress bar.
    const stalled = {
      async list() { return new Promise<never>(() => { /* never answers */ }) },
      async read() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _l: unknown, signal?: AbortSignal) {
        return { [Symbol.asyncIterator]() { return { next: () => new Promise<IteratorResult<unknown>>(resolve => { signal?.addEventListener('abort', () => resolve({ done: true, value: undefined })) }) } } }
      },
    }
    const { host, t, flush, cleanup, click } = await mountPanel(stalled as never)
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()

    const rows = () => Array.from(host.querySelectorAll('[data-je-file]')).map(b => b.getAttribute('data-je-file'))
    expect(rows(), 'the cached list is on screen while the wire is stuck').toContain('novel/ch01.md')
    expect(host.querySelector('.je-progress[role="progressbar"]'), 'a scan progress bar is visible').not.toBeNull()
    expect(host.textContent).toContain(t('list.cached'))

    const stop = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('list.cancel'))!
    await click(stop)
    await flush()
    expect(host.querySelector('.je-progress'), 'stopping ends the progress bar').toBeNull()
    expect(rows().length, 'the cached rows survive the stop').toBeGreaterThan(0)
    localStorage.clear()
    await cleanup()
  })

  it('filters the list by type and by removable include/exclude labels', async () => {
    const { host, t, flush, cleanup, click, act } = await mountPanel()
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()
    const rows = () => Array.from(host.querySelectorAll('[data-je-file]')).map(b => b.getAttribute('data-je-file'))
    expect(rows()).toEqual(['notes.txt', 'novel/ch01.md'])

    // Type group.
    const select = host.querySelector('select.je-select') as HTMLSelectElement
    expect(select.querySelector(`option[value="md"]`)?.textContent).toBe(t('list.kind.md'))
    await act(async () => { select.value = 'txt'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(rows(), 'markdown hidden by the TXT group').toEqual(['notes.txt'])
    await act(async () => { select.value = 'all'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(rows(), 'the group is a filter, not a mode').toEqual(['notes.txt', 'novel/ch01.md'])

    // An include label typed into the box becomes a removable chip.
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    const typeIn = async (input: HTMLInputElement, value: string): Promise<void> => {
      await act(async () => {
        setInput?.call(input, value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
      await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    }
    const includeInput = Array.from(host.querySelectorAll('input[type="text"]')).find(i => i.getAttribute('aria-label') === t('list.include')) as HTMLInputElement
    await typeIn(includeInput, 'ch0\\d')
    expect(Array.from(host.querySelectorAll('.je-chip')).map(c => c.textContent), 'the term became a label').toEqual(['ch0\\d ✕'])
    expect(rows()).toEqual(['novel/ch01.md'])

    // An exclude label can hide what is left, and clicking a label removes it.
    const excludeInput = Array.from(host.querySelectorAll('input[type="text"]')).find(i => i.getAttribute('aria-label') === t('list.exclude')) as HTMLInputElement
    await typeIn(excludeInput, 'ch01')
    expect(rows(), 'the exclude label hides it').toEqual([])
    const chips = Array.from(host.querySelectorAll('.je-chip'))
    await click(chips[chips.length - 1])
    await flush()
    expect(rows(), 'removing the exclude label leaves the include label in force').toEqual(['novel/ch01.md'])
    const remaining = Array.from(host.querySelectorAll('.je-chip'))
    expect(remaining.length, 'one label left').toBe(1)
    await click(remaining[0])
    await flush()
    expect(rows(), 'removing the last label restores the list').toEqual(['notes.txt', 'novel/ch01.md'])
    await cleanup()
  })

  it('☰ and ⚙ are switches: a second click closes what they opened', async () => {
    const { host, t, flush, cleanup, click } = await mountPanel()
    const byTitle = (title: string): HTMLButtonElement | undefined =>
      Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === title) as HTMLButtonElement | undefined

    const listBtn = byTitle(t('list.title'))!
    const gear = byTitle(t('settings.title'))!
    // Both overlays share the `.je-listbox` chrome, so they are told apart by role.
    const listPane = '[role="navigation"]'
    const settingsPane = `[aria-label="${t('settings.title')}"]`
    expect(host.querySelector(listPane), 'closed to start').toBeNull()

    await click(listBtn)
    await flush()
    expect(host.querySelector(listPane), 'first click opens the list').not.toBeNull()
    expect(listBtn.getAttribute('aria-expanded')).toBe('true')
    expect(listBtn.className, 'the button shows it is holding something open').toContain('je-btn-on')

    await click(listBtn)
    await flush()
    expect(host.querySelector(listPane), 'second click closes it again').toBeNull()
    expect(listBtn.getAttribute('aria-expanded')).toBe('false')
    expect(listBtn.className).not.toContain('je-btn-on')

    await click(gear)
    await flush()
    expect(host.querySelector(settingsPane), 'the gear opens its panel').not.toBeNull()
    await click(gear)
    await flush()
    expect(host.querySelector(settingsPane), 'and closes it').toBeNull()

    // The two overlays stay mutually exclusive in the direction that matters.
    await click(gear)
    await flush()
    await click(listBtn)
    await flush()
    expect(host.querySelector(listPane)).not.toBeNull()
    expect(host.querySelector(settingsPane), 'opening the list takes the gear panel away').toBeNull()
    await cleanup()
  })

  it('jumps the list to the document already on screen', async () => {
    const { host, t, flush, cleanup, click } = await mountPanel()
    await openDoc(host, t, flush, click)
    const proto = globalThis.HTMLElement.prototype as unknown as { scrollIntoView: (this: HTMLElement) => void }
    const original = proto.scrollIntoView
    const scrolled: string[] = []
    proto.scrollIntoView = function (this: HTMLElement): void { scrolled.push(this.getAttribute('data-je-file') ?? '?') }
    try {
      const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
      await click(listBtn)
      await flush()
      expect(scrolled, 'the current manuscript row is scrolled into view').toEqual(['novel/ch01.md'])
    } finally {
      proto.scrollIntoView = original
    }
    await cleanup()
  })

  it('the dialog asks how far the agent may reach, and remembers the answer', async () => {
    const restore = patchRects()
    try {
      const { host, t, prompts, flush, cleanup, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      await selectAndOpenDialog(host, t, click)

      const labels = [t('scope.paragraph'), t('scope.document'), t('scope.directory'), t('scope.workspace')]
      // Queried fresh: the dialog re-renders, so node identity does not survive.
      const segs = (): HTMLButtonElement[] => Array.from(host.querySelectorAll('.je-dialog .je-seg'))
        .filter(b => labels.includes(b.textContent ?? '')) as HTMLButtonElement[]
      const on = (label: string): boolean => (segs().find(b => b.textContent === label)?.className ?? '').includes('je-seg-on')
      expect(segs().map(b => b.textContent), 'four scope choices').toEqual(labels)
      expect(on(t('scope.paragraph')), 'the paragraph is the default').toBe(true)
      expect(on(t('scope.document')), 'other scopes start off').toBe(false)
      // Each button carries its own limit sentence as a tooltip, so the wording is
      // reviewable before sending.
      expect(segs()[3].getAttribute('title')).toBe(t('scope.line.workspace'))
      await click(segs()[1])
      expect(on(t('scope.document')), 'the pick is reflected in the dialog').toBe(true)

      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))!
      await click(send)
      await flush(3)
      expect(prompts).toHaveLength(1)
      expect(prompts[0]).toContain(t('scope.line.document'))
      expect(prompts[0], 'the paragraph limit is replaced, not appended to').not.toContain(t('scope.line.paragraph'))
      expect(localStorage.getItem('just-edit-review:scope'), 'the choice is a preference').toBe('document')

      // A later request in the same panel starts from the chosen scope.
      await selectAndOpenDialog(host, t, click)
      expect(on(t('scope.document')), 'the scope carries over').toBe(true)
      await cleanup()
    } finally {
      restore()
    }
  })

  it('a send whose reply is lost settles by observing the Session, not by spinning', async () => {
    const restore = patchRects()
    try {
      const { host, t, prompts, flush, cleanup, click, setSession, act } = await mountPanel(undefined, { stallPrompt: true })
      await openDoc(host, t, flush, click)
      await selectAndOpenDialog(host, t, click)
      const send = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('dialog.send'))!
      await click(send)
      await act(async () => { await new Promise(r => setTimeout(r, 80)) })
      expect(prompts.length, 'the request reached the wire').toBe(1)
      expect(host.querySelector('.je-dialog'), 'still unanswered, dialog stays').not.toBeNull()

      // The Host did take it: the submission now sits in the Session's pending queue.
      setSession({ running: false, pendingSubmissions: [{ requestId: 'r1', text: prompts[0], time: Date.now(), placement: 'chat', attachments: [] }] })
      // Re-render first (that is what refreshes the observation the send reads),
      // then give the recovery's poll real time to notice it.
      await flush()
      await act(async () => { await new Promise(r => setTimeout(r, 400)) })
      await flush()

      expect(host.querySelector('.je-dialog'), 'the dialog closes instead of stuck on 发送中').toBeNull()
      expect(host.textContent, 'the panel says what happened').toContain(t('dialog.lostReply'))
      expect(prompts.length, 'delivery was observed, so nothing was re-sent').toBe(1)
      await cleanup()
    } finally {
      restore()
    }
  })

  it('the watching switch takes the change streams down and brings them back', async () => {
    let opened = 0
    const base = makeRemote()
    const counting = {
      ...base,
      changes(s: unknown, l: { path: string }, signal?: AbortSignal) {
        opened += 1
        return base.changes(s, l, signal)
      },
    }
    const { host, t, flush, cleanup, click } = await mountPanel(counting as never)
    await openDoc(host, t, flush, click)
    await flush()
    expect(opened, 'the file watch and the root watch are live').toBeGreaterThanOrEqual(2)
    expect(host.querySelector('.je-watch')?.className).toContain('je-watch-on')

    const { setWatchEnabled } = await import('../package/src/client/settings.ts')
    try {
      const gear = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('settings.title'))!
      await click(gear)
      const row = Array.from(host.querySelectorAll('.je-settings-row')).find(r => r.textContent?.includes(t('settings.watch')))
      if (row === undefined) throw new Error('watching row missing from the settings view')
      const off = Array.from(row.querySelectorAll('button')).find(b => b.textContent === t('settings.off'))!
      const before = opened
      await click(off)
      await flush()
      expect(localStorage.getItem('just-edit-review:watch'), 'the switch persists').toBe('0')
      expect(host.querySelector('.je-watch')?.className, 'the header says no live watch').toContain('je-watch-off')
      expect(opened, 'turning it off opens nothing new').toBe(before)

      const on = Array.from(row.querySelectorAll('button')).find(b => b.textContent === t('settings.on'))!
      await click(on)
      await flush()
      expect(opened, 'turning it back on re-arms the streams').toBeGreaterThan(before)
      expect(host.querySelector('.je-watch')?.className).toContain('je-watch-on')
    } finally {
      setWatchEnabled(true)
    }
    await cleanup()
  })

  it('reports the loaded build in the panel settings view', async () => {
    const { PLUGIN_VERSION } = await import('../package/src/client/version.ts')
    const { host, t, cleanup, click } = await mountPanel()
    const gear = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('settings.title'))!
    await click(gear)
    expect(host.textContent).toContain(t('settings.version'))
    expect(host.textContent, 'a user on a phone can tell which build is loaded').toContain(`v${PLUGIN_VERSION}`)
    await cleanup()
  })

  it('offers 修改 / 增加 / 删除 on the bar: the middle one adds, not a second revise', async () => {
    const restore = patchRects()
    try {
      const { host, t, flush, cleanup, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      const paragraph = host.querySelector('p[data-je-s="3"]')
      const textNode = paragraph?.firstChild
      if (paragraph === null || textNode === null) throw new Error('paragraph block not found')
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      await click(host.querySelector('.je-body') as HTMLElement, 'mouseup')
      const bar = host.querySelector('.je-selbar')
      const labels = Array.from(bar!.querySelectorAll('button')).map(b => b.textContent)
      expect(labels).toEqual([t('action.modify'), t('action.insert'), t('action.delete')])
      await cleanup()
    } finally {
      restore()
    }
  })

  it('anchors the selection action bar below the text, clear of native selection UI', async () => {
    const restore = patchRects()
    try {
      const { host, t, flush, cleanup, click } = await mountPanel()
      await openDoc(host, t, flush, click)
      // jsdom reports no layout; give the panel a box so the fit decision is real.
      const root = host.querySelector('.je-root') as HTMLElement
      Object.defineProperty(root, 'clientHeight', { value: 600, configurable: true })
      Object.defineProperty(root, 'clientWidth', { value: 400, configurable: true })
      const paragraph = host.querySelector('p[data-je-s="3"]')
      const textNode = paragraph?.firstChild
      if (paragraph === null || textNode === null) throw new Error('paragraph block not found')
      const range = document.createRange()
      range.setStart(textNode, 0)
      range.setEnd(textNode, 4)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      await click(host.querySelector('.je-body') as HTMLElement, 'mouseup')
      const bar = host.querySelector('.je-selbar') as HTMLElement | null
      expect(bar, 'the bar appears').not.toBeNull()
      // The fake selection rect bottoms out at 114; the bar must sit under it.
      expect(Number.parseFloat(bar!.style.top), 'below the selection').toBe(122)
      await cleanup()
    } finally {
      restore()
    }
  })

  it('streams partial listings and can stop a slow walk', async () => {
    // A slow wire: the root answers, then a subdirectory never does until the
    // user stops the walk. The panel must show what it has, not sit on "listing".
    const remote = {
      async list(_s: unknown, location: { path: string }, signal?: AbortSignal) {
        if (location.path === '/w') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }, { name: 'README.md', type: 'file' as const }], truncated: false } }
        return new Promise(resolve => {
          signal?.addEventListener('abort', () => resolve({ ok: false, error: { code: 'aborted', message: 'aborted' } }))
        })
      },
      async read() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _l: { path: string }, signal?: AbortSignal) {
        return { [Symbol.asyncIterator]() { return { next: () => new Promise<IteratorResult<unknown>>(resolve => { signal?.addEventListener('abort', () => resolve({ done: true, value: undefined })) }) } } }
      },
    }
    const { host, t, flush, cleanup, click } = await mountPanel(remote as never)
    const listBtn = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))!
    await click(listBtn)
    await flush()

    // The first directory landed: the entry is listed while the walk continues.
    expect(Array.from(host.querySelectorAll('button')).some(b => b.textContent?.includes('README.md')), 'partial entry shown').toBe(true)
    expect(host.textContent, 'scanning progress shown').toContain(t('list.scanning').replace('{n}', '1'))

    const stop = Array.from(host.querySelectorAll('button')).find(b => b.textContent === t('list.cancel'))!
    await click(stop)
    await flush()
    expect(host.textContent).not.toContain(t('list.scanning'))
    expect(Array.from(host.querySelectorAll('button')).some(b => b.textContent?.includes('README.md')), 'found entries survive the stop').toBe(true)
    await cleanup()
  })

  it('survives a host with no right Sidebar: card + panel still register, the card falls back to the editor', async () => {
    // The Cordis context throws when `apply` reads ctx.sidebarRight here. This
    // once aborted the whole activation and silently killed the review card.
    const { t, cleanup, click, act, ReviewCard, openedTabs } = await mountPanel(undefined, { noSidebar: true })

    const host2 = document.createElement('div')
    document.body.appendChild(host2)
    const { createRoot } = await import('react-dom/client')
    const root2 = createRoot(host2)
    const opened: Array<[string, unknown]> = []
    const block = { args: { text: (key: string) => (key === 'file' ? 'novel/ch01.md' : null), number: () => null } }
    await act(async () => {
      root2.render(React.createElement(ReviewCard as any, { block, t, openFile: (p: string, o: unknown) => opened.push([p, o]) }))
    })
    expect(host2.querySelector('.je-reviewcard-tag')?.textContent).toBe(t('card.title'))
    const fileBtn = host2.querySelector('.je-reviewcard-file') as HTMLButtonElement
    await click(fileBtn)
    expect(openedTabs, 'no panel opener without the Sidebar service').toHaveLength(0)
    expect(opened).toEqual([['novel/ch01.md', undefined]])

    await act(async () => { root2.unmount() })
    host2.remove()
    await cleanup()
  })

  it('the user-text rule turns a panel-sent review header into a jump node', async () => {
    const { t, cleanup, rules } = await mountPanel()
    const rule = rules.find(r => r.id === 'just-edit-review')
    expect(rule, 'user-text rule registered').toBeDefined()

    // Build a real message the panel would send, so header wording matches.
    const { buildReviewMessage } = await import('../package/src/client/prompt.ts')
    const copy = {
      tag: t('prompt.tag'), file: t('prompt.file'), lines: t('prompt.lines'),
      instruction: 'instr', quoteStart: '«', quoteEnd: '»',
      descriptionLabel: 'desc', emptyDescription: '', actionNotes: { default: 'c' }, scopes: { paragraph: 's' },
    }
    const scopeOf = { scope: 'paragraph' as const }
    const text = buildReviewMessage({
      action: { id: 'modify', labelKey: 'action.modify', label: '修改' }, actionLabel: '修改',
      path: 'README.md', startLine: 1, endLine: 53, selection: 'the body', description: 'note', copy, ...scopeOf,
    })
    const headerEnd = text.indexOf('\n')

    const node = rule!.match(text, 0)
    expect(node.id).toBe('just-edit-review')
    expect(node.start).toBe(0)
    expect(node.end).toBe(headerEnd)
    expect(node.data).toEqual({ file: 'README.md', line: 1, end: 53 })

    // The rule only claims a span at a real header start, never mid-text.
    expect(rule!.match(text, 1)).toBeUndefined()
    expect(rule!.match('just some other 【稿件审阅 · 修改】message', 0)).toBeUndefined()

    // A header with no line range still yields the file (jump to the top).
    const noRange = buildReviewMessage({
      action: { id: 'delete', labelKey: 'action.delete', label: '删除' }, actionLabel: '删除',
      path: 'novel/ch01.md', selection: 'x', description: '', copy, ...scopeOf,
    })
    expect(rule!.match(noRange, 0).data).toEqual({ file: 'novel/ch01.md', line: undefined, end: undefined })
    await cleanup()
  })

  it('the in-message jump chip navigates the panel to its passage', async () => {
    const { t, cleanup, act, click, JumpChip, rules, openedTabs } = await mountPanel()
    expect(JumpChip, 'keyed jump-chip component registered').toBeDefined()
    const rule = rules.find(r => r.id === 'just-edit-review')!

    const node = rule.match('【稿件审阅 · 修改】文件：README.md（约第 1–53）\n请审阅…', 0)
    const raw = '【稿件审阅 · 修改】文件：README.md（约第 1–53）'

    const host3 = document.createElement('div')
    document.body.appendChild(host3)
    const { createRoot } = await import('react-dom/client')
    const root4 = createRoot(host3)
    await act(async () => { root4.render(React.createElement(JumpChip as any, { node, raw })) })

    const chip = host3.querySelector('.je-jumpchip') as HTMLButtonElement
    expect(chip, 'chip renders the raw header inline').not.toBeNull()
    expect(chip.textContent).toBe(raw)
    expect(chip.getAttribute('data-dsh-adapt'), 'opts out of DSH Go phone touch-target resizing').toBe('off')
    await click(chip)
    expect(openedTabs).toEqual([{ kind: 'just-edit-review', params: { file: 'README.md', line: 1, end: 53 } }])

    await act(async () => { root4.unmount() })
    host3.remove()
    await cleanup()
  })
})
