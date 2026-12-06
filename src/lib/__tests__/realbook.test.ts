import { describe, expect, it } from 'vitest'
import { extractTerms } from '../terms'
import type { Library } from '../types'

/** 老板提供的真书文本：徐乐吾《子平真诠评注》节录（已去页码与换行） */
const REAL = `时上酉冲卯，损其有余，去其太过，却到好处。此国府主席林森之造。或云戊申时，然不论其为申为酉，用神同为取财损印，特借以阐明刑冲会合之理而已。论用神。原文：八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。财官印食，此用神之善而顺用之者也；煞伤劫刃，用神之不善而逆用之者也。当顺而顺，当逆而逆，配合得宜，皆为贵格。徐注：用神者，八字中所用之神也。神者，财、官、食、印、偏财、偏官、偏印、伤官、劫刃是也。八字中察其旺弱喜忌，或扶或抑，即以扶抑之神为用，故用神者，八字之枢纽也。所取用神未真，命无准理，故评命以取用神为第一要义。取用神之法，先求之于月令之神，月令者当旺之气也。如月令无可取用，乃于年日时之干支中求之。用虽别求，而其关键仍有月令。譬如月令禄劫印绶，日元盛旺，劫印不能用，则别求克之泄之。用虽不在月令，而别求之关键，则在月令也。若四柱克泄之神多，日元转弱，则月令劫印，依然可用。故云用神专求月令，以日元配月令地支，察其旺衰强弱而定用神也。原文：取用之法不一，约略归纳，可分为下列五种：（一）扶抑。日元强者抑之，日元弱者扶之，此以扶抑为用神也。月令之神太强则抑之，月令之神太弱则扶之，此以扶抑月令为用神也。（二）病药。以扶为喜，则以伤其扶者为病；以抑为喜，则以去其抑者为病。除其病神，即谓之药。此以病药取用神也。（三）调候。金水生于冬令，木火生于夏令，气候太寒太燥，以调和气候为急。此以调候为用神也。（四）专旺。四柱之气势，偏于一方其势不可逆，惟有顺其气势为用，或从或化。为我所喜，枭伤七煞，皆为吉神；犯我所忌，正官财印，同为恶物，不能执一而论，在乎配合得宜而已。`

const asLib = (text: string): Library => ({
  name: 'real',
  books: [{ name: '子平真诠评注' }],
  pages: [{ b: 0, p: 1, t: text }],
  skipped: 0,
  total: 1,
})

describe('真书验证：术语提取', () => {
  it('打印实际提取结果，人工核对', () => {
    const got = extractTerms(asLib(REAL), 60)
    console.log('\n=== 真书提取结果 ===')
    for (const t of got) {
      console.log(`  ${t.term}  →  ${t.def}`)
    }
    console.log(`共 ${got.length} 条\n`)
    expect(got.length).toBeGreaterThan(0)
  })

  it('应提取到的核心术语（人工标注）', () => {
    const got = extractTerms(asLib(REAL), 60).map((t) => t.term)
    // 人工判读：这段里明确被下定义的概念
    const mustHave = ['用神', '神', '月令']
    const missing = mustHave.filter((w) => !got.includes(w))
    if (missing.length) console.warn('[漏提]', missing.join('、'))
    expect(missing).toEqual([])
  })

  it('不该被当成定义对象（人工标注）', () => {
    const got = extractTerms(asLib(REAL), 60).map((t) => t.term)
    // 「此以扶抑为用神」是「拿 X 去当用神」，不是给 X 下定义
    const forbidden = ['扶抑', '病药', '专旺']
    const wrong = forbidden.filter((w) => got.includes(w))
    if (wrong.length) console.warn('[误提]', wrong.join('、'))
    expect(wrong).toEqual([])
  })
})
