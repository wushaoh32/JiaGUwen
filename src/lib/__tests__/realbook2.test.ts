import { describe, expect, it } from 'vitest'
import { extractTerms } from '../terms'
import type { Library } from '../types'

/**
 * 真书验证 · 第二段
 *
 * 来源：老板提供的《子平真诠评注》段落，含**文言原文 + 白话译文**混排。
 * 与第一段的差别：
 *   1. 有「白话译文」这个小标题 —— 又一种引导语
 *   2. 文言部分用的是「X为Y也」句式（丙火为用神、甲木为相神），**没有「者」字**
 *   3. 白话部分用「又称」「皆可称为」这类现代定义句式
 *   4. 有括号注释：用神（命局核心要素）
 */
const TEXT = `巳中丙火为用神也。但比劫重重，争财为病，甲木官星制住比劫，使群劫不能争财，兼以生丙火是以甲木为相神也。运行木火之地，富贵兼全，详见星辰篇。 白话译文 月令（出生月份所主之气）确立用神（命局核心要素）后，其他位置必须有相神来辅佐，如同君主需要丞相。官星逢财星生扶，官为用、财为相；财星旺而生官，财为用、官为相；七煞逢食神制约，煞为用、食为相。但这只是通则，灵活运用才是关键——凡使全局格局得以成立的那个字，皆可称为相神。相神又称喜神。伤害用神已属大忌，伤害相神则比伤害用神更为致命。例如：甲木以酉金官星为用，天干透出丁火伤官，若又有壬水出现，壬合去丁火，官格因此成立，全靠壬水为相；若壬水再被戊土合去，壬水之相被破，格局即告`

/** 人工标注：这段文本里真正给出了定义的术语 */
const SHOULD = ['用神', '相神', '喜神']

/** 出现了，但不是这一段给出的定义（或在别处已有定义，此处只是使用） */
const SHOULD_NOT = ['比劫', '争财', '官星', '财星', '七煞', '食神', '伤官', '格局']

const lib: Library = {
  name: '真书验证二',
  books: [{ name: '子平真诠评注' }],
  pages: [{ b: 0, p: 1, t: TEXT }],
  skipped: 0,
  total: 1,
}

describe('真书验证 · 第二段（文言 X为Y 句式 + 白话译文混排）', () => {
  const got = extractTerms(lib, 200)

  it('打印提取结果，便于人工比对', () => {
    console.log('\n=== 第二段真书提取结果 ===')
    if (!got.length) console.log('（一条都没有）')
    for (const t of got) {
      console.log(`  ${t.term.padEnd(6)} ← ${t.def}   [${t.book} p${t.page}]`)
    }
    const terms = got.map((t) => t.term)
    const missed = SHOULD.filter((x) => !terms.includes(x))
    const wrong = terms.filter((x) => SHOULD_NOT.includes(x))
    console.log('漏提：', missed.length ? missed.join(' / ') : '无')
    console.log('误提：', wrong.length ? wrong.join(' / ') : '无')
    const recall = (SHOULD.length - missed.length) / SHOULD.length
    const precision = terms.length ? (terms.length - wrong.length) / terms.length : 0
    console.log(`召回率 ${(recall * 100).toFixed(1)}%　精确率 ${(precision * 100).toFixed(1)}%`)
  })

  it('该提的都提出来了（召回）', () => {
    const terms = got.map((t) => t.term)
    expect(SHOULD.filter((x) => !terms.includes(x))).toEqual([])
  })

  it('不该把只被使用、未被定义的词当成术语', () => {
    const terms = got.map((t) => t.term)
    expect(terms.filter((x) => SHOULD_NOT.includes(x))).toEqual([])
  })

  it('「X为Y也」方向不能搞反：术语是被定义的那个（用神），不是实例（丙火）', () => {
    const terms = got.map((t) => t.term)
    expect(terms).toContain('用神')
    expect(terms).not.toContain('丙火')
    expect(terms).not.toContain('甲木')
  })

  it('别名双向登记：查「喜神」能看到它就是相神', () => {
    const x = got.find((t) => t.term === '喜神')
    expect(x?.def).toContain('相神')
  })
})
