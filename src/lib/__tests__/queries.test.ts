import { beforeEach, describe, expect, it } from 'vitest'
import { clearQueries, loadQueries, pushQuery, removeQuery } from '../storage'

// node 环境没有 localStorage，给一个内存版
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

describe('搜索历史：能不能删得掉', () => {
  beforeEach(() => _store.clear())

  it('单字、单字母不进历史（打字过程中的半成品）', () => {
    pushQuery('为')
    pushQuery('w')
    pushQuery('t')
    pushQuery('同')
    expect(loadQueries()).toEqual([])
  })

  it('两个字符以上才记，前后空格会被去掉', () => {
    pushQuery('  用神  ')
    expect(loadQueries()).toEqual(['用神'])
  })

  it('重复的词提到最前，不重复存', () => {
    pushQuery('用神')
    pushQuery('格局')
    pushQuery('用神')
    expect(loadQueries()).toEqual(['用神', '格局'])
  })

  it('最多存 10 条，旧的挤掉', () => {
    for (let i = 0; i < 14; i++) pushQuery('词' + i)
    const list = loadQueries()
    expect(list).toHaveLength(10)
    expect(list[0]).toBe('词13')
  })

  it('能删指定的一条，其余保持顺序', () => {
    pushQuery('用神')
    pushQuery('格局')
    pushQuery('调候')
    expect(removeQuery('格局')).toEqual(['调候', '用神'])
    expect(loadQueries()).toEqual(['调候', '用神'])
  })

  it('能一次清空', () => {
    pushQuery('用神')
    pushQuery('格局')
    expect(clearQueries()).toEqual([])
    expect(loadQueries()).toEqual([])
  })

  it('删不存在的词不报错，也不破坏其余记录', () => {
    pushQuery('用神')
    expect(removeQuery('不存在')).toEqual(['用神'])
  })
})
