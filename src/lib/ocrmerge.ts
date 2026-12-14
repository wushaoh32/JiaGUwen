import type { Book, Library } from './types'

/**
 * 把一本刚 OCR 完的书插进书库。
 *
 * 两件事不能错：
 * 1. 插到按书名排序的正确位置，否则下次刷新时下标对不上；
 * 2. 插点之后的**旧书页码要整体加一**，否则全书页码错位。
 */
export function insertOcrBook(
  lib: Library,
  fileName: string,
  pages: Array<{ p: number; t: string }>,
  meta: { size?: number; mtime?: number },
): Library {
  const name = fileName.replace(/\.pdf$/i, '')
  const entry: Book = { name, size: meta.size, mtime: meta.mtime }

  let at = lib.books.findIndex((b) => b.name.localeCompare(name, 'zh') > 0)
  if (at < 0) at = lib.books.length

  const books = [...lib.books.slice(0, at), entry, ...lib.books.slice(at)]
  const shifted = lib.pages.map((pg) => (pg.b >= at ? { ...pg, b: pg.b + 1 } : pg))
  const added = pages.map((x) => ({ b: at, p: x.p, t: x.t }))

  return {
    ...lib,
    books,
    pages: [...shifted, ...added],
    failed: (lib.failed ?? []).filter((f) => f.name !== fileName),
    skipped: Math.max(0, lib.skipped - 1),
  }
}

/** 书名排序后的插入位置（供 UI 把 File 也挪到同一下标） */
export function insertIndex(books: Book[], fileName: string): number {
  const name = fileName.replace(/\.pdf$/i, '')
  const i = books.findIndex((b) => b.name.localeCompare(name, 'zh') > 0)
  return i < 0 ? books.length : i
}
