import type { TermDef } from './terms'
import type { Page } from './types'
import { linesOf, type Section } from './sections'

export type QKind = 'def2term' | 'term2def' | 'cloze'

export interface Question {
  /** 题干 */
  prompt: string
  /** 题干说明，如「这是哪个术语？」 */
  ask: string
  /** 正确答案 */
  answer: string
  /** 四个选项（已打乱） */
  options: string[]
  book: string
  page: number
  /** 题目所考的术语原名，用于错题统计 */
  term: string
  /** 题型；老数据没有这个字段 */
  kind?: QKind
  /** 挖空题的原句（答完回看用） */
  source?: string
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * 出题。
 * 干扰项优先取「同一本书里」的其他术语——同一本书的术语往往同属一个体系，
 * 比随机抓一个更像真的，逼迫学习者分辨细微差别。
 */
export function buildQuiz(terms: TermDef[], count = 10): Question[] {
  const valid = terms.filter((t) => t.term.length >= 2 && t.def.length >= 5)
  if (valid.length < 4) return []

  const picked = shuffle(valid).slice(0, Math.min(count, valid.length))
  const out: Question[] = []

  picked.forEach((t, i) => {
    // 一半考「释义 → 术语」，一半考「术语 → 释义」
    const askTerm = i % 2 === 0

    const pool = valid.filter((x) => x.term !== t.term)
    const sameBook = pool.filter((x) => x.book === t.book)
    const distractors = shuffle(sameBook.length >= 3 ? sameBook : pool).slice(0, 3)

    if (askTerm) {
      const options = shuffle([t.term, ...distractors.map((d) => d.term)])
      out.push({
        prompt: t.def,
        ask: '这是哪个术语？',
        answer: t.term,
        options,
        book: t.book,
        page: t.page,
        term: t.term,
      })
    } else {
      const options = shuffle([t.def, ...distractors.map((d) => d.def)])
      out.push({
        prompt: t.term,
        ask: '它是什么意思？',
        answer: t.def,
        options,
        book: t.book,
        page: t.page,
        term: t.term,
      })
    }
  })

  return out
}

/* ───────────────────────── 按章出题 ───────────────────────── */

export interface Sourced {
  text: string
  page: number
}

/** 把某章范围内的页文本切成句子，供挖空题取材 */
export function sectionSentences(pages: Page[], sec: Section): Sourced[] {
  const out: Sourced[] = []
  for (const p of pages) {
    if (p.b !== sec.book || p.p < sec.from || p.p > sec.to) continue
    // 按行边界切：同页有多个小标题时，才不会把隔壁小节的句子拿来做题
    const lines = linesOf(p)
    const a = p.p === sec.from ? sec.fromLine : 0
    const b = p.p === sec.to ? sec.toLine : lines.length - 1
    // 章题本身不是正文：留着会被并进题干（「论用神 八字用神，专求月令…」）
    const body = lines.slice(a, b + 1).filter((l) => l !== sec.title)
    const flat = body.join(' ').replace(/\s+/g, ' ')
    for (const raw of flat.split(/(?<=[。！？；])/)) {
      const s = raw.trim()
      if (s.length >= 12 && s.length <= 110) out.push({ text: s, page: p.p })
    }
  }
  return out
}

/**
 * 挖空题：拿原句挖掉一个术语。
 * 只取「句中出现且只出现一次」的句子——出现两次会让题干有两个空，答对也不知所云。
 */
export function makeCloze(
  term: TermDef,
  sents: Sourced[],
  pool: TermDef[],
): Question | null {
  const hit = sents.find((s) => {
    const n = s.text.split(term.term).length - 1
    return n === 1
  })
  if (!hit) return null

  const others = shuffle(pool.filter((x) => x.term !== term.term)).slice(0, 3)
  if (others.length < 3) return null

  const options = shuffle([term.term, ...others.map((o) => o.term)])
  return {
    prompt: hit.text.replace(term.term, '＿＿'),
    ask: '原文里缺的是哪个词？',
    answer: term.term,
    options,
    book: term.book,
    page: hit.page,
    term: term.term,
    kind: 'cloze',
    source: hit.text,
  }
}

/** 术语题（释义↔术语），干扰项优先取同章术语 */
function makeTermQuestion(t: TermDef, pool: TermDef[], askTerm: boolean): Question | null {
  const others = shuffle(pool.filter((x) => x.term !== t.term)).slice(0, 3)
  if (others.length < 3) return null

  if (askTerm) {
    return {
      prompt: t.def,
      ask: '这是哪个术语？',
      answer: t.term,
      options: shuffle([t.term, ...others.map((o) => o.term)]),
      book: t.book,
      page: t.page,
      term: t.term,
      kind: 'def2term',
    }
  }
  return {
    prompt: t.term,
    ask: '它是什么意思？',
    answer: t.def,
    options: shuffle([t.def, ...others.map((o) => o.def)]),
    book: t.book,
    page: t.page,
    term: t.term,
    kind: 'term2def',
  }
}

/**
 * 按章出题：本章术语（术语↔释义）+ 本章原文挖空。
 *
 * 为什么必须按章：全书随机抽题，考的是「认不认识这个词」；
 * 按章出题才考得动「这一章的方法论背没背下来」——题干和选项都锁在同一章里，
 * 混淆项就是同一章里长得很像的邻居，难度才对得上。
 */
export function buildSectionQuiz(
  terms: TermDef[],
  pages: Page[],
  sec: Section,
  bookName: string,
  count = 10,
): Question[] {
  // 答案只能出在本章之内——这是「按章自测」的意义所在。
  // 干扰项可以放宽到整本书：它只需要像，不需要在范围内。
  const inSection = terms.filter(
    (t) =>
      t.book === bookName &&
      t.page >= sec.from &&
      t.page <= sec.to &&
      t.term.length >= 2 &&
      t.def.length >= 5,
  )
  if (inSection.length < 2) return []

  const bookTerms = terms.filter(
    (t) => t.book === bookName && t.term.length >= 2 && t.def.length >= 5,
  )
  const pool = inSection.length >= 4 ? inSection : bookTerms
  if (pool.length < 4) return []
  const usable = inSection

  const sents = sectionSentences(pages, sec)
  const clozeWant = Math.max(1, Math.min(3, Math.floor(count * 0.3)))

  const cloze: Question[] = []
  for (const t of shuffle(usable)) {
    if (cloze.length >= clozeWant) break
    const q = makeCloze(t, sents, pool)
    if (q) cloze.push(q)
  }

  const termQs: Question[] = []
  const rest = count - cloze.length
  shuffle(usable).forEach((t, i) => {
    if (termQs.length >= rest) return
    const q = makeTermQuestion(t, pool, i % 2 === 0)
    if (q) termQs.push(q)
  })

  return shuffle([...cloze, ...termQs])
}
