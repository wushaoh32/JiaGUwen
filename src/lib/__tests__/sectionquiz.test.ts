import { describe, expect, it } from 'vitest'
import { buildSectionQuiz, makeCloze, sectionSentences } from '../quiz'
import type { TermDef } from '../terms'
import type { Section } from '../sections'
import type { Page } from '../types'

const t = (term: string, def: string, page: number, book = '子平基础概要'): TermDef => ({
  term,
  def,
  book,
  page,
  count: 1,
})

const terms: TermDef[] = [
  t('三合', '申子辰合水局，寅午戌合火局，四正之神合而成局', 9),
  t('三会', '寅卯辰会东方木，巳午未会南方火，方局之会', 9),
  t('六合', '子丑合土，寅亥合木，两两相合而不成局', 10),
  t('相神', '辅佐用神成格之神，如君主之丞相', 11),
  t('月令', '出生月份所主之气，为八字之提纲', 12),
]

const pages: Page[] = [
  {
    b: 0,
    p: 9,
    t:
      '三合者，申子辰合水局也。四正之合，力量最专。\n' +
      '三会者，寅卯辰会东方木也，方局之气最厚。\n',
  },
  {
    b: 0,
    p: 10,
    t: '六合者，子丑合土，寅亥合木，合而不成局，力小于三合。\n',
  },
  { b: 0, p: 11, t: '相神者，辅佐用神成格之神也。\n' },
  { b: 0, p: 12, t: '月令者，出生月份所主之气也，为提纲。\n' },
  // 另一本书的同页，用来验证不串书
  { b: 1, p: 9, t: '别的书：此页也有三合、三会、六合、相神、月令等词。\n' },
]

const sec: Section = { book: 0, title: '五行干支刑冲和会', from: 9, fromLine: 0, to: 10, toLine: 99, chars: 300 }

describe('sectionSentences：按章取句', () => {
  it('只取本章、本页范围内的句子', () => {
    const sents = sectionSentences(pages, sec)
    expect(sents.length).toBe(3)
    expect(sents.every((s) => s.page >= 9 && s.page <= 10)).toBe(true)
  })

  it('章题本身不进题干', () => {
    const withTitle: Page[] = [
      { b: 0, p: 9, t: '五行干支刑冲和会\n三合者，申子辰合水局也。\n三会者，寅卯辰会东方木也。' },
    ]
    const sents = sectionSentences(withTitle, { book: 0, title: '五行干支刑冲和会', from: 9, fromLine: 0, to: 9, toLine: 9, chars: 40 })
    expect(sents.length).toBe(2)
    expect(sents.every((s) => !s.text.includes('五行干支刑冲和会'))).toBe(true)
  })

  it('把别书的同页码内容排除掉', () => {
    const sents = sectionSentences(pages, sec)
    expect(sents.some((s) => s.text.includes('别的书'))).toBe(false)
  })
})

describe('makeCloze：原文挖空', () => {
  it('挖掉词、留空、答案就是那个词、原句可回看', () => {
    const sents = sectionSentences(pages, sec)
    const q = makeCloze(terms[0], sents, terms)
    expect(q).not.toBeNull()
    expect(q!.kind).toBe('cloze')
    expect(q!.prompt).toContain('＿＿')
    expect(q!.prompt).not.toContain('三合')
    expect(q!.answer).toBe('三合')
    expect(q!.options).toHaveLength(4)
    expect(q!.options).toContain('三合')
    expect(q!.source).toContain('三合')
    expect(q!.page).toBe(9)
  })

  it('原句里出现两次的词不出题（会出现两个空）', () => {
    const twice: Page[] = [{ b: 0, p: 9, t: '三合者，三合之局最强，此为定论。\n' }]
    const sents = sectionSentences(twice, { book: 0, title: 'x', from: 9, fromLine: 0, to: 9, toLine: 99, chars: 20 })
    expect(makeCloze(terms[0], sents, terms)).toBeNull()
  })
})

describe('buildSectionQuiz：按章出题', () => {
  it('题量、选项数都对，且每题都能落到本章某页', () => {
    const qs = buildSectionQuiz(terms, pages, sec, '子平基础概要', 10)
    expect(qs.length).toBeGreaterThanOrEqual(4)
    for (const q of qs) {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options).toContain(q.answer)
      expect(q.book).toBe('子平基础概要')
      expect(q.page).toBeGreaterThanOrEqual(9)
      expect(q.page).toBeLessThanOrEqual(10)
    }
  })

  it('有一半题目考本章术语，且会混入挖空题', () => {
    const qs = buildSectionQuiz(terms, pages, sec, '子平基础概要', 10)
    const kinds = qs.map((q) => q.kind)
    expect(kinds).toContain('cloze')
    expect(kinds.filter((k) => k === 'def2term' || k === 'term2def').length).toBeGreaterThan(0)
  })

  it('本章术语不足 2 个时不出题（宁可明说，也不偷换成全书）', () => {
    const thin: Section = { book: 0, title: '薄章', from: 11, fromLine: 0, to: 11, toLine: 99, chars: 80 }
    expect(buildSectionQuiz(terms, pages, thin, '子平基础概要', 6)).toEqual([])
  })

  it('本章只有 2 个术语时仍可出题，干扰项从本书其他章借', () => {
    const duo: Section = { book: 0, title: '两词章', from: 11, fromLine: 0, to: 12, toLine: 99, chars: 120 }
    const qs = buildSectionQuiz(terms, pages, duo, '子平基础概要', 6)
    expect(qs.length).toBeGreaterThan(0)
    // 答案必须落在本章两页内，干扰项可以来自别处
    for (const q of qs) {
      expect(q.page).toBeGreaterThanOrEqual(11)
      expect(q.page).toBeLessThanOrEqual(12)
    }
  })

  it('同一章连出两次，题目不保证相同（随机），但都不会越界', () => {
    const a = buildSectionQuiz(terms, pages, sec, '子平基础概要', 5)
    const b = buildSectionQuiz(terms, pages, sec, '子平基础概要', 5)
    for (const q of [...a, ...b]) {
      expect(q.page).toBeGreaterThanOrEqual(9)
      expect(q.page).toBeLessThanOrEqual(10)
    }
  })
})
