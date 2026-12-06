import { describe, expect, it } from 'vitest'
import { extractTerms } from '../terms'
import type { Library } from '../types'

const lib = (text: string): Library => ({
  name: 't',
  books: [{ name: '书' }],
  pages: [{ b: 0, p: 1, t: text }],
  skipped: 0,
  total: 1,
})

const one = (t: string) => extractTerms(lib(t), 50)

describe('定义句识别：六种句式', () => {
  it('① X者，Y也', () => {
    const r = one('用神者，命之枢机也。')
    expect(r[0]?.term).toBe('用神')
    expect(r[0]?.def).toBe('命之枢机')
  })

  it('② 所谓X者，Y', () => {
    const r = one('所谓格局者，八字之骨干也。')
    expect(r[0]?.term).toBe('格局')
  })

  it('③ X者，谓Y', () => {
    const r = one('调候者，谓取用神之一法。')
    expect(r[0]?.term).toBe('调候')
    expect(r[0]?.def).toBe('谓取用神之一法')
  })

  it('④ X者，乃Y也 —— 「乃」被剥掉，不进释义', () => {
    const r = one('相神者，乃辅用神而立格局者也。')
    expect(r[0]?.term).toBe('相神')
    expect(r[0]?.def).not.toContain('乃')
    expect(r[0]?.def).toContain('辅用神')
  })

  it('⑤ X者，Y之谓也 —— 倒装要还原语序', () => {
    const r = one('格局者，八字骨干之谓也。')
    expect(r[0]?.term).toBe('格局')
    // 还原成「格局即八字骨干」，不能是「八字骨干之谓」
    expect(r[0]?.def).toContain('即')
    expect(r[0]?.def).not.toContain('之谓')
  })

  it('⑥ X者，盖Y也 —— 「盖」被剥掉', () => {
    const r = one('调候者，盖取用神之一法也。')
    expect(r[0]?.term).toBe('调候')
    expect(r[0]?.def).not.toContain('盖')
  })

  it('优先级正确：带「乃」「盖」「之谓」的句子不会被宽松句式吞掉', () => {
    const r = one('相神者，乃辅用神而立格局者也。用神者，命之枢机也。')
    const xiang = r.find((x) => x.term === '相神')
    expect(xiang?.def.startsWith('乃')).toBe(false)
  })
})

describe('不该被当成定义句的', () => {
  it('「一者」「二者」这类序数不算术语', () => {
    expect(one('一者，天也。二者，地也。')).toHaveLength(0)
  })

  it('虚词组合不算术语', () => {
    expect(one('是故，天之道也。是以，人之理也。')).toHaveLength(0)
  })

  it('释义太短（少于 4 字）不取', () => {
    expect(one('用神者，甲也。')).toHaveLength(0)
  })

  it('普通陈述句不误判', () => {
    expect(one('八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。')).toHaveLength(0)
  })
})

describe('两种句式在同一页里可以共存', () => {
  it('能同时提取多个术语', () => {
    const r = one(
      '用神者，命之枢机也。相神者，乃辅用神而立格局者也。格局者，八字骨干之谓也。调候者，盖取用神之一法也。',
    )
    const names = r.map((x) => x.term)
    expect(names).toContain('用神')
    expect(names).toContain('相神')
    expect(names).toContain('格局')
    expect(names).toContain('调候')
  })
})

describe('判词与别名句式：命理书的核心写法', () => {
  const run = (text: string) =>
    extractTerms(
      { name: 'r', books: [{ name: '书' }], pages: [{ b: 0, p: 1, t: text }], skipped: 0, total: 1 },
      50,
    )

  it('X为Y也 → 术语是 Y（用神），不是实例 X（丙火）', () => {
    const r = run('巳中丙火为用神也。')
    expect(r.map((t) => t.term)).toContain('用神')
    expect(r.map((t) => t.term)).not.toContain('丙火')
  })

  it('X为Y也 的释义记的是实例', () => {
    const r = run('巳中丙火为用神也。')
    expect(r.find((t) => t.term === '用神')?.def).toContain('丙火')
  })

  it('「壬水为相」这种单字省略不算（相 太泛）', () => {
    const r = run('甲木以酉金官星为用，全靠壬水为相，官格因此成立。')
    expect(r.some((t) => t.term === '相' || t.term === '用')).toBe(false)
  })

  it('X又称Y → 双向登记', () => {
    const r = run('相神又称喜神。')
    const terms = r.map((t) => t.term)
    expect(terms).toContain('相神')
    expect(terms).toContain('喜神')
  })

  it('排比对照句不该劈成定义：「格正者贵，格变者富」', () => {
    const r = run('格正者贵，格变者富。')
    expect(r.some((t) => t.def.includes('格变者'))).toBe(false)
  })

  it('释义以「者」收尾是合法的，不能误删', () => {
    const r = run('相神者，辅用神而立格局者也。')
    expect(r.find((t) => t.term === '相神')?.def).toContain('辅用神')
  })

  it('「白话译文」小标题要被剥掉（后面没有冒号）', () => {
    const r = run('白话译文 相神又称喜神')
    expect(r.map((t) => t.term)).toContain('相神')
  })
})
