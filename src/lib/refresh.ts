import type { Book, Library, Page } from './types'
import type { ParsedBatch } from './pdf'

/**
 * 刷新时「哪些可以复用、哪些要重解析」的纯逻辑。
 *
 * 判断依据是文件指纹（名字 + 字节数 + 修改时间），三者全同才复用。
 * 只比名字不够——同名覆盖写入（比如重新 OCR 了一遍）内容会变，必须重解析。
 */
export interface RefreshItem {
  file: File
  /** 旧库里可复用的书下标；-1 表示要重新解析 */
  reuseFrom: number
}

export interface RefreshPlan {
  items: RefreshItem[]
  /** 可复用的本数 */
  reused: number
  /** 需重解析的本数（新增 + 改动） */
  toParse: number
  /** 旧库里有、新文件夹里没有的本数 */
  removed: number
}

/** 按与解析时一致的顺序列出 PDF（书名排序），保证两边的下标对得上 */
export function sortPdfs(files: File[]): File[] {
  return files
    .filter((f) => /\.pdf$/i.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh'))
}

function stem(name: string): string {
  return name.replace(/\.pdf$/i, '')
}

export function planRefresh(oldBooks: Book[], files: File[]): RefreshPlan {
  const pdfs = sortPdfs(files)
  const used = new Set<number>()
  const items: RefreshItem[] = []

  for (const f of pdfs) {
    let reuseFrom = -1
    for (let i = 0; i < oldBooks.length; i++) {
      if (used.has(i)) continue
      const b = oldBooks[i]
      if (stem(f.name) !== b.name) continue
      // 没有指纹的旧缓存（升级前建的库）一律视为变化，宁可重解析
      const sameSize = typeof b.size === 'number' && b.size === f.size
      const sameTime = typeof b.mtime === 'number' && b.mtime === f.lastModified
      if (sameSize && sameTime) {
        reuseFrom = i
        used.add(i)
      }
      break
    }
    items.push({ file: f, reuseFrom })
  }

  const reused = items.filter((x) => x.reuseFrom >= 0).length
  return {
    items,
    reused,
    toParse: items.length - reused,
    removed: oldBooks.length - used.size,
  }
}


/**
 * 把「复用的旧结果 + 新解析的结果」拼成新书库。
 *
 * 关键点：复用的书页码要从**旧书下标**换成**新书下标**，
 * 一旦映射错，整库的页码会全体偏移一位——所以这段单独抽出来测。
 */
export function mergeRefresh(
  cur: Library,
  plan: RefreshPlan,
  batch: ParsedBatch,
): { lib: Library; fileMap: Map<number, File> } {
  const books: Book[] = []
  const pages: Page[] = []
  const fileMap = new Map<number, File>()
  const failures = [...batch.failures]
  let skipped = 0
  let k = 0

  plan.items.forEach((it, idx) => {
    if (it.reuseFrom >= 0) {
      const nb = books.length
      books.push({ ...cur.books[it.reuseFrom], fi: idx })
      fileMap.set(nb, it.file)
      for (const pg of cur.pages) {
        if (pg.b === it.reuseFrom) pages.push({ b: nb, p: pg.p, t: pg.t })
      }
      return
    }

    const parsed = batch.results[k++]
    if (!parsed || !parsed.length) {
      skipped++
      if (parsed && !parsed.length && !failures.some((x) => x.name === it.file.name)) {
        failures.push({ name: it.file.name, reason: '没有文字层（可能是扫描件，需先做 OCR）' })
      }
      return
    }

    const nb = books.length
    books.push({
      name: it.file.name.replace(/\.pdf$/i, ''),
      fi: idx,
      size: it.file.size,
      mtime: it.file.lastModified,
    })
    fileMap.set(nb, it.file)
    for (const pg of parsed) pages.push({ b: nb, p: pg.p, t: pg.t })
  })

  return {
    lib: { name: cur.name, books, pages, skipped, total: plan.items.length, failed: failures },
    fileMap,
  }
}
