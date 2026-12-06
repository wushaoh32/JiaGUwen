import { describe, expect, it } from 'vitest'
import { extractKeyPoints } from '../keypoints'
import type { Hit, Library } from '../types'

const lib: Library = {
  name: 't',
  books: [{ name: '子平真诠' }, { name: '三命通会' }],
  pages: [],
  skipped: 0,
  total: 2,
}

const mk = (b: number, p: number, t: string, n = 1): Hit => ({
  b, p, t, pos: t.indexOf('用神') >= 0 ? t.indexOf('用神') : 0, n, score: 0,
})

const hits: Hit[] = [
  mk(0, 139, '八字用神，专求月令。用神者，命之枢机也。财官印食，此用神之善而顺用之者也。'),
  mk(0, 140, '相神者，辅用神而成格者也。用神既定，须看相神得力与否。'),
  mk(1, 756, '论用神：凡看命，先看月令，月令为用神。用神有力则贵，无力则贱。'),
]

describe('extractKeyPoints：要点提取', () => {
  const pts = extractKeyPoints(lib, hits, ['用神'], 5)

  it('能提取出要点', () => {
    expect(pts.length).toBeGreaterThan(0)
  })

  it('每条要点都含关键词', () => {
    expect(pts.every((p) => p.text.includes('用神'))).toBe(true)
  })

  it('定义句排得靠前', () => {
    // 「用神者，命之枢机也」应进前三
    const top3 = pts.slice(0, 3).map((p) => p.text)
    expect(top3.some((t) => t.includes('者，'))).toBe(true)
  })

  it('每条都带出处（书名 + 页码）', () => {
    expect(pts.every((p) => p.book && p.page > 0)).toBe(true)
  })

  it('每条都给得出理由', () => {
    expect(pts.every((p) => p.reasons.length > 0)).toBe(true)
  })

  it('同一本书最多两条（保证各家都有机会）', () => {
    const cnt = new Map<string, number>()
    for (const p of pts) cnt.set(p.book, (cnt.get(p.book) ?? 0) + 1)
    for (const [, v] of cnt) expect(v).toBeLessThanOrEqual(2)
  })

  it('不重复（互相包含的只留一条）', () => {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        expect(pts[i].text.includes(pts[j].text) || pts[j].text.includes(pts[i].text)).toBe(false)
      }
    }
  })

  it('不超过 limit', () => {
    expect(pts.length).toBeLessThanOrEqual(5)
  })

  it('空命中返回空', () => {
    expect(extractKeyPoints(lib, [], ['用神'])).toEqual([])
  })

  it('空关键词返回空', () => {
    expect(extractKeyPoints(lib, hits, [])).toEqual([])
  })

  it('不含关键词的句子不会被选中', () => {
    const h = [mk(0, 1, '此处通篇论调候，与本题无关。春木用火，夏火用水。')]
    expect(extractKeyPoints(lib, h, ['用神'])).toEqual([])
  })
})
