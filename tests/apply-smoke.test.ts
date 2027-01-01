/**
 * Activation smoke test: execute the BUILT client.js through a simulated
 * ModuleLoader and a fake Cordis client context, asserting every registration
 * the panel relies on happens correctly. Catches wiring regressions
 * (renamed services, broken locales, slot-name typos) without a browser.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const bundlePath = path.resolve(__dirname, '../package/client.js')

interface SlotReg { name: string; key?: string; id?: string; locale?: string; component: unknown }
interface TabDef { id: string; kind: string; priority?: string; title: (addr: string) => string; guide?: { id: string; order: number; title: () => string; description?: () => string }[] }

/** Run the bundle with a fake loader + fake ctx; returns what was registered. */
function activate() {
  const src = readFileSync(bundlePath, 'utf8')
  let captured: { id: string; factory: (req: (n: string) => unknown) => unknown } | undefined

  // ModuleLoader stand-in the banner expects.
  ;(globalThis as any).window = { __ModuleLoader__: { load: (m: typeof captured) => { captured = m } } }

  // eslint-disable-next-line no-new-func
  new Function('window', src)((globalThis as any).window)
  if (captured === undefined) throw new Error('bundle did not register with the loader')

  // External modules resolved by factory(require): only react, stubbed.
  const fakeRequire = (name: string): unknown => {
    if (name === 'react') return { createElement: () => null, Component: class {} }
    throw new Error(`unexpected external require: ${name}`)
  }
  const exports = captured.factory(fakeRequire) as {
    apply?: (ctx: unknown) => void
    inject?: string[]
  }

  const disposers: (() => void)[] = []
  const tabDefs: TabDef[] = []
  const slotRegs: { slot: string; reg: SlotReg }[] = []
  let dictionaries: Record<string, Record<string, string>> | undefined
  let localeNs: string | undefined

  const ctx = {
    effect: (fn: () => (() => void) | void, _label?: string) => {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
    },
    locale: {
      register: (ns: string, dicts: Record<string, Record<string, string>>) => {
        localeNs = ns
        dictionaries = dicts
      },
      bind: (ns: string) => (key: string) => dictionaries?.[ns]?.[key] ?? dictionaries?.zh?.[key] ?? key,
    },
    sidebarRightTabs: {
      register: (def: TabDef) => { tabDefs.push(def); return () => { tabDefs.splice(tabDefs.indexOf(def), 1) } },
    },
    slots: {
      inject: (slot: string, cb: () => unknown) => {
        const reg = cb() as SlotReg
        slotRegs.push({ slot, reg })
        return () => { slotRegs.splice(slotRegs.findIndex(r => r.reg === reg), 1) }
      },
      register: (_options: SlotReg, component: unknown): SlotReg => ({ ..._options, component }),
    },
    remote: { workspaceFiles: {} },
    sessions: {},
  }

  expect(exports.apply, 'bundle exports apply').toBeTypeOf('function')
  exports.apply!(ctx)

  return {
    id: captured.id,
    inject: exports.inject ?? [],
    localeNs,
    dictionaries,
    tabDefs,
    slotRegs,
    dispose: () => disposers.forEach(d => d()),
  }
}

describe('built client bundle activation', () => {
  it('registers dictionaries, tab type, and both slot bodies', () => {
    const r = activate()
    expect(r.id).toBe('@zhongjie-cai/just-edit-review')

    // Service dependencies use the dot-vocabulary of the client runner. The
    // navigation face (sidebarRight) and the user-text registry (uiConversation)
    // back the card/chip jumps; both ship wherever the chat sidebar renders.
    expect(r.inject).toEqual(expect.arrayContaining(['slots', 'locale', 'uiConversation', 'sidebarRight', 'sidebarRightTabs', 'contextMenus', 'sessions', 'remote', 'remote.workspaceFiles']))

    expect(r.localeNs).toBe('justEditReview')
    expect(r.dictionaries).toBeDefined()
    expect(Object.keys(r.dictionaries!.zh).length).toBeGreaterThan(30)
    expect(r.dictionaries!.en['tab.title']).toBeTruthy()

    expect(r.tabDefs).toHaveLength(1)
    const def = r.tabDefs[0]
    expect(def.id).toBe('@zhongjie-cai/just-edit-review')
    expect(def.kind).toBe('just-edit-review')
    expect(def.priority).toBe('extension')
    // The tab-chip title comes from this thunk (the title seat is not overridden).
    expect(def.title('')).toBe('just-edit')
    // A workspace-file resource address names its own file title (global
    // jump-to-panel); the actual CLAIM is gated by the takeover flag + a
    // Shift-click (see the mount test), so with defaults (off, no Shift) the
    // claim declines everything and the built-in preview keeps these files.
    expect(def.title('dsh-resource://file/session/s1/home/me/ch01.md')).toBe('ch01.md')
    expect((def as any).canOpen('dsh-resource://file/session/s1/home/me/ch01.md')).toBe(false)
    expect((def as any).canOpen('dsh-resource://file/session/s1/home/photo.png')).toBe(false)
    expect((def as any).canOpen('sidebar://just-edit-review')).toBe(false)
    expect(def.guide?.[0].title()).toBe('稿件审阅')
    expect(def.guide?.[0].description?.()).toContain('Markdown')

    const names = r.slotRegs.map(s => [s.slot, s.reg.name, s.reg.key])
    expect(names).toEqual(expect.arrayContaining([
      ['sidebar.right.pane.tab', 'sidebar.right.pane.tab', '@zhongjie-cai/just-edit-review'],
      // The chat-tool review card and the in-message jump chip.
      ['tool.call.toolview', 'tool.call.toolview', 'review_request'],
      ['conversation.user.text.node', 'conversation.user.text.node', 'just-edit-review'],
    ]))
    // The title seat is intentionally NOT overridden: an overriding component
    // that assumed an injected `t` rendered an empty chip. The framework falls
    // back to the tab-type `title` thunk.
    expect(names.some(n => n[0] === 'sidebar.right.pane.tab.title')).toBe(false)
    for (const s of r.slotRegs) expect(s.reg.component).toBeTypeOf('function')

    // Disposal path returns clean disposers from every effect.
    r.dispose()
    expect(r.tabDefs).toHaveLength(0)
    expect(r.slotRegs).toHaveLength(0)
  })

  it('locale keys used by the panel all exist in both dictionaries', () => {
    const r = activate()
    const used = [
      'tab.title', 'guide.title', 'guide.description', 'status.idle', 'status.running', 'status.updated', 'status.viewChanges', 'status.queued', 'panel.error',
      'watch.on', 'watch.off', 'list.title', 'list.loading', 'list.empty', 'list.error', 'list.retry', 'list.truncated',
      'list.scanning', 'list.cancel', 'settings.version', 'settings.versionHint',
      'list.cached', 'list.refresh', 'list.kind', 'list.kind.all', 'list.kind.md', 'list.kind.txt',
      'list.include', 'list.exclude', 'list.includePlaceholder', 'list.excludePlaceholder',
      'list.chipRemove', 'list.clearFilters',
      'list.close', 'list.partialErrors', 'doc.notSelected', 'doc.loading', 'doc.missing', 'doc.truncated', 'doc.reload',
      'doc.retryLoad', 'doc.lines', 'doc.frontmatter', 'action.modify', 'action.insert', 'action.delete', 'dialog.title',
      'dialog.descriptionPlaceholder', 'dialog.send', 'dialog.sending', 'dialog.cancel', 'dialog.hint', 'dialog.failed',
      'dialog.unavailable', 'dialog.escWarn', 'dialog.sourceQuote', 'dialog.pickedQuote', 'prompt.tag', 'prompt.file', 'prompt.lines',
      'dialog.lostReply', 'dialog.noReply', 'settings.watch', 'settings.watchHint',
      'doc.refreshFailed', 'doc.refreshEmpty', 'dialog.networkLost',
      'prompt.instruction', 'prompt.quoteStart', 'prompt.quoteEnd', 'prompt.descriptionLabel', 'prompt.emptyDescription',
      'action.note.modify', 'action.note.insert', 'action.note.delete', 'action.note.default',
      'scope.label', 'scope.hint', 'scope.paragraph', 'scope.document', 'scope.directory', 'scope.workspace',
      'scope.line.paragraph', 'scope.line.document', 'scope.line.directory', 'scope.line.workspace',
    ]
    for (const key of used) {
      expect(r.dictionaries!.zh[key], `zh.${key}`).toBeTruthy()
      expect(r.dictionaries!.en[key], `en.${key}`).toBeTruthy()
    }
    r.dispose()
  })
})

describe('built bundle identity', () => {
  it('stamps name and version into the bundle so the panel reports the real build', () => {
    const src = readFileSync(bundlePath, 'utf8')
    const pkg = JSON.parse(readFileSync(path.resolve(__dirname, '../package/package.json'), 'utf8')) as { name: string; version: string }
    expect(src, 'the module id is the package name').toContain(JSON.stringify(pkg.name))
    expect(src, 'the esbuild define carries the release version').toContain(JSON.stringify(pkg.version))
    expect(src, 'no unsubstituted define token survives').not.toContain('__PLUGIN_VERSION__')
  })

  it('carries no machine-specific path, so a rebuild elsewhere is byte-identical', () => {
    // The bundle is committed, and CI asserts the committed copy equals a fresh
    // build. That only holds if no build path leaks into the output: an absolute
    // path in one module header (a `css-text:` pseudo-module once did) makes the
    // artifact differ per machine — Windows here, Linux there.
    const headers = readFileSync(bundlePath, 'utf8').split('\n')
      .filter(line => /^\/\/ \S+$/.test(line))
      .map(line => line.slice(3).replace(/^css-text:/, ''))
    expect(headers.length, 'module headers exist').toBeGreaterThan(5)
    for (const header of headers) {
      expect(header, 'no drive-letter path').not.toMatch(/[A-Za-z]:[\\/]/)
      expect(header, 'no Windows separator').not.toContain('\\')
      expect(header, 'no absolute path').not.toMatch(/^\//)
    }
  })
})
