import type { Hit } from './types'

/**
 * 共现词：统计命中处附近反复出现的二字组合。
 * 中文不分词也能有所发现——像「月令」「格局」「相神」这类术语本身
 * 就是稳定的二字组合，噪音用停用字表过滤掉。
 */
const STOP = new Set(
  '之其而以于於为為则則也者不无無有是所与與及或但然且故乃即就都还還很更最被把让讓从從对對向在到的一了是我你他她它这這那哪'.split(
    '',
  ),
)

export interface CooccurItem {
  word: string
  count: number
}

/** 已知术语白名单（来自术语表）。给了它，就只统计这些词 —— 概念必须是「有定义的」 */
export function findCooccurring(
  hits: Hit[],
  terms: string[],
  limit = 14,
  known?: Set<string>,
): CooccurItem[] {
  if (hits.length < 3) return []

  const cnt = new Map<string, number>()
  /**
   * 每个二字组的「前缀集合」。
   * 逐字滑窗必然切出跨词碎片（「用神既主月令」→ 神既、既主、主月）。
   * 碎片的判据是**前缀固定**：「神既」前面永远是「用」。
   * （只看后缀不行——「神既主」「神既为」「神既成」后缀在变，仍是碎片）
   * 真词前缀多样：「月令」有「看月令」「为月令」「所月令」……
   */
  const pre = new Map<string, Set<string>>()
  let budget = 1600 // 命中太多时截断，保证响应速度
  const termSet = new Set(terms)

  for (const h of hits) {
    if (budget <= 0) break
    for (const term of terms) {
      let p = 0
      while ((p = h.t.indexOf(term, p)) >= 0) {
        if (--budget <= 0) break
        const seg = h.t.slice(Math.max(0, p - 26), p + term.length + 26)
        for (let k = 0; k + 2 <= seg.length; k++) {
          const g = seg.substring(k, k + 2)
          if (!/^[\u4e00-\u9fa5]{2}$/.test(g)) continue
          if (STOP.has(g[0]) || STOP.has(g[1])) continue
          if (termSet.has(g)) continue
          // 有白名单时只认白名单：宁可少给几个，也不能把「神如」「神亦」这类
          // 跨词碎片当成概念摆出来
          if (known && known.size > 0 && !known.has(g)) continue
          cnt.set(g, (cnt.get(g) ?? 0) + 1)
          const p1 = seg[k - 1] ?? '^'
          let ps = pre.get(g)
          if (!ps) {
            ps = new Set()
            pre.set(g, ps)
          }
          ps.add(p1)
        }
        p += term.length
      }
    }
  }

  const minCount = Math.max(3, Math.round(hits.length * 0.06))
  return [...cnt.entries()]
    .filter(([w, n]) => n >= minCount && (pre.get(w)?.size ?? 0) >= 2)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}
