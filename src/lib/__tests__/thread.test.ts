import { describe, expect, it } from 'vitest'
import { buildThread, classifySentence, kindSummary, sentenceAt } from '../thread'
import type { Hit } from '../types'

const mk = (b: number, p: number, t: string, pos: number, n = 1): Hit => ({
  b,
  p,
  t,
  pos,
  n,
  score: 0,
})

describe('classifySentence：句型识别', () => {
  it('X者，Y也 → 定义', () => {
    expect(classifySentence('相神者，辅用神而成格者也')).toBe('定义')
  })

  it('「所谓X者，…」也算定义', () => {
    expect(classifySentence('所谓用神者，命之枢机也')).toBe('定义')
  })

  it('如/譬如 开头 → 举例', () => {
    expect(classifySentence('如甲生酉月，透辛则正官')).toBe('举例')
    expect(classifySentence('譬如春木用火')).toBe('举例')
  })

  it('故/是以/由此 开头 → 推论', () => {
    expect(classifySentence('故看命先定用神')).toBe('推论')
    expect(classifySentence('是以用神为要')).toBe('推论')
  })

  it('然/但/惟 开头 → 转折', () => {
    expect(classifySentence('然月令所藏不一')).toBe('转折')
    expect(classifySentence('但取用之法有别')).toBe('转折')
  })

  it('含「何谓」→ 设问', () => {
    expect(classifySentence('何谓用神')).toBe('设问')
  })

  it('无标记 → 论述', () => {
    expect(classifySentence('用神既定，须看相神得力与否')).toBe('论述')
  })
})

describe('sentenceAt：截出命中所在的那一句', () => {
  const t = '第一句在此。第二句包含用神二字。第三句在后。'

  it('返回包含命中位置的那句', () => {
    const pos = t.indexOf('用神')
    expect(sentenceAt(t, pos)).toBe('第二句包含用神二字。')
  })

  it('第一句也能截到', () => {
    expect(sentenceAt(t, 1)).toBe('第一句在此。')
  })

  it('太长会被截断并加省略号', () => {
    const long = '甲'.repeat(200) + '用神' + '乙'.repeat(50) + '。'
    const s = sentenceAt(long, long.indexOf('用神'), 40)
    expect(s.length).toBeLessThanOrEqual(41)
    expect(s.endsWith('…')).toBe(true)
  })

  it('没有句号时退化为整段，不崩', () => {
    expect(sentenceAt('没有标点的一段用神文字', 6)).toContain('用神')
  })
})

describe('buildThread：论述脉络', () => {
  const hits = [
    mk(0, 188, '用神既定，须看相神。', 0, 3),
    mk(0, 139, '用神者，命之枢机也。', 0, 4),
    mk(1, 756, '故用神为要。', 0, 2),
    mk(0, 160, '如甲生酉月，用神透辛。', 0, 1),
  ]
  const nodes = buildThread(hits, ['子平真诠', '三命通会'])

  it('按书、按页码排序（不是按命中数）', () => {
    expect(nodes.map((n) => n.page)).toEqual([139, 160, 188, 756])
  })

  it('带上书名', () => {
    expect(nodes[0].book).toBe('子平真诠')
    expect(nodes[3].book).toBe('三命通会')
  })

  it('标注句型', () => {
    expect(nodes[0].kind).toBe('定义') // 用神者，命之枢机也
    expect(nodes[1].kind).toBe('举例') // 如甲生酉月
    expect(nodes[3].kind).toBe('推论') // 故用神为要
  })

  it('同一页只留一条（按脉络看顺序，不看密度）', () => {
    const dup = [mk(0, 139, '用神者，命之枢机也。', 0, 2), mk(0, 139, '用神者，命之枢机也。', 0, 5)]
    const r = buildThread(dup, ['书'])
    expect(r).toHaveLength(1)
    expect(r[0].n).toBe(7) // 命中数累加
  })

  it('空命中返回空', () => {
    expect(buildThread([], [])).toEqual([])
  })
})

describe('kindSummary：句型分布', () => {
  it('统计各类次数并按多少排序', () => {
    const nodes = buildThread(
      [
        mk(0, 1, '用神者，命之枢机也。', 0),
        mk(0, 2, '用神者，八字之骨干也。', 0),
        mk(0, 3, '故用神为要。', 0),
      ],
      ['书'],
    )
    const s = kindSummary(nodes)
    expect(s[0]).toEqual({ kind: '定义', n: 2 })
  })

  it('空数组返回空', () => {
    expect(kindSummary([])).toEqual([])
  })
})
