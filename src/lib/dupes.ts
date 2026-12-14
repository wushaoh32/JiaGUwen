import type { Book } from './types'

/**
 * 判断「这个没进索引的文件，是不是已经有可读的同一本书」。
 *
 * 现实场景：一个文件夹里常有同一本书的多个版本——OCR 版能读，图片版读不出。
 * 这时候提示「请去装 OCR 工具」是废话：书本来就能搜，只是用户多存了两份。
 */
const NOISE = /ocr|可搜索|可检索|文字版|简体|繁体|汉字|高清|标清|扫描|打印|精校|整理|横排|竖排|版|页/gi

/** 归一化书名：去掉版本词、数字、标点，只留汉字 */
export function normTitle(name: string): string {
  return name
    .replace(/\.pdf$/i, '')
    .replace(NOISE, '')
    .replace(/[0-9０-９]+/g, '')
    .replace(/[^\u4e00-\u9fff]/g, '')
}

/**
 * 找同一本书的可读版本。
 * 用「前 6 个汉字互相包含」判断——书名前缀相同、版本后缀不同，基本就是同一本。
 */
export function findReadableTwin(name: string, books: Book[]): Book | null {
  const n = normTitle(name)
  if (n.length < 4) return null
  for (const b of books) {
    const m = normTitle(b.name)
    if (m.length < 4) continue
    if (m === n) return b
    const k = Math.min(6, n.length, m.length)
    if (k >= 4 && m.slice(0, k) === n.slice(0, k)) return b
  }
  return null
}

export interface Covered {
  name: string
  reason: string
  twin: Book
}

export interface UnindexedSplit {
  /** 已有可读版本 → 静默跳过，不打扰 */
  covered: Covered[]
  /** 真的读不出来、也没有替代版本 */
  orphan: Array<{ name: string; reason: string }>
}

export function splitUnindexed(
  failed: Array<{ name: string; reason: string }>,
  books: Book[],
): UnindexedSplit {
  const covered: Covered[] = []
  const orphan: Array<{ name: string; reason: string }> = []
  for (const f of failed) {
    const twin = f.reason.includes('文字层') ? findReadableTwin(f.name, books) : null
    if (twin) covered.push({ ...f, twin })
    else orphan.push(f)
  }
  return { covered, orphan }
}
