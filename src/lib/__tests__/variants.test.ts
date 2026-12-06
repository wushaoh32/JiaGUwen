import { describe, expect, it } from 'vitest'
import { buildTermVariants, defSimilarity } from '../terms'
import type { Library } from '../types'

const lib: Library = {
  name: 't',
  books: [{ name: '子平真诠' }, { name: '三命通会' }, { name: '滴天髓' }],
  pages: [
    { b: 0, p: 139, t: '用神者，命之枢机也。相神者，辅用神而立格局者也。格局者，八字之骨干也。' },
    { b: 1, p: 756, t: '用神者，月令为用神日主之所需也。格局者，八字之骨干也。' },
    { b: 2, p: 436, t: '用神者，取用神之法以月令为主者也。调候者，取用神之一法耳。' },
  ],
  skipped: 0,
  total: 3,
}

describe('buildTermVariants：同词异解', () => {
  const vs = buildTermVariants(lib)
  const byTerm = Object.fromEntries(vs.map((v) => [v.term, v]))

  it('跨书出现的术语被收录', () => {
    expect(byTerm['用神']).toBeTruthy()
    expect(byTerm['用神'].bookCount).toBe(3)
  })

  it('每本书各记一条定义，带出页码', () => {
    const yong = byTerm['用神']
    expect(yong.defs).toHaveLength(3)
    expect(yong.defs.map((d) => d.book)).toEqual(['子平真诠', '三命通会', '滴天髓'])
    expect(yong.defs.every((d) => d.page > 0)).toBe(true)
  })

  it('定义确实取到了各书不同的表述', () => {
    const yong = byTerm['用神']
    const defs = yong.defs.map((d) => d.def)
    expect(new Set(defs).size).toBeGreaterThan(1)
  })

  it('表述一致时判 consistent', () => {
    // 两本书都写「八字之骨干」
    expect(byTerm['格局'].consistent).toBe(true)
  })

  it('表述不同时判不一致', () => {
    expect(byTerm['用神'].consistent).toBe(false)
  })

  it('只出现在一本书里的术语不收（谈不上异解）', () => {
    expect(byTerm['相神']).toBeUndefined()
  })

  it('排序把不一致的放前面', () => {
    const firstConsistent = vs.findIndex((v) => v.consistent)
    const lastInconsistent = vs.map((v) => v.consistent).lastIndexOf(false)
    if (firstConsistent >= 0 && lastInconsistent >= 0) {
      expect(lastInconsistent).toBeLessThan(firstConsistent)
    }
  })

  it('同一本书里多条定义只留最长的一条', () => {
    const l: Library = {
      name: 't',
      books: [{ name: '甲' }, { name: '乙' }],
      pages: [
        { b: 0, p: 1, t: '用神者，短也。用神者，这是一条更长的定义内容也。' },
        { b: 1, p: 2, t: '用神者，另一书的定义也。' },
      ],
      skipped: 0,
      total: 2,
    }
    const v = buildTermVariants(l).find((x) => x.term === '用神')!
    expect(v.defs).toHaveLength(2)
    const jia = v.defs.find((d) => d.book === '甲')!
    expect(jia.def.length).toBeGreaterThan(3)
  })

  it('空库返回空数组', () => {
    expect(buildTermVariants({ ...lib, pages: [] })).toEqual([])
  })
})


describe('defSimilarity：释义相似度（别把措辞差异当观点差异）', () => {
  it('完全相同 → 1', () => {
    expect(defSimilarity('八字之骨干', '八字之骨干')).toBe(1)
  })

  it('只差虚词 → 判为相同', () => {
    // 「之」是虚词，剥掉后完全一样
    expect(defSimilarity('八字之骨干', '八字骨干')).toBe(1)
  })

  it('措辞相近但字面不同 → 高于阈值', () => {
    // 文言里更常见的是加一个虚词或换个虚词
    expect(defSimilarity('辅用神而成格', '辅用神以成格')).toBeGreaterThanOrEqual(0.5)
    expect(defSimilarity('命之枢机', '命为枢机')).toBeGreaterThanOrEqual(0.5)
  })

  it('意思确实不同 → 低于阈值', () => {
    const a = '命之枢机'
    const b = '取用神之法以月令为主而参以日主强弱'
    expect(defSimilarity(a, b)).toBeLessThan(0.5)
  })

  it('空串 → 0，不崩', () => {
    expect(defSimilarity('', '八字骨干')).toBe(0)
    expect(defSimilarity('', '')).toBe(0)
  })

  it('单字释义走单字比较，不返回 NaN', () => {
    const r = defSimilarity('命', '命')
    expect(Number.isFinite(r)).toBe(true)
    expect(r).toBe(1)
  })
})
