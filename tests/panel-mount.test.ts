/**
 * Mount test: render the real panel (via apply's registered component) in
 * jsdom against a scripted workspaceFiles remote, walking the primary flow:
 * guide-open list → pick a manuscript → rendered document + status widgets.
 * Deepens the activation smoke from "registrations happen" to "the UI works".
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
      if (p === '') return { ok: true, value: { path: p, entries: [{ name: 'novel', type: 'directory' as const }, { name: 'notes.txt', type: 'file' as const }], truncated: false } }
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

describe('panel mount', () => {
  it('lists, opens, and renders a manuscript with status widgets', async () => {
    const { zh } = await import('../package/src/client/locales.ts')
    const { apply } = await import('../package/src/client/index.ts')
    const t = (k: string) => zh[k] ?? k

    let Panel: ((props: any) => any) | undefined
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
      remote: { workspaceFiles: makeRemote() },
      sessions: { binding: () => ({ session: { prompt: async () => ({ ok: true, value: { requestId: 'r1' } }) } }) },
    }
    apply(ctx)
    if (Panel === undefined) throw new Error('panel component was not registered')

    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react')
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)

    const useSession = () => ({ running: false, pendingSubmissions: [] })
    const deps = { remote: ctx.remote.workspaceFiles, sessions: ctx.sessions }

    await act(async () => {
      root.render(React.createElement(Panel as any, { sessionId: 's1', t, useSession, deps }))
    })
    // Flush the recursive listing and the document-less initial state.
    for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve() })

    expect(host.textContent).toContain(t('status.idle'))
    expect(host.textContent).toContain(t('doc.notSelected'))

    // Open the manuscript list, then the only manuscript.
    const listButton = Array.from(host.querySelectorAll('button')).find(b => b.getAttribute('title') === t('list.title'))
    if (listButton === undefined) throw new Error('list button missing')
    await act(async () => { listButton.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    expect(host.textContent).toContain('novel/ch01.md')
    expect(host.textContent).not.toContain('notes.txt')

    const fileButton = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes('novel/ch01.md'))
    if (fileButton === undefined) throw new Error('file button missing')
    await act(async () => { fileButton.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve() })

    // The rendered document: heading + paragraph from the markdown pipeline.
    expect(host.querySelector('h1')?.textContent).toBe('第一章')
    expect(host.textContent).toContain('他缓缓站起身。')
    expect(host.textContent).toContain('第二段文字。')
    // Breadcrumb, line meta, and the watch indicator.
    expect(host.querySelector('.je-crumb-path')?.textContent).toBe('novel/ch01.md')
    expect(host.querySelector('.je-watch-on')).toBeTruthy()

    await act(async () => { root.unmount() })
    host.remove()
  })
})
