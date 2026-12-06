import { describe, expect, it } from 'vitest'
import { findCooccurring } from '../cooccur'
import type { Hit } from '../types'

const mk = (t: string, n = 1): Hit => ({ b: 0, p: 1, t, pos: 0, n, score: 0 })

describe('findCooccurring：共现词', () => {
  it('命中太少时返回空（避免偶然）', () => {
    expect(findCooccurring([mk('用神在此'), mk('用神在彼')], ['用神'])).toEqual([])
  })

  it('真正的术语会被识别出来', () => {
    const hits = [
      mk('凡看月令，月令为用神，月令所藏不一'),
      mk('先看月令，月令得用则成格'),
      mk('月令之主，月令为提纲'),
    ]
    const r = findCooccurring(hits, ['用神'])
    expect(r.some((x) => x.word === '月令')).toBe(true)
  })

  it('跨词碎片会被过滤掉（「神既」不是词）', () => {
    // 所有「神既」都只在「用」之后出现 → 上下文单一 → 应被剔除
    const same = '用神既主月令，用神既为枢机，用神既成格局'
    const hits = [mk(same), mk(same), mk(same), mk(same)]
    const r = findCooccurring(hits, ['用神'])
    expect(r.some((x) => x.word === '神既')).toBe(false)
  })

  it('查询词本身不会出现在共现里', () => {
    const hits = [mk('用神者，用神之主也，用神为一'), mk('用神既立，用神当察'), mk('用神者枢机')]
    const r = findCooccurring(hits, ['用神'])
    expect(r.some((x) => x.word === '用神')).toBe(false)
  })

  it('停用字开头的组合被剔除', () => {
    const hits = [mk('之月令也，之月令者，之月令乎'), mk('之月令也'), mk('之月令也')]
    const r = findCooccurring(hits, ['某某'])
    expect(r.some((x) => x.word.startsWith('之'))).toBe(false)
  })

  it('结果按次数降序', () => {
    const hits = [
      mk('月令月令月令格局格局'),
      mk('月令月令格局'),
      mk('月令格局'),
    ]
    const r = findCooccurring(hits, ['用神'])
    for (let i = 1; i < r.length; i++) {
      expect(r[i - 1].count).toBeGreaterThanOrEqual(r[i].count)
    }
  })

  it('最多返回 limit 条', () => {
    const hits = Array.from({ length: 6 }, () =>
      mk('月令格局相神调候日主财官印食煞伤劫刃正官七杀食神伤官'),
    )
    expect(findCooccurring(hits, ['用神'], 3).length).toBeLessThanOrEqual(3)
  })

  it('空输入不崩', () => {
    expect(findCooccurring([], ['用神'])).toEqual([])
    expect(findCooccurring([mk('abc')], [])).toEqual([])
  })
})
