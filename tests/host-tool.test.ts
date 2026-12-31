/**
 * Host-half unit tests: the plain `ToolDefinition` the bundle registers.
 * Import is dependency-free (the module itself must stay import-free for
 * link-installed profiles), so the test only fakes `ctx.tools`.
 */
import { describe, expect, it } from 'vitest'
import { apply } from '../package/index.js'

/** A ctx with only the injected `tools` service. */
function fakeCtx() {
  const registered = []
  return {
    registered,
    tools: { register: (tool) => { registered.push(tool); return () => undefined } },
  }
}

describe('review_request tool', () => {
  it('registers a valid plain definition', () => {
    const ctx = fakeCtx()
    apply(ctx, {})
    expect(ctx.registered).toHaveLength(1)
    const tool = ctx.registered[0]
    expect(tool.name).toBe('review_request')
    expect(tool.host).toBe('independent')
    // assertToolDefinition shape: output { schema, render }.
    expect(typeof tool.output.render).toBe('function')
    expect(tool.output.schema.type).toBe('object')
    expect(tool.parameters.required).toEqual(['file', 'note'])
  })

  it('assembles the panel-shaped request block', async () => {
    const ctx = fakeCtx()
    apply(ctx, {})
    const tool = ctx.registered[0]
    const result = await tool.execute({
      file: 'novel/ch01.md',
      action: '扩写',
      startLine: 5,
      endLine: 7,
      quote: '他缓缓站起身。',
      note: '这段太平，请给出扩写方向并示范开头。',
    }, {})
    expect(result.file).toBe('novel/ch01.md')
    expect(result.message).toContain('【稿件审阅 · 扩写】文件：novel/ch01.md（约第 5–7 行）')
    expect(result.message).toContain('这段太平，请给出扩写方向并示范开头。')
    expect(result.message).toContain('<<<段落开始\n他缓缓站起身。\n段落结束>>>')
    expect(result.message).toContain('稿件审阅')
    // The model-facing content mirrors the block verbatim.
    expect(tool.output.render({}, result)).toEqual([{ type: 'text', text: result.message }])
  })

  it('defaults the action and keeps the block well-formed without a quote', async () => {
    const ctx = fakeCtx()
    apply(ctx, { tag: 'REVIEW' })
    const tool = ctx.registered[0]
    const result = await tool.execute({ file: 'a.md', note: '帮我看看结尾' }, {})
    expect(result.message.startsWith('【REVIEW · 审阅】文件：a.md')).toBe(true)
    expect(result.message).not.toContain('段落开始')
  })

  it('rejects missing or mistyped arguments', async () => {
    const ctx = fakeCtx()
    apply(ctx, {})
    const tool = ctx.registered[0]
    await expect(tool.execute({ note: 'x' }, {})).rejects.toThrow(/file/)
    await expect(tool.execute({ file: 'a.md' }, {})).rejects.toThrow(/note/)
    await expect(tool.execute({ file: 'a.md', note: 'x', startLine: 1.5 }, {})).rejects.toThrow(/startLine/)
    await expect(tool.execute({ file: 'a.md', note: 'x', quote: 3 }, {})).rejects.toThrow(/quote/)
  })

  it('stays inert when disabled by config', () => {
    const ctx = fakeCtx()
    apply(ctx, { enabled: false })
    expect(ctx.registered).toHaveLength(0)
  })
})
