/**
 * Module-scoped bridge to the review-panel opener.
 *
 * `apply` wires a right-Sidebar opener once per activation and hands it here,
 * so slot-registered components (the chat review card and the in-message jump
 * chip) can reach it without threading a callback through the slot framework,
 * which only hands them their node/props. The first opener that succeeds wins;
 * when none is available the caller falls back to a plain editor open.
 */

/** Where a jump points: a workspace file, an optional line range, and the
 * execution host when the file lives on a remote one. */
export interface JumpTarget {
  file: string
  line?: number
  end?: number
  hostId?: string
}

let panelOpener: ((target: JumpTarget) => boolean) | undefined

/** Install (or clear, with undefined) the panel opener for this activation. */
export function setReviewOpener(opener: ((target: JumpTarget) => boolean) | undefined): void {
  panelOpener = opener
}

/**
 * Ask the review panel to open/reveal a passage.
 * @returns true when an opener was present and accepted the navigation.
 */
export function jumpToReview(target: JumpTarget): boolean {
  if (panelOpener === undefined) return false
  try {
    return panelOpener(target) === true
  } catch {
    return false
  }
}
