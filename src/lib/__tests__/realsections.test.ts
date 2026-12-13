import { describe, expect, it } from 'vitest'
import fixture from './fixtures/jichugaiyao.json'
import { detectSections } from '../sections'
import type { Page } from '../types'

/** 真实样本：梁湘润《子平基础概要》OCR 版第 4–9 页（仅作章节切分验证） */
const pages = fixture as Page[]

describe('真实书：子平基础概要 · 切章', () => {
  it('能把「五行干支刑冲和会」切成独立一节', () => {
    const secs = detectSections(pages)
    const hit = secs.find((s) => s.title.includes('五行干支刑冲和会'))
    expect(hit).toBeTruthy()
    expect(hit!.from).toBe(5)
  })

  it('同层级的小标题（天干五合 / 地支六合）也被切出来', () => {
    const secs = detectSections(pages)
    const titles = secs.map((s) => s.title)
    expect(titles.some((t) => t.includes('天干五合'))).toBe(true)
    expect(titles.some((t) => t.includes('地支六合'))).toBe(true)
  })

  it('切出来的章首尾相接、不重复：没有两段从同一页同一行起', () => {
    const secs = detectSections(pages)
    const starts = secs.map((s) => `${s.from}.${s.fromLine}`)
    expect(new Set(starts).size).toBe(starts.length)
    // 同一页内可以相邻（小标题密集），但顺序必须递增
    for (let i = 1; i < secs.length; i++) {
      const prev = secs[i - 1]
      const cur = secs[i]
      const ok = cur.from > prev.from || (cur.from === prev.from && cur.fromLine > prev.fromLine)
      expect(ok).toBe(true)
    }
  })

  it('正文断行不会被误当标题（不会切出几百个碎段）', () => {
    const secs = detectSections(pages)
    expect(secs.length).toBeLessThan(25)
    expect(secs.every((s) => s.title.length <= 24)).toBe(true)
  })
})
