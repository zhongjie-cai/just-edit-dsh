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

// The real build inlines CSS as a default-exported string (css-text plugin);
// vitest would hand out a CSS-modules class map instead — mock to match.
vi.mock('../package/src/client/panel.module.css', () => ({ default: '.je-root{}' }))

beforeAll(() => {
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
})

const DOC = '# 第一章\n\n他缓缓站起身。\n\n第二段文字。'

/** Scripted remote: two listing levels, one readable document, hanging watch streams. */
function makeRemote() {
  return {
    async list(_s: unknown, p: string) {
      if (p === '') return { ok: false, error: { code: 'gateway/bad-request', message: 'path is required' } }
      if (p === '.') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }, { name: 'notes.txt', type: 'file' as const }], truncated: false } }
      if (p === 'novel') return { ok: true, value: { path: p, entries: [{ name: 'ch01.md', type: 'file' as const, size: 96 }], truncated: false } }
      return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
    },
    async read(_s: unknown, p: string) {
      if (p !== 'novel/ch01.md') return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      return { ok: true, value: { absolutePath: '/w/novel/ch01.md', version: 'v1', offset: 1, text: DOC, lines: DOC.split('\n').length, eof: true } }
    },
    async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
    async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
    changes(_s: unknown, _p: string, signal?: AbortSignal) {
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
async function mountPanel(remoteOverride?: ReturnType<typeof makeRemote>) {
  const { zh } = await import('../package/src/client/locales.ts')
  const { apply } = await import('../package/src/client/index.ts')
  const t = (k: string) => zh[k] ?? k

  let Panel: ((props: any) => any) | undefined
  const prompts: string[] = []
  const ctx = {
    effect: (fn: () => (() => void) | void) => { const d = fn(); return typeof d === 'function' ? d : undefined },
    locale: { register: () => undefined, bind: () => t },
    sidebarRightTabs: { register: () => () => undefined },
    slots: {
      inject: (_slot: string, cb: () => unknown) => { cb(); return () => undefined },
      register: (options: any, component: any) => {
        if (options.name === 'sidebar.right.pane.tab') Panel = component
        return () => undefined
      },
    },
    remote: { workspaceFiles: remoteOverride ?? makeRemote() },
    sessions: {
      binding: () => ({
        session: {
          prompt: async (content: { type: string; text: string }[]) => {
            prompts.push(content[0].text)
            return { ok: true, value: { requestId: 'r1' } }
          },
        },
      }),
    },
  }
  apply(ctx)
  if (Panel === undefined) throw new Error('panel component was not registered')

  const { createRoot } = await import('react-dom/client')
  const { act } = await import('react')
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  let sessionSnap: unknown = { running: false, pendingSubmissions: [] }
  // Mirror the host contract: selector argument is mandatory (the real one
  // throws "selector is not a function" when called argument-less).
  const useSession = (sel: (s: unknown) => unknown): unknown => sel(sessionSnap)
  const setSession = (s: unknown): void => { sessionSnap = s }
  const deps = { remote: ctx.remote.workspaceFiles, sessions: ctx.sessions }

  await act(async () => {
    root.render(React.createElement(Panel as any, { sessionId: 's1', t, useSession, deps }))
  })
  const flush = async (n = 12): Promise<void> => {
    for (let i = 0; i < n; i++) await act(async () => { await Promise.resolve() })
  }
  await flush()

  const cleanup = async (): Promise<void> => {
    await act(async () => { root.unmount() })
    host.remove()
    // Isolation: the store persists last-opened per session in localStorage.
    localStorage.clear()
  }
  const click = async (el: Element, type = 'click'): Promise<void> => {
    await act(async () => { el.dispatchEvent(new MouseEvent(type, { bubbles: true })) })
  }
  return { host, t, prompts, flush, cleanup, act, click, setSession }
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
      const { host, t, prompts, flush, cleanup, act } = await mountPanel()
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
      const message = prompts[0]
      expect(message).toContain(`【${t('prompt.tag')} · ${t('action.modify')}】`)
      expect(message).toContain('novel/ch01.md')
      expect(message).toContain(t('prompt.quoteStart'))
      expect(message).toContain('他缓缓站起身。')
      expect(message).toContain(t('prompt.quoteEnd'))
      expect(message).toContain(`${t('prompt.descriptionLabel')}：让节奏更紧凑`)
      expect(message).toContain(t('prompt.constraint.modify'))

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
      async list(_s: unknown, p: string) {
        if (p === '') return { ok: false, error: { code: 'gateway/bad-request', message: 'path is required' } }
        if (p === '.') return { ok: true, value: { path: '', entries: [{ name: 'novel', type: 'directory' as const }], truncated: false } }
        if (p === 'novel') return { ok: true, value: { path: p, entries: [{ name: 'ch01.md', type: 'file' as const }], truncated: false } }
        return { ok: false, error: { code: 'workspace-file/not-found', message: 'nf' } }
      },
      async read() {
        readCalls++
        const text = readCalls === 1 ? DOC : DOC2
        return { ok: true, value: { absolutePath: '/w/novel/ch01.md', version: readCalls === 1 ? 'v1' : 'v2', offset: 1, text, lines: text.split('\n').length, eof: true } }
      },
      async stat() { return { ok: false, error: { code: 'x', message: 'x' } } },
      async readBytes() { return { ok: false, error: { code: 'x', message: 'x' } } },
      changes(_s: unknown, _p: string, signal?: AbortSignal) {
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
})
