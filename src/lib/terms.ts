import type { Library } from './types'

export interface TermDef {
  term: string
  def: string
  book: string
  page: number
  count: number
}

/** 文言里大量「X者，……也」「所谓X者」的定义句式，这些虚词组合不是术语 */
const NOISE = new Set(
  (
    '是故 是以 所以 若夫 至于 至於 何谓 何謂 所谓 所謂 此其 然则 然則 虽然 雖然 ' +
    '夫何 今夫 且夫 故曰 此者 彼者 或曰 又曰 其一 其二 其三 此之 若此 如此 如是 ' +
    '盖以 蓋以 何以 何为 何為 不特 非特 唯其 惟其 其唯 有若 无若 無若'
  ).split(/\s+/),
)


/**
 * 真书里定义句前常有评注标记，不剥掉就匹配不上。两类：
 *   A. 小标题：「白话译文」「译文」「原文」—— 后面常没有冒号，只接空格
 *   B. 评注落款：「徐注：」「按：」「案：」—— 必须有冒号才算，否则会误伤正文（「按」在文言里也作动词）
 */
const LEAD_TITLE = /^(?:白话译文|白话|白话文|译文|今译|原文|原文云|编者按|案语)\s*[：:]?\s*/
const LEAD_NOTE = /^(?:[\u4e00-\u9fa5]{0,3}(?:注|按|案|云|谓|曰|解|疏|笺))\s*[：:]\s*/

function stripLeadIn(s: string): string {
  return s.replace(LEAD_TITLE, '').replace(LEAD_NOTE, '').trim()
}

/**
 * 从全库提取「术语 → 定义」。
 * 只认三种明确句式，宁可漏，不要误：
 *   1) X者，……也 / 矣
 *   2) 所谓X者，……
 *   3) X者，谓……
 */
export function extractTerms(lib: Library, limit = 120): TermDef[] {
  const found = new Map<string, TermDef>()

  for (const pg of lib.pages) {
    const book = lib.books[pg.b]?.name ?? ''
    // 粗分句：句号、分号、换行
    const chunks = pg.t.split(/[。；;！!？?\n]/)

    for (const raw of chunks) {
      const s = stripLeadIn(raw.trim())
      if (s.length < 6 || s.length > 90) continue

      let term = ''
      let def = ''
      /** 「X又称Y」里的 Y：别名要双向登记，查「喜神」也得能查到它是什么 */
      let alias = ''

      const m1 = s.match(/(?:^|[，,；;])\s*(?:所谓|所謂)?([\u4e00-\u9fa5]{1,5})者[，,]?\s*(.{3,70}?)(?:也|矣)?$/)
      const m2 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*谓(.{4,60})$/)
      // 「X者，乃……也」：文言里很常见，等于「X者，就是……」
      const m3 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*乃(.{5,60}?)(?:也|矣)?$/)
      // 「X者，Y之谓也」：倒装定义，「Y 说的就是 X」
      const m4 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*(.{3,50}?)之谓也$/)
      // 「X者，盖……也」：推测式定义
      const m5 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*盖(.{5,55}?)(?:也|矣)?$/)
      // 「X为Y也」：命理书最核心的判词句式，**没有「者」字** ——
      //   「巳中丙火为用神也」「甲木为相神也」
      // 注意这与「X者，Y也」方向相反：
      //   X者Y也 → X 是术语，Y 是定义
      //   X为Y也 → **Y 是术语**（用神），X 只是一个实例（丙火）
      const m6 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{1,8})为([\u4e00-\u9fa5]{2,5})(?:也|矣)$/)
      // 「X又称Y」：别名定义，白话与注文里常见 ——「相神又称喜神」
      const m7 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})(?:又称|又名|亦称)([\u4e00-\u9fa5]{2,5})$/)

      // 释义最短允许几字。m6 的释义是「实例」（丙火），两字就够；
      // 其余句式要求名词短语，4 字以下多半是切碎的残句
      let minDef = 4

      // 顺序要紧：m1 极宽松，会吞掉下面所有模式，
      // 必须让更具体的「之谓也 / 谓 / 乃 / 盖」先匹配
      if (m6) {
        term = m6[2]
        // X 是**这一个命例**里的取值，不是概念定义 ——
        // 界面上若只写「用神 ← 巳中丙火」，读起来像「用神就是用丙火」，是错的。
        // 加「例：」标出它的身份。
        def = '例：' + m6[1].replace(/^(?:[此是故皆乃則则而以及其]+)/, '').trim()
        minDef = 4
      } else if (m7) {
        // 别名不是释义，但「相神又称喜神」本身就是一条有用的事实
        term = m7[1]
        def = '又称' + m7[2]
        alias = m7[2]
      } else if (m4) {
        // 倒装要还原语序，否则释义读起来是反的
        term = m4[1]
        def = m4[1] + '即' + m4[2].trim()
      } else if (m2) {
        term = m2[1]
        def = '谓' + m2[2]
      } else if (m3) {
        term = m3[1]
        def = m3[2]
      } else if (m5) {
        term = m5[1]
        def = m5[2]
      } else if (m1) {
        term = m1[1]
        def = m1[2]
      } else {
        continue
      }

      // 定义句常以连词起头：「故用神者……」「然格局者……」，连词不是术语的一部分
      term = term.replace(/^(?:[故是然則则此其而以及夫蓋盖惟唯且若]|所謂|所谓)+/, '').trim()
      if (!term) continue
      if (NOISE.has(term)) continue
      if (/^[一是二三四五六七八九十]/.test(term)) continue // 「一者」「二者」这类
      // 「日元强者抑之，日元弱者扶之」是条件句，不是定义 ——
      // 真定义的释义是名词短语，不会挂一串分句
      if ((def.match(/[，,]/g) ?? []).length >= 2) continue
      // 排比对照句：「格正者贵，格变者富」被切成「格正 ← 贵，格变者富」。
      // 铁证是释义里**残留一个「者……」，且后面还跟着字**。
      // 注意释义**以「者」收尾**是合法的（「辅用神而立格局者」＝辅佐用神的那个东西），
      // 所以要先剥掉句末的「者」再判断。
      if (def.replace(/者\s*$/, '').includes('者')) continue
      def = def.replace(/[也矣耳焉乎哉兮]$/, '').replace(/[，,]\s*$/, '').trim()
  // 走到 m1 兜底时，仍可能残留「乃 / 盖 / 所谓」这类虚词
  def = def.replace(/^(?:乃|蓋|盖|所謂|所谓)/, '').trim()
      // 剥掉虚词后 4 字也算合格（如「命之枢机」），门槛放在 3 字以下才丢
      if (def.length < minDef) continue

      // 别名反向登记：查「喜神」时应当看到「相神的别称」，而不是查不到
      if (alias) {
        alias = alias.replace(/^(?:[故是然則则此其而以及夫蓋盖惟唯且若]|所謂|所谓)+/, '').trim()
        if (alias && alias !== term && !NOISE.has(alias)) {
          const a = found.get(alias)
          if (!a) {
            found.set(alias, { term: alias, def: `${term}的别称`, book, page: pg.p, count: 1 })
          } else {
            a.count++
          }
        }
      }

      const old = found.get(term)
      if (!old) {
        found.set(term, { term, def, book, page: pg.p, count: 1 })
      } else {
        old.count++
        // 定义取更完整的那条
        if (def.length > old.def.length) {
          old.def = def
          old.book = book
          old.page = pg.p
        }
      }
    }
  }

  return [...found.values()].sort((a, b) => b.count - a.count || a.term.localeCompare(b.term, 'zh')).slice(0, limit)
}

/**
 * 取某术语在原文里的用例句。
 * 卡片背面只有释义时，人知道它「是什么」，但不知道「怎么用」。
 * 从书中挑两句含该词、长度适中的句子，作为用法样例。
 */
export function findExamples(lib: Library, term: string, limit = 2): string[] {
  const out: string[] = []
  if (term.length < 2) return out

  for (const pg of lib.pages) {
    let i = pg.t.indexOf(term)
    while (i >= 0) {
      // 向前找句子的起点（句号 / 换行）
      let start = 0
      for (let k = i - 1; k >= Math.max(0, i - 120); k--) {
        if (pg.t[k] === '。' || pg.t[k] === '\n' || pg.t[k] === '；') {
          start = k + 1
          break
        }
      }
      // 向后找句子的终点
      let end = pg.t.length
      for (let k = i; k < Math.min(pg.t.length, i + 120); k++) {
        if (pg.t[k] === '。' || pg.t[k] === '\n' || pg.t[k] === '；') {
          end = k + 1
          break
        }
      }
      let sent = pg.t.slice(start, end).replace(/\s+/g, '').trim()
      // 太短没信息量，太长不适合放卡片
      if (sent.length >= 8 && sent.length <= 76) {
        if (!sent.endsWith('。')) sent += '。'
        if (!out.includes(sent)) out.push(sent)
      }
      if (out.length >= limit) return out
      i = pg.t.indexOf(term, i + term.length)
    }
  }
  return out
}

/* ---------- 同词异解：同一术语在各家书里的定义 ---------- */

export interface TermDefinition {
  book: string
  page: number
  /** 该书对该术语给出的定义 */
  def: string
}

export interface TermVariant {
  term: string
  defs: TermDefinition[]
  /** 出现在几本书里 */
  bookCount: number
  /**
   * 各家定义是否「表述一致」。
   * 只能做字面判断：一方包含另一方或完全相同，就算一致。
   * 措辞不同不一定矛盾 —— 这里不下「矛盾」的结论，只提示「表述不同」。
   */
  consistent: boolean
}

/** 解析一句，若是定义句就返回术语与释义；否则 null。逻辑与 extractTerms 保持一致 */
function parseDefSentence(raw: string): { term: string; def: string } | null {
  const s = stripLeadIn(raw)
  if (s.length < 6 || s.length > 90) return null

  let term = ''
  let def = ''
  const m1 = s.match(/(?:^|[，,；;])\s*(?:所谓|所謂)?([\u4e00-\u9fa5]{1,5})者[，,]?\s*(.{3,70}?)(?:也|矣)?$/)
  const m2 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*谓(.{4,60})$/)
  const m3 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*乃(.{5,60}?)(?:也|矣)?$/)
  const m4 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*(.{3,50}?)之谓也$/)
  const m5 = s.match(/(?:^|[，,；;])\s*([\u4e00-\u9fa5]{2,5})者[，,]?\s*盖(.{5,55}?)(?:也|矣)?$/)

  // 顺序要紧：m1 极宽松，会吞掉下面所有模式，
  // 必须让更具体的「之谓也 / 谓 / 乃 / 盖」先匹配，否则释义里会残留这些虚词
  if (m4) {
    term = m4[1]
    def = m4[1] + '即' + m4[2].trim()
  } else if (m2) {
    term = m2[1]
    def = '谓' + m2[2]
  } else if (m3) {
    term = m3[1]
    def = m3[2]
  } else if (m5) {
    term = m5[1]
    def = m5[2]
  } else if (m1) {
    term = m1[1]
    def = m1[2]
  } else {
    return null
  }

  term = term.replace(/^(?:[故是然則则此其而以及夫蓋盖惟唯且若]|所謂|所谓)+/, '').trim()
  if (!term) return null
  if (NOISE.has(term)) return null
  if (/^[一是二三四五六七八九十]/.test(term)) return null
  if ((def.match(/[，,]/g) ?? []).length >= 2) return null
  if (def.replace(/者\s*$/, '').includes('者')) return null
  def = def.replace(/[也矣耳焉乎哉兮]$/, '').replace(/[，,]\s*$/, '').trim()
  // 走到 m1 兜底时，仍可能残留「乃 / 盖 / 所谓」这类虚词
  def = def.replace(/^(?:乃|蓋|盖|所謂|所谓)/, '').trim()
  if (def.length < 4) return null

  return { term, def }
}

/**
 * 找出「同一个术语在不同书里的不同定义」。
 * 只保留出现在 2 本以上书里的术语 —— 单书里定义再准，也谈不上「异解」。
 * 排序把「表述不同」的放前面，因为那才是值得追究的。
 */

/** 定义句里的虚词，比较前先剥掉 ——「八字之骨干」与「八字骨干」是同一句话 */
const FUNC_WORDS = /[之其也者而以及於于為为所之乎哉矣焉]/

/**
 * 两个释义的相似度：二字组合的 Jaccard 系数。
 * 用二字而不是单字，是因为单字太容易撞（「命」两边都有），
 * 二字组合才代表「说法」。
 */
export function defSimilarity(a: string, b: string): number {
  const norm = (s: string) =>
    s.replace(/\s+/g, '').split('').filter((c) => !FUNC_WORDS.test(c)).join('')
  const A = norm(a)
  const B = norm(b)
  if (!A || !B) return 0
  if (A === B) return 1

  const grams = (s: string) => {
    const set = new Set<string>()
    for (let i = 0; i + 2 <= s.length; i++) set.add(s.substring(i, i + 2))
    // 太短（只有 1 字）时退回单字集合
    if (set.size === 0) for (const c of s) set.add(c)
    return set
  }
  const ga = grams(A)
  const gb = grams(B)
  let inter = 0
  for (const g of ga) if (gb.has(g)) inter++
  const union = ga.size + gb.size - inter
  return union === 0 ? 0 : inter / union
}

/** 相似到这个程度就算「说法一致」—— 措辞不同、意思相同的句子通常在 0.5 以上 */
const SAME_THRESHOLD = 0.5

export function buildTermVariants(lib: Library, limit = 60): TermVariant[] {
  const map = new Map<string, TermDefinition[]>()

  for (const pg of lib.pages) {
    const book = lib.books[pg.b]?.name ?? ''
    for (const raw of pg.t.split(/[。；;！!？?\n]/)) {
      const p = parseDefSentence(raw.trim())
      if (!p) continue
      const arr = map.get(p.term) ?? []
      const i = arr.findIndex((x) => x.book === book)
      if (i >= 0) {
        // 同一本书里只留最长的那条定义
        if (p.def.length > arr[i].def.length) arr[i] = { book, page: pg.p, def: p.def }
      } else {
        arr.push({ book, page: pg.p, def: p.def })
      }
      map.set(p.term, arr)
    }
  }

  const out: TermVariant[] = []
  for (const [term, defs] of map) {
    if (defs.length < 2) continue
    // 任意两家的说法都要够像，才算「表述一致」。
    // 原来用字面包含判断，会把「八字之骨干」和「八字骨干」判成不同 —— 只差一个虚词。
    const consistent = defs.every((d) =>
      defs.every((e) => defSimilarity(d.def, e.def) >= SAME_THRESHOLD),
    )
    out.push({ term, defs, bookCount: defs.length, consistent })
  }

  return out
    .sort((a, b) => {
      if (a.consistent !== b.consistent) return a.consistent ? 1 : -1
      return b.bookCount - a.bookCount || a.term.localeCompare(b.term, 'zh')
    })
    .slice(0, limit)
}
