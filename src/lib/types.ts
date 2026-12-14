/** 一个页面的文本。b = 书在库中的下标，p = 该书内页码 */
export interface Page {
  b: number
  p: number
  t: string
}

/** 一本书。fi = 它在「用户所选文件列表」中的原始下标，用于重建 File 引用 */
export interface Book {
  name: string
  fi?: number
  /** 文件字节数；旧缓存没有这两个字段，缺省就当作"变过"重解析 */
  size?: number
  /** 文件最后修改时间（ms） */
  mtime?: number
}

export interface Library {
  /** 文件夹名 */
  name: string
  books: Book[]
  pages: Page[]
  /** 因无文字层被跳过的文件数 */
  skipped: number
  /** 文件夹里 PDF 总数 */
  total: number
  /** 没进索引的文件及原因（扫描件、加密、损坏…） */
  failed?: Array<{ name: string; reason: string }>
  /** 来自缓存（没有 File 对象，不能渲染原图） */
  noFiles?: boolean
  fromCache?: boolean
}

/** 一条命中 */
export interface Hit {
  b: number
  p: number
  t: string
  /** 第一个关键词出现的位置 */
  pos: number
  /** 该页命中总次数 */
  n: number
  /** 相关度得分 */
  score: number
}

export interface Query {
  terms: string[]
  excludes: string[]
  bookFilter: string | null
}

/** 高亮分段：用于无 innerHTML 的安全渲染 */
export interface Segment {
  text: string
  hit: boolean
}

export interface Excerpt {
  book: string
  page: number
  /** 原文 */
  text: string
  /** 我的批注 —— 读的时候脑子里那句话，往往比原文更值钱 */
  note?: string
  ts: number
}

export interface RecentFolder {
  name: string
  books?: number
  pages?: number
  ts?: number
  hasCache?: boolean
}
