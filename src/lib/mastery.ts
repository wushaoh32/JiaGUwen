/** 掌握度：把一次自测的分数翻成一句人话，并记住每次成绩 */

export type Tone = 'good' | 'ok' | 'bad'

export interface Verdict {
  label: string
  hint: string
  tone: Tone
}

/**
 * 判定阈值不是拍脑袋：选择题四选一，乱猜期望 25%。
 * 所以 50% 只等于「比瞎猜好一点」，不能算会；75% 才开始有分辨力；90% 才算稳。
 */
export function verdict(ratio: number): Verdict {
  if (ratio >= 0.9) {
    return { label: '这一章背下来了', hint: '隔两天再抽一次，防遗忘。', tone: 'good' }
  }
  if (ratio >= 0.75) {
    return { label: '基本掌握，还差一点', hint: '错的几题回去看原文那一句，再练一遍。', tone: 'ok' }
  }
  if (ratio >= 0.5) {
    return { label: '半熟', hint: '词认识，但分辨力不够——先过术语表，再重练。', tone: 'bad' }
  }
  return { label: '还没到能做对的程度', hint: '先把这一章原文读一遍，再来。', tone: 'bad' }
}

export interface Attempt {
  /** 书 + 章节 + 起页，作为这一章的固定标识 */
  key: string
  book: string
  title: string
  at: number
  right: number
  total: number
}

const KEY = 'gsearch.mastery'

export function sectionKey(book: string, title: string, from: number): string {
  return `${book}／${title}／p${from}`
}

export function loadAttempts(): Attempt[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]') as Attempt[]
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function saveAttempt(a: Attempt): void {
  try {
    const list = loadAttempts()
    list.push(a)
    // 只留最近 200 条，避免 localStorage 越攒越大
    localStorage.setItem(KEY, JSON.stringify(list.slice(-200)))
  } catch {
    /* 隐私模式下写不进去，不影响使用 */
  }
}

export function lastFor(key: string): Attempt | null {
  const list = loadAttempts().filter((a) => a.key === key)
  return list.length ? list[list.length - 1] : null
}

export function bestFor(key: string): Attempt | null {
  const list = loadAttempts().filter((a) => a.key === key)
  if (!list.length) return null
  return list.reduce((b, a) => (a.right / a.total > b.right / b.total ? a : b))
}
