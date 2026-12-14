import { describe, expect, it } from 'vitest'
import { insertIndex, insertOcrBook } from '../ocrmerge'
import type { Library } from '../types'

const lib = (): Library => ({
  name: '书库',
  books: [{ name: '三命通会' }, { name: '滴天髓' }],
  pages: [
    { b: 0, p: 1, t: '三命一页' },
    { b: 1, p: 1, t: '滴天髓一页' },
  ],
  skipped: 1,
  total: 3,
  failed: [{ name: '子平真诠_扫描版.pdf', reason: '没有文字层（可能是扫描件，需先做 OCR）' }],
})

describe('insertOcrBook：把 OCR 结果并进书库', () => {
  it('按书名排到正确位置，且后面书的页码整体后移', () => {
    const next = insertOcrBook(lib(), '子平真诠_扫描版.pdf', [{ p: 1, t: '识别出的第一页' }], {
      size: 10,
      mtime: 20,
    })
    // 拼音：滴(d) < 三(s) < 子(z)，所以子平真诠排在末尾
    expect(next.books.map((b) => b.name)).toEqual(['三命通会', '滴天髓', '子平真诠_扫描版'])

    const dip = next.pages.find((p) => p.t === '滴天髓一页')!
    expect(dip.b).toBe(1) // 没有书插到它前面，下标不动

    const ocr = next.pages.find((p) => p.t === '识别出的第一页')!
    expect(ocr.b).toBe(2)
  })

  it('这本书从「未进索引」里消失，skipped 减一', () => {
    const next = insertOcrBook(lib(), '子平真诠_扫描版.pdf', [{ p: 1, t: 'x' }], {})
    expect(next.failed?.some((f) => f.name.includes('扫描版'))).toBe(false)
    expect(next.skipped).toBe(0)
  })

  it('记住指纹，下次刷新能复用这次 OCR', () => {
    const next = insertOcrBook(lib(), '新书.pdf', [{ p: 1, t: 'x' }], { size: 123, mtime: 456 })
    const nb = next.books.find((b) => b.name === '新书')!
    expect(nb.size).toBe(123)
    expect(nb.mtime).toBe(456)
  })

  it('插到最前面时，所有旧书页码都后移一位', () => {
    const next = insertOcrBook(lib(), '阿含经.pdf', [{ p: 1, t: '阿含第一页' }], {})
    expect(next.books[0].name).toBe('阿含经')
    expect(next.pages.find((p) => p.t === '三命一页')!.b).toBe(1)
    expect(next.pages.find((p) => p.t === '滴天髓一页')!.b).toBe(2)
    expect(next.pages.find((p) => p.t === '阿含第一页')!.b).toBe(0)
  })

  it('插到末尾时不改动任何旧页码', () => {
    const next = insertOcrBook(lib(), '最后的一本.pdf', [{ p: 1, t: 'y' }], {})
    expect(next.books[2].name).toBe('最后的一本')
    expect(next.pages.find((p) => p.t === '三命一页')!.b).toBe(0)
    expect(next.pages.find((p) => p.t === '滴天髓一页')!.b).toBe(1)
  })

  it('insertIndex 与 insertOcrBook 的落点一致', () => {
    const before = lib()
    const at = insertIndex(before.books, '子平真诠_扫描版.pdf')
    const next = insertOcrBook(before, '子平真诠_扫描版.pdf', [{ p: 1, t: 'z' }], {})
    expect(next.books[at].name).toBe('子平真诠_扫描版')
  })
})
