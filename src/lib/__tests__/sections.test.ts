import { describe, expect, it } from 'vitest'
import { detectSections, headingOf } from '../sections'
import type { Page } from '../types'

describe('headingOf：什么算标题', () => {
  it('认「第X章」', () => {
    expect(headingOf('第五章 大运运势综判')).toBe('第五章 大运运势综判')
    expect(headingOf('第八章由六十干支看运途')).toBe('第八章由六十干支看运途')
  })

  it('认「一、」这类小节', () => {
    expect(headingOf('二：炎上格（全火局）')).toBe('二：炎上格（全火局）')
  })

  it('认无标点的短行（扫描书的章题常这样）', () => {
    expect(headingOf('五行干支刑冲和会')).toBe('五行干支刑冲和会')
  })

  it('排掉目录行（带页码或点线）', () => {
    expect(headingOf('第一章玄宗八字岁运真诀之源起 62')).toBeNull()
    expect(headingOf('第二章命理精要........... 63')).toBeNull()
  })

  it('排掉正文断行（有逗号/句号）', () => {
    expect(headingOf('可论贵，也不全合于格也。')).toBeNull()
    expect(headingOf('如果四柱没有亥字，而只有卯，这不过是木的本气。')).toBeNull()
  })

  it('排掉过长、过短、纯数字', () => {
    expect(headingOf('子息')).toBeNull()
    expect(headingOf('123')).toBeNull()
    expect(headingOf('这是一句很长很长很长很长很长很长很长很长很长很长的正文行')).toBeNull()
  })
})

/** 造一页：把若干行拼成文本 */
function page(b: number, p: number, lines: string[]): Page {
  return { b, p, t: lines.join('\n') }
}

describe('detectSections：切章', () => {
  it('按标题把一本书切成章，范围是「本章起到下一章前」', () => {
    const pages: Page[] = [
      page(0, 1, ['目录', '第一章总论 3', '第二章合会 8']),
      page(0, 3, ['第一章总论', '子平之法，先看月令，再看日主强弱，', '此为总纲。', '又及调候。']),
      page(0, 8, ['第二章合会', '三合者，申子辰合水局也。', '三会者，寅卯辰会东方木也。']),
    ]
    const secs = detectSections(pages, 20)
    expect(secs.map((s) => s.title)).toEqual(['第一章总论', '第二章合会'])
    expect(secs[0]).toMatchObject({ book: 0, from: 3, to: 3 })
    expect(secs[1]).toMatchObject({ from: 8, to: 8 })
    // 目录页的标题已排掉；字数只算本章页，不把下一章的首算进来
    expect(secs[0].chars).toBeGreaterThan(20)
  })

  it('页眉重复的标题不另起一章', () => {
    const pages: Page[] = [
      page(0, 1, ['五行干支刑冲和会', '五行者，金木水火土也，其相生相克有定序，', '学者当先记熟。']),
      page(0, 2, ['五行干支刑冲和会', '天干有十，甲乙丙丁戊己庚辛壬癸，', '地支十二。']),
      page(0, 3, ['三合与三会', '三合者，四正之合也，申子辰合水，', '寅午戌合火。']),
    ]
    const secs = detectSections(pages, 20)
    expect(secs.map((s) => s.title)).toEqual(['五行干支刑冲和会', '三合与三会'])
    // 第一章吃两页，而不是被页眉切碎
    expect(secs[0].from).toBe(1)
    expect(secs[0].to).toBe(2)
  })

  it('字太少（目录残留、单行）的段直接丢弃', () => {
    const pages: Page[] = [
      page(0, 1, ['第一章总论', '短']),
      page(0, 2, [
        '第二章合会',
        '三合者，申子辰合水局也，此为水局之正。寅午戌合火局，亦为正。',
        '亥卯未合木局，巳酉丑合金局，四局各有所主。',
        '三会者，寅卯辰会东方木，巳午未会南方火，申酉戌会西方金，亥子丑会北方水。',
      ]),
    ]
    const secs = detectSections(pages)
    expect(secs.map((s) => s.title)).toEqual(['第二章合会'])
  })

  it('多本书各自切，不会串', () => {
    const pages: Page[] = [
      page(0, 1, ['甲书第一章', '甲书正文一句，两句，三句。']),
      page(1, 1, ['乙书第一章', '乙书正文一句，两句，三句。']),
    ]
    const secs = detectSections(pages, 10)
    expect(secs.map((s) => s.book)).toEqual([0, 1])
  })
})
