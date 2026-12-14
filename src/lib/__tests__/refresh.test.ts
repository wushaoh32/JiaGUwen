import { describe, expect, it } from 'vitest'
import { planRefresh, sortPdfs } from '../refresh'
import type { Book } from '../types'

/** 造一个 File 替身：只用到 name / size / lastModified */
function fake(name: string, size = 100, mtime = 1000): File {
  return { name, size, lastModified: mtime } as unknown as File
}

const b = (name: string, size = 100, mtime = 1000): Book => ({ name, size, mtime })

describe('planRefresh：刷新时谁要重解析', () => {
  it('名字、体积、时间都一样 → 复用', () => {
    const plan = planRefresh([b('甲书')], [fake('甲书.pdf')])
    expect(plan.reused).toBe(1)
    expect(plan.toParse).toBe(0)
    expect(plan.items[0].reuseFrom).toBe(0)
  })

  it('同名但体积变了（重新导出过）→ 重解析', () => {
    const plan = planRefresh([b('甲书', 100)], [fake('甲书.pdf', 200)])
    expect(plan.reused).toBe(0)
    expect(plan.toParse).toBe(1)
    expect(plan.items[0].reuseFrom).toBe(-1)
  })

  it('同名同体积但修改时间变了 → 也重解析', () => {
    const plan = planRefresh([b('甲书', 100, 1000)], [fake('甲书.pdf', 100, 2000)])
    expect(plan.toParse).toBe(1)
  })

  it('新加的书 → 只解析新的，老书复用', () => {
    const plan = planRefresh([b('甲书'), b('乙书')], [fake('甲书.pdf'), fake('乙书.pdf'), fake('丙书.pdf')])
    expect(plan.reused).toBe(2)
    expect(plan.toParse).toBe(1)
    expect(plan.removed).toBe(0)
  })

  it('删掉的书 → 计入 removed，不影响其余复用', () => {
    const plan = planRefresh([b('甲书'), b('乙书')], [fake('甲书.pdf')])
    expect(plan.reused).toBe(1)
    expect(plan.removed).toBe(1)
  })

  it('旧缓存没有指纹（升级前的库）→ 一律重解析，不复用错内容', () => {
    const plan = planRefresh([{ name: '甲书' }], [fake('甲书.pdf')])
    expect(plan.reused).toBe(0)
    expect(plan.toParse).toBe(1)
  })

  it('非 PDF 文件被忽略', () => {
    const plan = planRefresh([], [fake('说明.txt'), fake('甲书.pdf')])
    expect(plan.items).toHaveLength(1)
  })

  it('排序与解析时一致（按书名），保证下标对得上', () => {
    const sorted = sortPdfs([fake('丙.pdf'), fake('甲.pdf'), fake('乙.pdf')])
    expect(sorted.map((f) => f.name)).toEqual(['丙.pdf', '乙.pdf', '甲.pdf'].sort((x, y) => x.localeCompare(y, 'zh')))
  })
})

/* ── 合并：复用书的页码必须换到新下标 ── */

import { mergeRefresh } from '../refresh'
import type { Library } from '../types'

const lib = (): Library => ({
  name: '书库',
  books: [
    { name: '甲书', size: 100, mtime: 1000 },
    { name: '乙书', size: 100, mtime: 1000 },
  ],
  pages: [
    { b: 0, p: 1, t: '甲第一页' },
    { b: 0, p: 2, t: '甲第二页' },
    { b: 1, p: 1, t: '乙第一页' },
  ],
  skipped: 0,
  total: 2,
})

describe('mergeRefresh：拼接复用与新解析', () => {
  it('中间插入一本新书，旧的乙书页码要跟着改下标', () => {
    const cur = lib()
    const files = [fake('甲书.pdf'), fake('丙书.pdf', 300, 9000), fake('乙书.pdf')]
    const plan = planRefresh(cur.books, files)
    // 甲、乙可复用，丙要解析
    expect(plan.reused).toBe(2)
    expect(plan.toParse).toBe(1)

    const { lib: next, fileMap } = mergeRefresh(cur, plan, {
      results: [[{ p: 1, t: '丙第一页' }]],
      failures: [],
    })

    // 排序按拼音：丙(bǐng) < 甲(jiǎ) < 乙(yǐ)
    expect(next.books.map((b) => b.name)).toEqual(['丙书', '甲书', '乙书'])
    expect(next.pages).toEqual([
      { b: 0, p: 1, t: '丙第一页' },
      { b: 1, p: 1, t: '甲第一页' },
      { b: 1, p: 2, t: '甲第二页' },
      { b: 2, p: 1, t: '乙第一页' }, // 乙从旧下标 1 挪到新下标 2
    ])
    expect(fileMap.get(2)?.name).toBe('乙书.pdf')
    expect(next.name).toBe('书库')
  })

  it('删掉一本，剩下的页码仍然对得上', () => {
    const cur = lib()
    const files = [fake('乙书.pdf')]
    const plan = planRefresh(cur.books, files)
    expect(plan.removed).toBe(1)

    const { lib: next } = mergeRefresh(cur, plan, { results: [], failures: [] })
    expect(next.books.map((b) => b.name)).toEqual(['乙书'])
    expect(next.pages).toEqual([{ b: 0, p: 1, t: '乙第一页' }])
  })

  it('新解析的书没有文字层 → 计入 skipped 并写进失败清单', () => {
    const cur = lib()
    const files = [fake('甲书.pdf'), fake('乙书.pdf'), fake('扫描件.pdf', 500, 7000)]
    const plan = planRefresh(cur.books, files)
    const { lib: next } = mergeRefresh(cur, plan, { results: [[]], failures: [] })

    expect(next.skipped).toBe(1)
    expect(next.failed?.some((f) => f.name === '扫描件.pdf')).toBe(true)
    expect(next.books.map((b) => b.name)).toEqual(['甲书', '乙书'])
  })
})
