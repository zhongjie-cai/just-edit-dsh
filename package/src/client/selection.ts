/** DOM selection → document bounds (text + approximate source lines). */

/** Bounds derived from one selection inside the rendered document. */
export interface SelectionBounds {
  /** Plain text of the selection, as the author wrote it in the source. */
  text: string
  /** Smallest source-line start over the selection's block ancestors. */
  startLine?: number
  /** Largest source-line end over the selection's block ancestors. */
  endLine?: number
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
  return { text, startLine, endLine, top, bottom, left, right }
}

function nodeOf(node: Node): Node {
  return node.nodeType === Node.TEXT_NODE ? (node.parentElement ?? node) : node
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
