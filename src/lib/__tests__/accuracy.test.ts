import { describe, expect, it } from 'vitest'
import { extractTerms } from '../terms'
import type { Library } from '../types'
import { ANNOTATED } from './fixtures/annotated'

const asLib = (text: string): Library => ({
  name: 'verify',
  books: [{ name: '书' }],
  pages: [{ b: 0, p: 1, t: text }],
  skipped: 0,
  total: 1,
})

describe('术语提取：人工标注集上的准确率', () => {
  // 汇总数字，跑的时候打印出来，让准确率「看得见」
  const stats = { tp: 0, fp: 0, fn: 0, total: 0 }

  it('逐条核对标注集', () => {
    for (const item of ANNOTATED) {
      const got = extractTerms(asLib(item.text), 50).map((t) => t.term)
      const want = item.should
      const forbidden = item.shouldNot ?? []

      // 漏提：该提的没提出来
      for (const w of want) {
        stats.total++
        if (got.includes(w)) stats.tp++
        else {
          stats.fn++
          console.warn(`[漏提] ${item.from} → 期望「${w}」，实际提取 [${got.join(', ')}]`)
        }
      }
      // 误提：不该当定义对象的词被提了
      for (const f of forbidden) {
        if (got.includes(f)) {
          stats.fp++
          console.warn(`[误提] ${item.from} → 「${f}」只是被引用，不该作为定义对象`)
        }
      }
      // 完全不该提的段落，提了任何东西都算误提
      if (want.length === 0) {
        for (const g of got) {
          stats.fp++
          console.warn(`[误提] ${item.from} → 该段无定义句，却提出「${g}」`)
        }
      }
    }

    const recall = stats.total ? stats.tp / stats.total : 1
    const precision =
      stats.tp + stats.fp > 0 ? stats.tp / (stats.tp + stats.fp) : 1
    console.log(
      `\n术语提取 · 标注集结果：命中 ${stats.tp} / 漏 ${stats.fn} / 误 ${stats.fp}` +
        `\n  召回率 ${(recall * 100).toFixed(1)}%　精确率 ${(precision * 100).toFixed(1)}%`,
    )

    // 现在先把门槛放在「不漏」和「不误」都要八成以上
    expect(recall).toBeGreaterThanOrEqual(0.8)
    expect(precision).toBeGreaterThanOrEqual(0.8)
  })

  it('标注集本身要自洽（应当提取的不能同时出现在禁止清单里）', () => {
    for (const item of ANNOTATED) {
      for (const w of item.should) {
        expect(item.shouldNot?.includes(w) ?? false).toBe(false)
      }
    }
  })
})
