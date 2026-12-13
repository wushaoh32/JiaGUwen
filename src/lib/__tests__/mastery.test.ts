import { beforeEach, describe, expect, it } from 'vitest'
import { bestFor, lastFor, loadAttempts, saveAttempt, sectionKey, verdict } from '../mastery'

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

describe('verdict：分数翻成人话', () => {
  it('90% 以上才算背下来', () => {
    expect(verdict(0.9).label).toContain('背下来')
    expect(verdict(1).tone).toBe('good')
  })

  it('75–90 是基本掌握，50–75 只是半熟', () => {
    expect(verdict(0.8).label).toContain('基本掌握')
    expect(verdict(0.6).label).toBe('半熟')
  })

  it('低于 50 直接说还没到做题的程度（四选一乱猜期望 25%）', () => {
    expect(verdict(0.4).label).toContain('还没到')
    expect(verdict(0.2).tone).toBe('bad')
  })
})

describe('成绩记录', () => {
  beforeEach(() => _store.clear())

  it('章节标识由「书+标题+起页」组成，同名不同页不会混', () => {
    expect(sectionKey('子平基础概要', '五行干支刑冲和会', 5)).not.toBe(
      sectionKey('子平基础概要', '五行干支刑冲和会', 40),
    )
  })

  it('能取到最近一次和最好的一次', () => {
    const k = sectionKey('子平基础概要', '五行干支刑冲和会', 5)
    saveAttempt({ key: k, book: '子平基础概要', title: '五行干支刑冲和会', at: 1, right: 4, total: 10 })
    saveAttempt({ key: k, book: '子平基础概要', title: '五行干支刑冲和会', at: 2, right: 8, total: 10 })
    saveAttempt({ key: k, book: '子平基础概要', title: '五行干支刑冲和会', at: 3, right: 6, total: 10 })

    expect(loadAttempts()).toHaveLength(3)
    expect(lastFor(k)!.right).toBe(6)
    expect(bestFor(k)!.right).toBe(8)
  })

  it('没有记录时返回 null，不抛错', () => {
    expect(lastFor('不存在')).toBeNull()
    expect(bestFor('不存在')).toBeNull()
  })
})
