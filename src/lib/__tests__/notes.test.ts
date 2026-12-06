import { beforeEach, describe, expect, it } from 'vitest'
import { exportMarkdown, loadExcerpts, saveExcerpts, updateNote } from '../storage'
import type { Excerpt } from '../types'

// node 环境下没有 localStorage，给一个内存版，让 read/write 真正生效
const _store = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => _store.get(k) ?? null,
  setItem: (k: string, v: string) => void _store.set(k, v),
  removeItem: (k: string) => void _store.delete(k),
  clear: () => void _store.clear(),
  key: (i: number) => [..._store.keys()][i] ?? null,
  get length() {
    return _store.size
  },
} as Storage



// jsdom 提供 localStorage
const mk = (book: string, page: number, text: string, note?: string): Excerpt => ({
  book,
  page,
  text,
  note,
  ts: Date.now(),
})

describe('updateNote：给摘录写批注', () => {
  beforeEach(() => {
    localStorage.clear()
    saveExcerpts([])
  })

  it('能写入批注', () => {
    saveExcerpts([mk('子平真诠', 139, '用神者，命之枢机也。')])
    updateNote('子平真诠', 139, '这是全书的核心定义')
    const list = loadExcerpts()
    expect(list[0].note).toBe('这是全书的核心定义')
  })

  it('按书名+页码定位，不受顺序影响', () => {
    saveExcerpts([mk('甲书', 1, 'a'), mk('乙书', 2, 'b')])
    updateNote('乙书', 2, '给第二条写的')
    const list = loadExcerpts()
    expect(list.find((x) => x.book === '乙书')!.note).toBe('给第二条写的')
    expect(list.find((x) => x.book === '甲书')!.note).toBeUndefined()
  })

  it('写空字符串等于删除批注', () => {
    saveExcerpts([mk('书', 1, '原文', '旧的批注')])
    updateNote('书', 1, '   ')
    expect(loadExcerpts()[0].note).toBeUndefined()
  })

  it('找不到对应摘录时什么也不做，不崩', () => {
    saveExcerpts([mk('书', 1, '原文')])
    updateNote('不存在的书', 999, 'x')
    expect(loadExcerpts()[0].note).toBeUndefined()
  })

  it('批注前后空格会被裁掉', () => {
    saveExcerpts([mk('书', 1, '原文')])
    updateNote('书', 1, '  前后有空格  ')
    expect(loadExcerpts()[0].note).toBe('前后有空格')
  })
})

describe('exportMarkdown：带批注导出', () => {
  it('有批注时输出批注块', () => {
    const md = exportMarkdown([mk('子平真诠', 139, '用神者，命之枢机也。', '这是核心定义')])
    expect(md).toContain('> 用神者，命之枢机也。')
    expect(md).toContain('**批注**：这是核心定义')
    expect(md).toContain('—— 《子平真诠》第 139 页')
  })

  it('没批注时不输出空批注行', () => {
    const md = exportMarkdown([mk('书', 1, '原文')])
    expect(md).not.toContain('**批注**')
  })

  it('批注排在原文之后、出处之前', () => {
    const md = exportMarkdown([mk('书', 1, '原文', '我的想法')])
    const iQuote = md.indexOf('> 原文')
    const iNote = md.indexOf('**批注**')
    const iSrc = md.indexOf('—— 《书》')
    expect(iQuote).toBeLessThan(iNote)
    expect(iNote).toBeLessThan(iSrc)
  })

  it('多条摘录各自带自己的批注', () => {
    const md = exportMarkdown([
      mk('甲', 1, '文一', '注一'),
      mk('乙', 2, '文二', '注二'),
    ])
    expect(md).toContain('**批注**：注一')
    expect(md).toContain('**批注**：注二')
  })

  it('空列表也能导出（只有标题）', () => {
    expect(exportMarkdown([])).toContain('# 摘录本')
  })
})
