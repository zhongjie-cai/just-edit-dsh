/** DOM selection → document bounds (text + approximate source lines). */

/** Bounds derived from one selection inside the rendered document. */
export interface SelectionBounds {
  /** Plain text of the selection, as the author wrote it in the source. */
  text: string
  /** Smallest source-line start over the selection's block ancestors. */
  startLine?: number
  /** Largest source-line end over the selection's block ancestors. */
  endLine?: number
  /**
   * Set only when the whole selection lies inside one marked block: the
   * block's rendered text, and the selection's offsets inside it, measured in
   * rendered characters. Without these, a few characters picked out of the
   * middle of a paragraph would quote as the entire paragraph.
   */
  blockText?: string
  startInBlock?: number
  endInBlock?: number
  /** The selection spans the whole block, so quoting its source lines is right. */
  coversBlock?: boolean
  /** Viewport rect of the selection (for placing the action bar). */
  top: number
  bottom: number
  left: number
  right: number
}

/**
 * Compute selection bounds inside a container whose blocks carry data-je-s/e.
 * @param container - the document body element.
 * @returns bounds when a non-empty selection lies inside the container.
 */
export function selectionBounds(container: HTMLElement): SelectionBounds | undefined {
  const sel = window.getSelection()
  if (sel === null || sel.isCollapsed || sel.rangeCount === 0) return undefined
  const text = sel.toString()
  if (text.trim().length === 0) return undefined
  const range = sel.getRangeAt(0)
  if (!container.contains(range.commonAncestorContainer)) return undefined

  const startEl = blockAncestor(nodeOf(range.startContainer), container)
  const endEl = blockAncestor(nodeOf(range.endContainer), container)
  const rects = Array.from(range.getClientRects()).filter(r => r.width > 0 || r.height > 0)
  if (rects.length === 0) {
    const r = range.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) return undefined
    rects.push(r)
  }
  const top = Math.min(...rects.map(r => r.top))
  const bottom = Math.max(...rects.map(r => r.bottom))
  const left = Math.min(...rects.map(r => r.left))
  const right = Math.max(...rects.map(r => r.right))

  const attrNum = (el: HTMLElement | undefined, attr: string): number | undefined => {
    const raw = el?.getAttribute(attr)
    if (raw === undefined) return undefined
    const n = Number(raw)
    return Number.isFinite(n) ? n : undefined
  }
  const startLine = attrNum(startEl, 'data-je-s') ?? attrNum(startEl, 'data-je-e')
  const endLine = attrNum(endEl, 'data-je-e') ?? attrNum(endEl, 'data-je-s')

  // Rendered-character offsets of the selection inside its block. Measured with
  // two throwaway ranges over the block's contents; a selection that crosses
  // blocks has no single answer, so it simply gets no block fields.
  let blockText: string | undefined
  let startInBlock: number | undefined
  let endInBlock: number | undefined
  if (startEl !== undefined && startEl === endEl) {
    try {
      const before = document.createRange()
      before.selectNodeContents(startEl)
      before.setEnd(range.startContainer, range.startOffset)
      const after = document.createRange()
      after.selectNodeContents(startEl)
      after.setStart(range.endContainer, range.endOffset)
      const full = startEl.textContent ?? ''
      const pre = before.toString().length
      const post = after.toString().length
      blockText = full
      startInBlock = pre
      endInBlock = full.length - post
    } catch {
      blockText = undefined
      startInBlock = undefined
      endInBlock = undefined
    }
  }

  return {
    text, startLine, endLine, blockText, startInBlock, endInBlock,
    coversBlock: blockText !== undefined && blockText.trim() === text.trim(),
    top, bottom, left, right,
  }
}

function nodeOf(node: Node): Node {
  return node.nodeType === Node.TEXT_NODE ? (node.parentElement ?? node) : node
}

/** A rect in the panel's own coordinate space (panel top-left = 0,0). */
export interface PanelRect {
  left: number
  right: number
  top: number
  bottom: number
}

/**
 * Where to put the selection action bar.
 *
 * It goes **below** the selected text by default: browsers and phones anchor
 * their own selection UI (the iOS bubble, the Android action row, Chrome's
 * popup) at or above the selection, and a bar sitting there fights the user
 * for the same pixels. The bar flips above only when it would not fit below
 * inside the panel; if it fits neither, it stays as low as the panel allows.
 * @param sel - the selection rect in panel-local coordinates.
 * @param view - the panel's client size.
 * @param bar - the bar's measured size.
 * @returns the bar's left/top in panel-local coordinates.
 */
export function selbarPlacement(
  sel: PanelRect,
  view: { width: number; height: number },
  bar: { width: number; height: number },
): { x: number; y: number } {
  const gap = 8
  const edge = 4
  const centerX = (sel.left + sel.right) / 2 - bar.width / 2
  const x = Math.min(Math.max(edge, centerX), Math.max(edge, view.width - bar.width - edge * 2))
  const below = sel.bottom + gap
  const above = sel.top - bar.height - gap
  if (below + bar.height <= view.height - edge) return { x, y: below }
  if (above >= edge) return { x, y: above }
  return { x, y: Math.max(edge, Math.min(below, view.height - bar.height - edge)) }
}

/** Nearest ancestor (inclusive) that carries a block line marker. */
function blockAncestor(node: Node, container: HTMLElement): HTMLElement | undefined {
  let el = node instanceof Element ? node : node.parentElement
  while (el !== null && el !== undefined && container.contains(el)) {
    if (el.hasAttribute('data-je-s')) return el
    el = el.parentElement ?? undefined
  }
  return undefined
}
