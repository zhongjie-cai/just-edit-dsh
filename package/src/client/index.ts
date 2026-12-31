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
import { ReviewTitle } from './title.tsx'
import { ReviewRequestCard } from './review-card.tsx'

/** Implementation identity: unique across the tab system; also the seat key. */
export const REVIEW_ID = '@local/just-edit-review'

/** Kind discriminator for tabs of this type (page type: opened from the guide). */
export const REVIEW_KIND = 'just-edit-review'

/** Required client services; absent ones keep this plugin inactive. */
export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'sessions', 'remote', 'remote.workspaceFiles']

/**
 * Register copy, the tab type, and its body/title entries for the module lifetime.
 * @param ctx - client Cordis context.
 */
export function apply(ctx: any): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'just-edit-review: dictionaries')

  const t = ctx.locale.bind(NS)

  // Panel dependencies: stable per plugin activation. The slot framework adds
  // `sessionId`, `useSession`, and `t` to every session-scope tab component.
  // The boundary turns any panel crash into a readable card, not a blank pane.
  const deps = { remote: ctx.remote.workspaceFiles, sessions: ctx.sessions }
  const Panel = (props: any) => createElement(
    PanelBoundary, { t },
    createElement(ReviewPanel, { ...props, deps }),
  )

  // Cross-opener for the chat card: the right-Sidebar navigation face can open
  // this tab's page kind with navigation params, which the panel turns into
  // "open this manuscript, reveal this line". It is declared in `inject` (it
  // ships with `sidebarRightTabs`, which we already require). The read is still
  // wrapped defensively: the Cordis context throws an AccessError if a host
  // somehow lacks it, and that must not abort the whole activation — the panel
  // and review card still register and the card falls back to the editor.
  let openReviewTab: ((params: { file: string; line?: number }) => boolean) | undefined
  try {
    const sidebarRight: any = (ctx as any).sidebarRight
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
  } catch {
    // Right Sidebar absent despite the inject list; the review card falls back
    // to the generic editor open.
  }

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: REVIEW_ID,
    kind: REVIEW_KIND,
    priority: 'extension',
    title: () => t('tab.title'),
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

  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title', key: REVIEW_ID,
  }, ReviewTitle)), 'just-edit-review: title')

  // Chat-stream presentation for the Host tool: keyed by the wire tool name,
  // so a `review_request` call renders as a review card instead of the
  // generic row. Compositions without the slot (or without this client half)
  // keep the generic ToolCallView the Host declares — presentation only.
  ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
    name: 'tool.call.toolview', key: 'review_request', locale: NS,
  }, (props: any) => createElement(ReviewRequestCard, { ...props, openReview: openReviewTab }))), 'just-edit-review: review card')
}
