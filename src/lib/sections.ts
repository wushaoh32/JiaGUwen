import type { Page } from './types'

/**
 * 章节：带「页 + 行」边界，不只是一页。
 *
 * 为什么精确到行：古籍书里一页常有四五个小标题（地支六合／六冲／三合／三会同在一页），
 * 只精确到页的话，这几章拿到的是同一段文字，测出来是同一套题——等于没切。
 */
export interface Section {
  book: number
  title: string
  from: number
  /** 起始页内的行号（含） */
  fromLine: number
  to: number
  /** 结束页内的行号（含） */
  toLine: number
  chars: number
}

/** 目录行：结尾带页码或点线导引 */
const TOC_LINE = /(\.{2,}|·{2,}|\s\d{1,3})\s*$/
/** 「第三章」这类章题 */
const CHAPTER = /^第\s*[一二三四五六七八九十百零〇\d]{1,3}\s*[章节講讲篇回]/
/** 「一、」「（三）」这类小标题 */
const NUM_HEAD = /^[（(]?[一二三四五六七八九十]{1,3}\s*[）)、.．：:]/
/** 句读符号：标题一般没有 */
const PUNCT = /[。，；：！？、,.;:!?]/
/** 数字/拉丁：表格行里全是干支排列，标题里几乎没有 */
const ALNUM = /[A-Za-z0-9]/

export function linesOf(page: Page): string[] {
  return (page.t || '').split(/\n/).map((l) => l.trim())
}

/**
 * 给一行打分，≥2 分才算标题。
 *
 * 分数来自真实扫描件（子平基础概要 OCR 版）的观察：
 * 标题 3–10 字、中间没有空格；表格行（甲子 甲戌 甲申…）一定有空格；
 * 枚举行（东方一甲乙寅卯木）长度超 10 且有括注。
 */
export function headingScore(lines: string[], i: number): number {
  const s = lines[i]
  if (!s) return 0
  if (s.length < 3 || s.length > 24) return 0
  if (TOC_LINE.test(s)) return 0

  // 章题一律认（「第五章 大运运势综判」带空格也认）
  if (CHAPTER.test(s)) return 4
  if (NUM_HEAD.test(s) && s.length <= 16) return 3

  if (PUNCT.test(s)) return 0
  if (s.length > 10) return 0
  if (s.split(/\s+/).length > 1) return 0 // 内部有空格 → 表格行
  if (ALNUM.test(s)) return 0

  let score = 1
  const prev = i > 0 ? lines[i - 1] : ''
  const next = i + 1 < lines.length ? lines[i + 1] : ''
  if (i === 0 || !prev) score += 2 // 页首或空行之后
  if (next.length >= 7) score += 1
  if (/[。！？；]$/.test(prev)) score += 1
  if (/[也者矣焉]$/.test(s)) score -= 2 // 句子尾巴，不是标题
  return score
}

/** 判断一行是不是标题，是则返回规整后的标题文本 */
export function headingOf(raw: string): string | null {
  const s = raw.replace(/\s+/g, ' ').trim()
  if (!s) return null
  const score = headingScore([s], 0)
  return score >= 2 ? s : null
}

/** 把一章的文字按行边界切出来 */
export function sectionText(pages: Page[], sec: Section): string {
  const out: string[] = []
  for (const p of pages) {
    if (p.b !== sec.book) continue
    if (p.p < sec.from || p.p > sec.to) continue
    const lines = linesOf(p)
    const a = p.p === sec.from ? sec.fromLine : 0
    const b = p.p === sec.to ? sec.toLine : lines.length - 1
    out.push(...lines.slice(a, b + 1))
  }
  return out.join('\n')
}

/** 从整库文本里切章节 */
export function detectSections(pages: Page[], minChars = 30): Section[] {
  const byBook = new Map<number, Page[]>()
  for (const p of pages) {
    const arr = byBook.get(p.b)
    if (arr) arr.push(p)
    else byBook.set(p.b, [p])
  }

  const out: Section[] = []
  for (const [book, list] of byBook) {
    list.sort((a, b) => a.p - b.p)

    const marks: { i: number; line: number; title: string }[] = []
    list.forEach((pg, i) => {
      const lines = linesOf(pg)
      lines.forEach((raw, j) => {
        if (!raw) return
        if (headingScore(lines, j) < 2) return
        const title = raw.replace(/\s+/g, ' ').trim()
        const last = marks[marks.length - 1]
        // 页眉去重：同名标题且只隔 1–2 页，不另起一章
        if (last && last.title === title && i - last.i <= 2) return
        marks.push({ i, line: j, title })
      })
    })

    marks.forEach((m, k) => {
      const next = marks[k + 1]
      // 下一章标题的那一行属于下一章，不能算进本章
      let endI = list.length - 1
      let endLine = linesOf(list[endI]).length - 1
      if (next) {
        if (next.line > 0) {
          endI = next.i
          endLine = next.line - 1
        } else {
          endI = Math.max(m.i, next.i - 1)
          endLine = linesOf(list[endI]).length - 1
        }
      }
      if (endI < m.i) return

      const sec: Section = {
        book,
        title: m.title,
        from: list[m.i].p,
        fromLine: m.line,
        to: list[Math.max(0, endI)].p,
        toLine: Math.max(0, endLine),
        chars: 0,
      }
      sec.chars = sectionText(list, sec).replace(/\s/g, '').length
      if (sec.chars >= minChars) out.push(sec)
    })
  }

  return out.sort((a, b) => a.book - b.book || a.from - b.from || a.fromLine - b.fromLine)
}
