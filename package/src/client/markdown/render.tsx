/** React renderer for the Markdown subset: blocks carry data-je-s/e source line ranges. */
import React from 'react'
import type { ReactNode } from 'react'
import type { Align, InlineNode, MdBlock, MdList } from './parse.ts'
import { parseMarkdown } from './parse.ts'
import { parseInline } from './inline.ts'
import { classifyUrl } from './inline.ts'

/** Render options: image resolver returns a display URL for a relative source. */
export interface MdRenderOptions {
  /** Resolve a relative image src against the document path; undefined hides the image. */
  resolveImage?: (url: string) => string | undefined
  /** Block start lines touched by the latest refresh; rendered with a flash class. */
  changedStarts?: Set<number>
  /**
   * Resolve a non-external link (a workspace file) into something the reader
   * can actually follow: a tooltip naming the target and the navigation to
   * run. Undefined leaves the link as marked text with no affordance.
   */
  resolveLink?: (url: string) => { title: string; open: () => void } | undefined
}

/**
 * Render parsed blocks.
 * @param blocks - parser output.
 * @param opts - display options.
 * @returns the document body element.
 */
export function renderBlocks(blocks: MdBlock[], opts: MdRenderOptions = {}): ReactNode {
  return renderWithSlugs(blocks, opts, new Map())
}

/**
 * A heading's anchor slug: letters, numbers, `-`/`_` and any script (CJK
 * included) survive; everything else — markup, commas, dots — collapses to a
 * single `-`. An all-punctuation heading falls back to `section`, and repeats
 * get `-1`, `-2` suffixes.
 */
export function headingSlug(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .trim()
    .replace(/\s+/g, '-')
  return slug === '' ? 'section' : slug
}

function uniqueSlug(seen: Map<string, number>, text: string): string {
  const base = headingSlug(text)
  const count = seen.get(base)
  if (count === undefined) {
    seen.set(base, 0)
    return base
  }
  seen.set(base, count + 1)
  return `${base}-${count + 1}`
}

/** One anchorable heading: its (de-duplicated) slug, its text, and its ordinal. */
export interface HeadingAnchor {
  slug: string
  text: string
  /** 1-based position among the headings the renderer emits, in document order. */
  index: number
}

/**
 * The anchor table for a document, walking blocks in exactly the order the
 * renderer emits headings (headings, then blockquote children, then list item
 * content) and applying the same repeat-suffix counter. The panel resolves
 * `#anchor` links against this and reveals the heading by ordinal, so a link
 * to a repeated heading (`#第二节-1`) lands on the right one.
 */
export function headingAnchors(blocks: readonly MdBlock[]): HeadingAnchor[] {
  const seen = new Map<string, number>()
  const out: HeadingAnchor[] = []
  const walk = (list: readonly MdBlock[]): void => {
    for (const block of list) {
      if (block.kind === 'heading') {
        out.push({ slug: uniqueSlug(seen, block.text), text: block.text, index: out.length + 1 })
      } else if (block.kind === 'quote') {
        walk(block.children)
      } else if (block.kind === 'list') {
        for (const item of block.items) walk(item.content)
      }
    }
  }
  walk(blocks)
  return out
}

function renderWithSlugs(blocks: MdBlock[], opts: MdRenderOptions, seen: Map<string, number>): ReactNode {
  return blocks.map((block, index) => renderBlock(block, index, opts, seen))
}

function blockProps(block: { start: number; end: number }, opts: MdRenderOptions): Record<string, string | number> {
  return {
    'data-je-s': block.start,
    'data-je-e': block.end,
    ...(opts.changedStarts?.has(block.start) === true ? { 'data-je-changed': 1 } : {}),
  }
}

function renderBlock(block: MdBlock, key: number, opts: MdRenderOptions, seen: Map<string, number>): ReactNode {
  switch (block.kind) {
    case 'heading': {
      // `id` answers an in-document anchor; the attribute form survives a
      // duplicate or unusual heading and is what the reveal code selects on.
      const slug = uniqueSlug(seen, block.text)
      return React.createElement(`h${Math.min(6, block.level)}`, {
        key,
        className: `je-h je-h${block.level}`,
        id: slug,
        'data-je-slug': slug,
        ...blockProps(block, opts),
      }, ...renderInline(parseInline(block.text), opts))
    }
    case 'paragraph':
      return React.createElement('p', { key, className: 'je-p', ...blockProps(block, opts) }, ...block.lines.flatMap((line, i) => [
        ...(i > 0 ? [React.createElement('br', { key: `br${i}` })] : []),
        ...renderInline(parseInline(line), opts),
      ]))
    case 'code':
      return React.createElement('pre', { key, className: 'je-pre', ...blockProps(block, opts) },
        React.createElement('code', null, block.lines.join('\n')))
    case 'hr':
      return React.createElement('hr', { key, className: 'je-hr', ...blockProps(block, opts) })
    case 'quote':
      return React.createElement('blockquote', { key, className: 'je-bq', ...blockProps(block, opts) }, renderWithSlugs(block.children, opts, seen))
    case 'list':
      return renderList(block, key, opts, seen)
    case 'table':
      return renderTable(block, key, opts)
  }
}

function renderList(list: MdList, key: number, opts: MdRenderOptions, seen: Map<string, number>): ReactNode {
  const tag = list.ordered ? 'ol' : 'ul'
  return React.createElement(tag, { key, className: 'je-list', ...blockProps(list, opts) },
    list.items.map((item, i) => {
      const single = item.content.length === 1 && item.content[0].kind === 'paragraph'
        ? (item.content[0] as { lines: string[] }).lines
        : undefined
      const body = single !== undefined
        ? single.flatMap((line, j) => [...(j > 0 ? [React.createElement('br', { key: `br${j}` })] : []), ...renderInline(parseInline(line), opts)])
        : renderWithSlugs(item.content, opts, seen)
      return React.createElement('li', { key: i, className: 'je-li', ...blockProps(item, opts) },
        item.checkbox !== undefined
          ? React.createElement('span', { key: 'c', className: `je-check je-check-${item.checkbox}`, 'aria-hidden': true }, item.checkbox === 'on' ? '☑' : '☐')
          : null,
        body)
    }))
}

function renderTable(table: Extract<MdBlock, { kind: 'table' }>, key: number, opts: MdRenderOptions): ReactNode {
  const alignStyle = (index: number): React.CSSProperties => {
    const a: Align = table.aligns[index] ?? 'none'
    return a === 'none' ? {} : { textAlign: a }
  }
  return React.createElement('table', { key, className: 'je-table', ...blockProps(table, opts) },
    React.createElement('thead', null, React.createElement('tr', null,
      table.header.map((cell, i) => React.createElement('th', { key: i, style: alignStyle(i) }, ...renderInline(parseInline(cell), opts))))),
    React.createElement('tbody', null, table.rows.map((row, r) => React.createElement('tr', { key: r },
      row.map((cell, c) => React.createElement('td', { key: c, style: alignStyle(c) }, ...renderInline(parseInline(cell), opts)))))))
}

function renderInline(nodes: InlineNode[], opts: MdRenderOptions): ReactNode[] {
  const out: ReactNode[] = []
  nodes.forEach((node, i) => {
    switch (node.kind) {
      case 'text':
        out.push(node.text)
        break
      case 'code':
        out.push(React.createElement('code', { key: i, className: 'je-code' }, node.text))
        break
      case 'strong':
        out.push(React.createElement('strong', { key: i }, ...renderInline(node.children, opts)))
        break
      case 'em':
        out.push(React.createElement('em', { key: i }, ...renderInline(node.children, opts)))
        break
      case 'del':
        out.push(React.createElement('del', { key: i }, ...renderInline(node.children, opts)))
        break
      case 'link': {
        const cls = classifyUrl(node.url)
        if (cls === 'external') {
          out.push(React.createElement('a', { key: i, className: 'je-a', href: node.url, target: '_blank', rel: 'noopener noreferrer' }, ...renderInline(node.children, opts)))
        } else if (opts.resolveLink !== undefined) {
          const target = opts.resolveLink(node.url)
          if (target !== undefined) {
            // An in-app navigation, not a document URL: no `href` (the SPA must
            // not be taken over), so the target is exposed as a tooltip and a
            // data attribute while the click routes through the panel.
            out.push(React.createElement('a', {
              key: i,
              className: 'je-a je-a-file',
              title: target.title,
              'data-je-href': target.title,
              onClick: (event: React.MouseEvent) => { event.preventDefault(); target.open() },
            }, ...renderInline(node.children, opts)))
            break
          }
          out.push(React.createElement('span', { key: i, className: 'je-ref', title: node.url }, ...renderInline(node.children, opts)))
        } else {
          // No resolver (an isolated render): keep the text marked, nothing to follow.
          out.push(React.createElement('span', { key: i, className: 'je-ref', title: node.url }, ...renderInline(node.children, opts)))
        }
        break
      }
      case 'image': {
        const url = node.url.startsWith('http') || node.url.startsWith('data:') ? undefined : opts.resolveImage?.(node.url)
        if (url !== undefined) out.push(React.createElement('img', { key: i, className: 'je-img', src: url, alt: node.alt }))
        else out.push(React.createElement('span', { key: i, className: 'je-img-missing' }, `⛬ ${node.alt || node.url}`))
        break
      }
    }
  })
  return out
}

/**
 * Parse a document body into blocks, honoring a frontmatter offset: the frontmatter
 * lines are kept as blank placeholders so every block's line range stays exact.
 * @param text - complete text (LF joined).
 * @returns frontmatter source (if any) and parsed body blocks with true line numbers.
 */
export function parseDocument(text: string): { frontmatter?: string; blocks: MdBlock[] } {
  const lines = text.split('\n')
  const fm = findFrontmatter(lines)
  if (fm === undefined) return { blocks: parseMarkdown(lines) }
  const masked = lines.map((line, i) => (i >= fm.start && i <= fm.end ? '' : line))
  return { frontmatter: lines.slice(fm.start + 1, fm.end).join('\n'), blocks: parseMarkdown(masked) }
}

function findFrontmatter(lines: string[]): { start: number; end: number } | undefined {
  if (lines.length < 2 || lines[0].trim() !== '---') return undefined
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---' || lines[i].trim() === '...') return { start: 0, end: i }
  }
  return undefined
}
