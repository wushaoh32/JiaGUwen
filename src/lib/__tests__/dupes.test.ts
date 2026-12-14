import { describe, expect, it } from 'vitest'
import { findReadableTwin, normTitle, splitUnindexed } from '../dupes'
import type { Book } from '../types'

const books: Book[] = [
  { name: '子平基础概要_梁湘润_OCR可搜索版' },
  { name: '三命通会 明·万民英' },
]

describe('normTitle：去掉版本词', () => {
  it('OCR、简体、页数这些都不参与比较', () => {
    expect(normTitle('子平基础概要_梁湘润_简体汉字版_196页.pdf')).toBe('子平基础概要梁湘润')
    expect(normTitle('子平基础概要_梁湘润_OCR可搜索版')).toBe('子平基础概要梁湘润')
  })

  it('作者与间隔符也去掉', () => {
    expect(normTitle('三命通会 明·万民英')).toBe('三命通会明万民英')
  })
})

describe('findReadableTwin：这本是不是已有可读版本', () => {
  it('图片版能找到同书的 OCR 版', () => {
    const twin = findReadableTwin('子平基础概要_梁湘润_简体汉字版_196页_高清.pdf', books)
    expect(twin?.name).toBe('子平基础概要_梁湘润_OCR可搜索版')
  })

  it('不相关的书不会被误认', () => {
    expect(findReadableTwin('滴天髓_白话详解.pdf', books)).toBeNull()
  })

  it('名字太短（信息不足）不猜', () => {
    expect(findReadableTwin('书.pdf', books)).toBeNull()
  })
})

describe('splitUnindexed：分清「已有可读版」和「真的读不出」', () => {
  const failed = [
    { name: '子平基础概要_梁湘润_简体汉字版_196页.pdf', reason: '没有文字层（可能是扫描件，需先做 OCR）' },
    { name: '子平基础概要_梁湘润_简体汉字版_196页_高清.pdf', reason: '没有文字层（可能是扫描件，需先做 OCR）' },
    { name: '某孤本_扫描版.pdf', reason: '没有文字层（可能是扫描件，需先做 OCR）' },
    { name: '坏文件.pdf', reason: '不是有效的 PDF' },
  ]

  it('有可读同版本的归到 covered，不再打扰用户', () => {
    const { covered, orphan } = splitUnindexed(failed, books)
    expect(covered.map((c) => c.name)).toHaveLength(2)
    expect(covered[0].twin.name).toBe('子平基础概要_梁润_OCR可搜索版'.replace('梁润', '梁湘润'))
  })

  it('没有替代版本的仍然是 orphan，需要如实告知', () => {
    const { orphan } = splitUnindexed(failed, books)
    expect(orphan.map((o) => o.name)).toEqual(['某孤本_扫描版.pdf', '坏文件.pdf'])
  })

  it('损坏文件不会被「同书」逻辑吞掉', () => {
    const { covered } = splitUnindexed([{ name: '坏文件.pdf', reason: '不是有效的 PDF' }], books)
    expect(covered).toHaveLength(0)
  })
})
