import type { Hit } from './types'

export type SentenceKind = '定义' | '举例' | '推论' | '转折' | '设问' | '论述'

export interface ThreadNode {
  b: number
  book: string
  page: number
  /** 该处最可能是「要点」的那一句 */
  sentence: string
  /** 句型分类 —— 看出作者用什么方式推进 */
  kind: SentenceKind
  /** 这一页有几处命中 */
  n: number
}

/** 文言论述的句式标记。顺序即优先级：先判定义，再判举例/推论/转折 */
const KIND_RULES: Array<{ kind: SentenceKind; test: RegExp }> = [
  { kind: '定义', test: /^(?:所谓)?[\u4e00-\u9fa5]{2,6}者[，,].{4,}(?:也|矣)$/ },
  { kind: '举例', test: /^(?:如|譬如|例如|若|假如|设如|今有|假令)/ },
  { kind: '推论', test: /^(?:故|是以|是故|由此|所以|从而|因之|职是之故)/ },
  { kind: '转折', test: /^(?:然|但|惟|唯|虽然|然则|然而|顾|第)/ },
  { kind: '设问', test: /(?:何谓|何為|何为|何以|如何|若何|安在)/ },
]

export function classifySentence(s: string): SentenceKind {
  // 句子通常以「。」收尾，判定前先剥掉，否则「…也。」匹配不上「…也」结尾的规则
  const t = s.trim().replace(/[。？！；;!?]+$/, '')
  for (const r of KIND_RULES) {
    if (r.test.test(t)) return r.kind
  }
  return '论述'
}

/**
 * 从一段文本里，截出包含 pos 的那一句。
 * 句界认句号、问号、叹号、分号；不认换行 —— 我们提取的文本每行都带 \n，
 * 按换行切会把一个句子切碎。
 */
export function sentenceAt(text: string, pos: number, maxLen = 64): string {
  const isEnd = (c: string) => '。？！；;!?'.includes(c)
  let start = 0
  for (let k = pos - 1; k >= Math.max(0, pos - 160); k--) {
    if (isEnd(text[k])) {
      start = k + 1
      break
    }
  }
  let end = text.length
  for (let k = pos; k < Math.min(text.length, pos + 160); k++) {
    if (isEnd(text[k])) {
      end = k + 1
      break
    }
  }
  let s = text.slice(start, end).replace(/\s+/g, '').trim()
  if (s.length > maxLen) s = s.slice(0, maxLen) + '…'
  return s
}

/**
 * 把命中按书、按页码串成「论述脉络」：
 * 作者先说什么、再说什么、用什么方式说。
 *
 * 每页只取第一处命中的句子作代表 —— 一页取多句会淹没有用信息，
 * 而脉络关心的是「顺序」，不是「密度」。
 */
export function buildThread(hits: Hit[], bookNames: string[]): ThreadNode[] {
  const seen = new Map<string, ThreadNode>()

  for (const h of hits) {
    const key = h.b + ':' + h.p
    const sentence = sentenceAt(h.t, h.pos)
    if (!sentence) continue
    const kind = classifySentence(sentence)
    const prev = seen.get(key)
    if (prev) {
      prev.n += h.n
      continue
    }
    seen.set(key, {
      b: h.b,
      book: bookNames[h.b] ?? '',
      page: h.p,
      sentence,
      kind,
      n: h.n,
    })
  }

  return [...seen.values()].sort((a, b) => a.b - b.b || a.page - b.page)
}

/** 统计各类句型出现次数，用来给一段脉络「定性」 */
export function kindSummary(nodes: ThreadNode[]): Array<{ kind: SentenceKind; n: number }> {
  const m = new Map<SentenceKind, number>()
  for (const n of nodes) m.set(n.kind, (m.get(n.kind) ?? 0) + 1)
  return [...m.entries()]
    .map(([kind, n]) => ({ kind, n }))
    .sort((a, b) => b.n - a.n)
}
