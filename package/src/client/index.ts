/**
 * Client half of the just-edit review bundle: registers the right-Sidebar tab
 * type "just-edit-review" and its body/title renderers.
 *
 * The module talks to the Host only through Remote contracts
 * (`remote.workspaceFiles`, the client session layer) and the Web shell's slot
 * system, so a dsh-go host that serves the same web client and wire API can
 * load it unchanged.
 */
import { createElement } from 'react'
import { NS, zh, en } from './locales.ts'
import { PanelBoundary, ReviewPanel } from './panel.tsx'
import { ReviewRequestCard } from './review-card.tsx'
import { ReviewJumpChip } from './review-jump.tsx'
import { setReviewOpener, type JumpTarget } from './jump.ts'
import { PluginSettings } from './plugin-settings.tsx'
import { parseFileResource, isManuscriptPath, basenameOfPath, relativizePath, sessionWorkspace } from './fs.ts'
import { loadReplacePreview, loadWatchEnabled, getReplacePreview, noteShiftClick, shiftClickActive } from './settings.ts'

/** Published bundle identity; one place to change when the npm name changes. */
export const PACKAGE_ID = '@zhongjie-cai/just-edit-review'

/** The patch row id this bundle inserts (also the plugin-manager entry id). */
export const ROW_ID = 'just-edit-review'

/** Implementation identity: unique across the tab system; also the seat key. */
export const REVIEW_ID = PACKAGE_ID

/** Kind discriminator for tabs of this type (page type: opened from the guide). */
export const REVIEW_KIND = 'just-edit-review'

/** Node id the user-text rule emits for a review-request header; also its keyed-slot key. */
export const REVIEW_TEXT_KEY = 'just-edit-review'

/** Required client services; absent ones keep this plugin inactive. */
export const inject = ['slots', 'locale', 'uiConversation', 'sidebarRight', 'sidebarRightTabs', 'contextMenus', 'sessions', 'remote', 'remote.workspaceFiles']

/**
 * Register copy, the tab type, and its body/title entries for the module lifetime.
 * @param ctx - client Cordis context.
 */
export function apply(ctx: any): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'just-edit-review: dictionaries')

  const t = ctx.locale.bind(NS)

  // The takeover flag (default off) and a Shift-click tracker both feed the
  // file-resource `canOpen` below: with the flag on we claim every manuscript,
  // and with it off a Shift+click still routes one manuscript to the panel.
  // Loading reads localStorage once per activation.
  loadReplacePreview()
  loadWatchEnabled()
  ctx.effect(() => {
    if (typeof document === 'undefined') return
    const onClick = (event: MouseEvent): void => { if (event.shiftKey) noteShiftClick() }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, 'just-edit-review: shift-click tracker')

  // Panel dependencies: stable per plugin activation. The slot framework adds
  // `sessionId`, `useSession`, and `t` to every session-scope tab component.
  // The boundary turns any panel crash into a readable card, not a blank pane.
  // `sidebarRight` is read once, defensively: the Cordis context throws an
  // AccessError for a service this plugin cannot see, and that must not abort
  // the whole activation — the panel and review card still register, and the
  // card falls back to the plain editor open.
  let sidebarRight: any
  try { sidebarRight = (ctx as any).sidebarRight } catch { sidebarRight = undefined }
  const deps = {
    remote: ctx.remote.workspaceFiles,
    sessions: ctx.sessions,
    // In-manuscript links to non-manuscript files (images, code, PDFs) hand
    // their resource address to the Sidebar; the claim bands decide the tab.
    openResource: typeof sidebarRight?.openResource === 'function'
      ? (address: string) => { try { sidebarRight.openResource(address) } catch { /* the Sidebar declined the address */ } }
      : undefined,
  }
  const Panel = (props: any) => createElement(
    PanelBoundary, { t },
    createElement(ReviewPanel, { ...props, deps }),
  )

  // Cross-opener for the chat card and in-message chip: the right-Sidebar
  // navigation face opens this tab's page kind with navigation params, which
  // the panel turns into "open this manuscript, reveal this line".
  let openReviewTab: ((params: { file: string; line?: number; end?: number; hostId?: string }) => boolean) | undefined
  if (typeof sidebarRight?.openTab === 'function') {
    openReviewTab = (params) => {
      try {
        sidebarRight.openTab(REVIEW_KIND, { params })
        return true
      } catch {
        return false
      }
    }
  }
  // Hand the opener to the module bridge so the keyed in-message chip (which
  // the slot framework renders with only its node) can jump too.
  setReviewOpener(openReviewTab)

  // A context-menu entry on any workspace-file target (file links, file tree,
  // diffs): 「用审阅面板打开」. It is independent of the takeover flag and the
  // Shift gesture: an explicit menu choice always routes a manuscript here.
  ctx.effect(() => {
    let contextMenus: any
    try { contextMenus = (ctx as any).contextMenus } catch { return }
    if (typeof contextMenus?.register !== 'function') return
    return contextMenus.register({
      id: 'just-edit-review',
      target: 'file',
      order: 60,
      resolve: (target: { sessionId?: unknown; path?: unknown; line?: unknown; hostId?: unknown }) => {
        if (typeof target?.path !== 'string' || !isManuscriptPath(target.path)) return []
        return [{
          id: 'just-edit-review.open',
          label: t('menu.open'),
          run: () => {
            // Menu targets carry absolute paths and, for a Session running its
            // tool calls on a remote execution host, that host's handle. Match
            // the panel's own root when the host agrees; otherwise keep the
            // absolute path and route the read to the named host.
            const host = typeof target.hostId === 'string' && target.hostId !== '' ? target.hostId : undefined
            const workspace = sessionWorkspace(ctx.sessions, target.sessionId)
            const file = host !== undefined && host !== workspace?.hostId
              ? target.path as string
              : relativizePath(workspace?.root, target.path as string)
            openReviewTab?.({ file, line: typeof target.line === 'number' ? target.line : undefined, hostId: host })
          },
        }]
      },
    })
  })

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: REVIEW_ID,
    kind: REVIEW_KIND,
    priority: 'extension',
    // Claim workspace-file resources so the ordinary file links the agent
    // writes (and the ones in the file tree / diffs) open in the review panel
    // instead of the built-in document preview. That preview registers at the
    // `fallback` band, so an `extension` claiming the same address wins — this
    // is the designed override point. `canOpen` narrows the takeover to
    // manuscripts (`.md`/`.markdown`/`.txt`); every other file type drops back
    // to the preview untouched.
    patterns: ['dsh-resource://file/[\\s\\S]+'],
    canOpen: (address: string) => {
      const file = parseFileResource(address)
      if (file === undefined || !isManuscriptPath(file.path)) return false
      // Claim when the takeover flag is on, OR when this open was fired by a
      // Shift+click (recorded just before, synchronously, in the capture phase).
      return getReplacePreview() === true || shiftClickActive()
    },
    // The tab-chip title. We intentionally do NOT override the
    // `sidebar.right.pane.tab.title` seat: that seat injects `useTabInfo`/`tab`
    // but not `t`, and an overriding component that assumed `t` rendered an
    // empty chip. Left unregistered, the framework falls back to this thunk —
    // a file resource names its own file, the guide page stays "just-edit".
    title: (address: string) => {
      const file = parseFileResource(address)
      return file !== undefined ? basenameOfPath(file.path) : 'just-edit'
    },
    guide: [{
      id: 'manuscripts',
      order: 450,
      title: () => t('guide.title'),
      description: () => t('guide.description'),
    }],
  }), 'just-edit-review: tab type')

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab', key: REVIEW_ID, locale: NS,
  }, Panel)), 'just-edit-review: body')

  // Chat-stream presentation for the Host tool: keyed by the wire tool name,
  // so a `review_request` call renders as a review card instead of the
  // generic row. Compositions without the slot (or without this client half)
  // keep the generic ToolCallView the Host declares — presentation only.
  ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
    name: 'tool.call.toolview', key: 'review_request', locale: NS,
  }, (props: any) => createElement(ReviewRequestCard, { ...props, openReview: openReviewTab }))), 'just-edit-review: review card')

  // The plugin detail page's 设置 tab: registering this keyed slot is what makes
  // the row carry configuration (the page's ledger follows the slot). Keyed by
  // `<package name>#<row id>` as the patch declares the row.
  ctx.effect(() => {
    try {
      return ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        // Keyed `<package name>#<row id>`, exactly as the bundle's patch declares.
        name: 'plugins.row.config', key: `${PACKAGE_ID}#${ROW_ID}`,
      }, (props: any) => createElement(PluginSettings, { t, view: props?.view ?? 'page' })))
    } catch {
      // Compositions without the Plugins page slot: nothing to add.
      return undefined
    }
  }, 'just-edit-review: plugin settings')

  // Turn the header line of a review-request message the panel sent into a
  // clickable node (key `REVIEW_TEXT_KEY`), so the message itself jumps to the
  // passage — the counterpart of the chat-tool review card. The header is
  //   【<tag> · <action>】<fileLabel>：<path>（<linesLabel> N[–M]）
  // We anchor on the configured tag (already the panel's own filter) and read
  // the path after the first full-width colon and the line numbers out of the
  // full-width parentheses, so localized labels between them do not matter.
  ctx.effect(() => {
    const marker = `【${t('prompt.tag')} · `
    const rule = {
      id: REVIEW_TEXT_KEY,
      order: 50,
      match: (text: string, from: number): any => {
        if (!text.startsWith(marker, from)) return undefined
        const lineEnd = text.indexOf('\n', from)
        const stop = lineEnd === -1 ? text.length : lineEnd
        const line = text.slice(from, stop)
        const colon = line.indexOf('：')
        if (colon === -1) return undefined
        const after = line.slice(colon + 1)
        const openParen = after.indexOf('（')
        const file = (openParen === -1 ? after : after.slice(0, openParen)).trim()
        if (file.length === 0) return undefined
        let line1: number | undefined
        let line2: number | undefined
        if (openParen !== -1) {
          const nums = after.slice(openParen).match(/\d+/g)
          if (nums !== null && nums.length > 0) {
            line1 = Number.parseInt(nums[0], 10)
            if (nums.length > 1) line2 = Number.parseInt(nums[1], 10)
          }
        }
        return { id: REVIEW_TEXT_KEY, start: from, end: stop, data: { file, line: line1, end: line2 } }
      },
    }
    const registry: any = (ctx as any).uiConversation?.userText
    if (typeof registry?.register !== 'function') return
    return registry.register(rule)
  }, 'just-edit-review: user-text rule')

  // Render the rule's node as an inline jump chip. Kept independent of the rule
  // so activation order never matters; the keyed slot is simply unused until a
  // matching header appears.
  ctx.effect(() => ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
    name: 'conversation.user.text.node', key: REVIEW_TEXT_KEY, locale: NS,
  }, ReviewJumpChip)), 'just-edit-review: in-message jump chip')
}
