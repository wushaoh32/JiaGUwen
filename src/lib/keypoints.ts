import type { Hit, Library } from './types'

export interface KeyPoint {
  /** 要点原句（以句号收尾） */
  text: string
  book: string
  page: number
  /** 为什么选中它 —— 让人能判断该不该信这条 */
  reasons: string[]
}

const DEF_RE = /^(?:所谓|所謂)?[\u4e00-\u9fa5]{2,6}者[，,].{4,}(?:也|矣)$/
const CONCL_RE = /^(?:故|是以|是故|由此|所以|从而)/
const CONTRAST_RE = /^(?:然|但|惟|唯|虽然|然而|顾)/

/**
 * 从检索结果里挑出「最值得读的几句话」。
 *
 * 搜一个词往往命中几十处，人不可能全读。
 * 但其中总有几句是定义、是结论、是转折 —— 那几句读懂了，其余多半是铺陈。
 *
 * 打分维度（可解释，不是黑箱）：
 *   定义句 +10 / 结论句 +3 / 同一句多次提及 +4 / 句长适中 +2 / 转折句 +1
 * 每条都把命中的理由写出来，让人自己判断要不要信。
 */
export function extractKeyPoints(
  lib: Library,
  hits: Hit[],
  terms: string[],
  limit = 5,
): KeyPoint[] {
  if (!hits.length || !terms.length) return []

  const cands: Array<KeyPoint & { score: number }> = []

  for (const h of hits) {
    const book = lib.books[h.b]?.name ?? ''
    // 按句切；不用换行切，因为我们提取的文本每行都带 \n
    const sents = h.t.split(/[。；;！!？?]/)

    for (const raw of sents) {
      const s = raw.replace(/\s+/g, '').trim()
      if (s.length < 6) continue

      // 必含关键词，否则与本次检索无关
      const hitsInSentence = terms.reduce((n, t) => n + (s.split(t).length - 1), 0)
      if (hitsInSentence === 0) continue

      let score = 0
      const reasons: string[] = []

      if (DEF_RE.test(s)) {
        score += 10
        reasons.push('定义句')
      }
      if (hitsInSentence >= 2) {
        score += 4
        reasons.push('一句内多次提及')
      }
      if (CONCL_RE.test(s)) {
        score += 3
        reasons.push('结论句')
      }
      if (s.length >= 8 && s.length <= 62) {
        score += 2
        reasons.push('句长适中')
      }
      if (CONTRAST_RE.test(s)) {
        score += 1
        reasons.push('转折句')
      }

      if (reasons.length === 0) reasons.push('含关键词')

      cands.push({
        text: s.endsWith('。') ? s : s + '。',
        book,
        page: h.p,
        reasons,
        score,
      })
    }
  }

  cands.sort((a, b) => b.score - a.score || a.text.length - b.text.length)

  const out: KeyPoint[] = []
  const perBook = new Map<string, number>()

  for (const c of cands) {
    if (out.length >= limit) break
    // 每本书最多两条 —— 否则一本论述密的书会把其余几家全挤掉，
    // 而「各家怎么说」恰恰是这类检索的价值所在
    if ((perBook.get(c.book) ?? 0) >= 2) continue
    // 互相包含视为重复
    if (out.some((o) => o.text.includes(c.text) || c.text.includes(o.text))) continue

    out.push({ text: c.text, book: c.book, page: c.page, reasons: c.reasons })
    perBook.set(c.book, (perBook.get(c.book) ?? 0) + 1)
  }

  return out
}
