<script lang="ts">
  import { onDestroy } from 'svelte'
  import { app } from '../state.svelte'

  let {
    onClose,
    onSearchTerm,
  }: { onClose?: () => void; onSearchTerm?: (term: string) => void } = $props()

  // =========================================================================
  // 1. CORE DATA (Verified Ziping Bazi & Liang Xiangrun System)
  // =========================================================================
  type ElKey = 'wood' | 'fire' | 'earth' | 'metal' | 'water'
  const ELEMENTS: Record<ElKey, { name: string; py: string; color: string; bgLight: string; bgDark: string }> = {
    wood:  { name: '木', py: 'mù',   color: '#2f855a', bgLight: '#e6f4ec', bgDark: '#1c2f25' },
    fire:  { name: '火', py: 'huǒ',  color: '#c53d2f', bgLight: '#fbe9e7', bgDark: '#361f1d' },
    earth: { name: '土', py: 'tǔ',   color: '#b07a24', bgLight: '#f8efdc', bgDark: '#32291a' },
    metal: { name: '金', py: 'jīn',  color: '#627a91', bgLight: '#e9eff4', bgDark: '#212931' },
    water: { name: '水', py: 'shuǐ', color: '#2b6cb0', bgLight: '#e5effa', bgDark: '#1b2838' },
  }

  function elBg(el: ElKey): string {
    return app.light ? ELEMENTS[el].bgLight : ELEMENTS[el].bgDark
  }

  interface StemDef {
    id: number; char: string; py: string; el: ElKey; yy: string; dir: string; image: string
    compassSouth: [number, number]; circle: [number, number]; compassNorth: [number, number]
  }

  interface BranchDef {
    id: number; char: string; py: string; el: ElKey; role: string; month: string; zodiac: string
    palm: [number, number]; finger: string; wheelSouth: [number, number]; wheelNorth: [number, number]
  }

  const WHEEL_CX = 260, WHEEL_CY = 260, WHEEL_R = 186, STEM_R = 180

  const STEMS: StemDef[] = [
    { id: 0, char: '甲', py: 'jiǎ',  el: 'wood',  yy: '阳', dir: '东', image: '大树', compassSouth: [88, 192] },
    { id: 1, char: '乙', py: 'yǐ',   el: 'wood',  yy: '阴', dir: '东', image: '花草', compassSouth: [88, 328] },
    { id: 2, char: '丙', py: 'bǐng', el: 'fire',  yy: '阳', dir: '南', image: '太阳', compassSouth: [192, 88] },
    { id: 3, char: '丁', py: 'dīng', el: 'fire',  yy: '阴', dir: '南', image: '灯烛', compassSouth: [328, 88] },
    { id: 4, char: '戊', py: 'wù',   el: 'earth', yy: '阳', dir: '中', image: '高山', compassSouth: [232, 294] },
    { id: 5, char: '己', py: 'jǐ',   el: 'earth', yy: '阴', dir: '中', image: '田园', compassSouth: [288, 294] },
    { id: 6, char: '庚', py: 'gēng', el: 'metal', yy: '阳', dir: '西', image: '刀剑', compassSouth: [432, 192] },
    { id: 7, char: '辛', py: 'xīn',  el: 'metal', yy: '阴', dir: '西', image: '珠玉', compassSouth: [432, 328] },
    { id: 8, char: '壬', py: 'rén',  el: 'water', yy: '阳', dir: '北', image: '江河', compassSouth: [192, 432] },
    { id: 9, char: '癸', py: 'guǐ',  el: 'water', yy: '阴', dir: '北', image: '雨露', compassSouth: [328, 432] },
  ].map((s, i) => {
    const deg = -162 + i * 36
    const rad = (deg * Math.PI) / 180
    const circle: [number, number] = [
      +(WHEEL_CX + STEM_R * Math.cos(rad)).toFixed(1),
      +(WHEEL_CY + STEM_R * Math.sin(rad)).toFixed(1),
    ]
    const compassNorth: [number, number] =
      s.id === 4 || s.id === 5
        ? [...s.compassSouth] as [number, number]
        : [520 - s.compassSouth[0], 520 - s.compassSouth[1]]
    return { ...s, el: s.el as ElKey, compassSouth: s.compassSouth as [number, number], circle, compassNorth }
  })

  const BRANCHES: BranchDef[] = [
    { id: 0,  char: '子', py: 'zǐ',   el: 'water', role: '四旺', month: '冬·11月', zodiac: '鼠', palm: [297, 364], finger: '无名指根' },
    { id: 1,  char: '丑', py: 'chǒu', el: 'earth', role: '四库', month: '冬·12月', zodiac: '牛', palm: [223, 364], finger: '中指根' },
    { id: 2,  char: '寅', py: 'yín',  el: 'wood',  role: '四生', month: '春·正月', zodiac: '虎', palm: [150, 364], finger: '食指根' },
    { id: 3,  char: '卯', py: 'mǎo',  el: 'wood',  role: '四旺', month: '春·2月',  zodiac: '兔', palm: [150, 282], finger: '食指下节' },
    { id: 4,  char: '辰', py: 'chén', el: 'earth', role: '四库', month: '春·3月',  zodiac: '龙', palm: [150, 200], finger: '食指上节' },
    { id: 5,  char: '巳', py: 'sì',   el: 'fire',  role: '四生', month: '夏·4月',  zodiac: '蛇', palm: [150, 118], finger: '食指尖' },
    { id: 6,  char: '午', py: 'wǔ',   el: 'fire',  role: '四旺', month: '夏·5月',  zodiac: '马', palm: [223, 118], finger: '中指尖' },
    { id: 7,  char: '未', py: 'wèi',  el: 'earth', role: '四库', month: '夏·6月',  zodiac: '羊', palm: [297, 118], finger: '无名指尖' },
    { id: 8,  char: '申', py: 'shēn', el: 'metal', role: '四生', month: '秋·7月',  zodiac: '猴', palm: [370, 118], finger: '小指尖' },
    { id: 9,  char: '酉', py: 'yǒu',  el: 'metal', role: '四旺', month: '秋·8月',  zodiac: '鸡', palm: [370, 200], finger: '小指上节' },
    { id: 10, char: '戌', py: 'xū',   el: 'earth', role: '四库', month: '秋·9月',  zodiac: '狗', palm: [370, 282], finger: '小指下节' },
    { id: 11, char: '亥', py: 'hài',  el: 'water', role: '四生', month: '冬·10月', zodiac: '猪', palm: [370, 364], finger: '小指根' },
  ].map((b, i) => {
    const deg = 75 + i * 30
    const rad = (deg * Math.PI) / 180
    const wheelSouth: [number, number] = [
      +(WHEEL_CX + WHEEL_R * Math.cos(rad)).toFixed(1),
      +(WHEEL_CY + WHEEL_R * Math.sin(rad)).toFixed(1),
    ]
    const wheelNorth: [number, number] = [
      +(520 - wheelSouth[0]).toFixed(1),
      +(520 - wheelSouth[1]).toFixed(1),
    ]
    return { ...b, el: b.el as ElKey, palm: b.palm as [number, number], wheelSouth, wheelNorth }
  })

  interface MnemonicItem {
    id: string
    name: string
    py: string
    tag: string
    searchTerm: string
    centerSub: string
    steps: string[]
    liang: string
    nodes?: number[]
    branches?: number[]
    resultEl?: ElKey
    allPairs?: any[]
    allArcs?: Array<{ branches: number[]; el: ElKey }>
    centerNodes?: number[]
    xingType?: 'mutual' | 'cycle' | 'self'
    leftovers?: number[]
  }

  interface ModuleDef {
    kind: 'stem' | 'branch'
    title: string
    py: string
    accent: string
    rhyme: string
    summary: string
    items: MnemonicItem[]
  }

  type LearnTab = 'tg_he' | 'tg_chong' | 'chong' | 'liuhe' | 'sanhe' | 'sanhui' | 'xing'
  type TabKey = LearnTab | 'explore' | 'quiz'

  const MODULES: Record<LearnTab, ModuleDef> = {
    tg_he: {
      kind: 'stem',
      title: '天干五合',
      py: 'Tiāngān Wǔ Hé',
      accent: '#c77d1a',
      rhyme: '口诀：隔五正对面（甲己、乙庚、丙辛、丁壬、戊癸），合化顺着五行相生：土 → 金 → 水 → 木 → 火！',
      summary: '十天干一阳一阴排成圆环，走半圈是 5 步（单数），阳遇阴正好异性相吸成「五合」；合化五行按土生金、金生水、水生木、木生火循环。',
      items: [
        {
          id: 'tghe-jiaji', name: '甲己合土', py: 'jiǎ jǐ hé tǔ', tag: '中正之合', searchTerm: '甲己',
          resultEl: 'earth', nodes: [0, 5], centerSub: '第1对 · 阳木合阴土 → 土',
          steps: [
            '位置记忆：甲(1) 正对 己(6)，隔 5 位成 180° 直线。',
            '合化记忆：大树（甲木）扎根田园（己土），合化为「土」——相生链的起点！',
            '古典雅称：「中正之合」，象征讲究规矩、信义与分寸。',
          ],
          liang: '天干五合实战中「合绊」远多于「真化」；须月令土旺且无木破局才论真化土，平时多论互相牵制减力。',
        },
        {
          id: 'tghe-yigeng', name: '乙庚合金', py: 'yǐ gēng hé jīn', tag: '仁义之合', searchTerm: '乙庚',
          resultEl: 'metal', nodes: [1, 6], centerSub: '第2对 · 土生金 → 合金',
          steps: [
            '位置记忆：乙(2) 正对 庚(7)，顺时针转一格。',
            '合化记忆：上一组是「土」，土生【金】→ 乙庚合化为「金」！',
            '形象记忆：花草（乙木）柔顺归服于刀剑刚金（庚金）。',
          ],
          liang: '乙庚合又称「仁义之合」；若原局金强木弱，乙木常被庚金克合牵制，难以再发挥生火疏土之力。',
        },
        {
          id: 'tghe-bingxin', name: '丙辛合水', py: 'bǐng xīn hé shuǐ', tag: '威制之合', searchTerm: '丙辛',
          resultEl: 'water', nodes: [2, 7], centerSub: '第3对 · 金生水 → 合水',
          steps: [
            '位置记忆：丙(3) 正对 辛(8)，在圆环正上与正下。',
            '合化记忆：上一组是「金」，金生【水】→ 丙辛合化为「水」！',
            '形象记忆：太阳烈火（丙）融化珠玉寒金（辛），熔金化液。',
          ],
          liang: '梁湘润《调候用神》特别提醒：冬月八字最怕「丙火调候被辛金合绊」，暖局之力会大打折扣。',
        },
        {
          id: 'tghe-dingren', name: '丁壬合木', py: 'dīng rén hé mù', tag: '仁寿之合', searchTerm: '丁壬',
          resultEl: 'wood', nodes: [3, 8], centerSub: '第4对 · 水生木 → 合木',
          steps: [
            '位置记忆：丁(4) 正对 壬(9)，隔五直线。',
            '合化记忆：上一组是「水」，水生【木】→ 丁壬合化为「木」！',
            '口诀串联：土 → 金 → 水 → 【木】，顺着相生就能背出来。',
          ],
          liang: '实战须看原局旺衰：水太旺时丁火容易被合灭，春月木旺则真能引动木气。',
        },
        {
          id: 'tghe-wugui', name: '戊癸合火', py: 'wù guǐ hé huǒ', tag: '无情之合', searchTerm: '戊癸',
          resultEl: 'fire', nodes: [4, 9], centerSub: '第5对 · 木生火 → 合火',
          steps: [
            '位置记忆：戊(5) 正对 癸(10)，最后一对隔五直线。',
            '合化记忆：上一组是「木」，木生【火】→ 戊癸合化为「火」！',
            '闭环验证：火又生回第一组的「土」（甲己土），完美闭环！',
          ],
          liang: '戊为老阳厚土、癸为阴柔雨露；若八字急需癸水润局，见戊土贴身合癸，易致燥热缺润。',
        },
        {
          id: 'tghe-all', name: '五合全景环', py: 'wǔhé quánjǐng', tag: '全部5对', searchTerm: '天干五合',
          nodes: [0,1,2,3,4,5,6,7,8,9],
          allPairs: [
            { pair: [0,5], el: 'earth', label: '甲己土' },
            { pair: [1,6], el: 'metal', label: '乙庚金' },
            { pair: [2,7], el: 'water', label: '丙辛水' },
            { pair: [3,8], el: 'wood',  label: '丁壬木' },
            { pair: [4,9], el: 'fire',  label: '戊癸火' },
          ],
          centerSub: '土→金→水→木→火 · 五行相生',
          steps: [
            '只背第一对「甲己合土」，后面顺数：甲乙丙丁戊 配 己庚辛壬癸！',
            '合化顺序按五行相生：土生金 → 金生水 → 水生木 → 木生火。',
            '两阳争一阴（如两甲合己）称「争合 / 妒合」。',
          ],
          liang: '天干合重在「贴近（相邻两柱）」，隔柱遥合力量极轻；岁运来合原局用神时，常主事务被牵绊或转向。',
        },
      ],
    },

    tg_chong: {
      kind: 'stem',
      title: '天干四冲（同性相克）',
      py: 'Tiāngān Sì Chōng',
      accent: '#b83227',
      rhyme: '口诀：东木对西金（甲庚、乙辛），南火对北水（丙壬、丁癸），中央戊己不冲！',
      summary: '无论是天干还是地支，「冲」永远是隔 6 位（同性相斥）。按五方看天干四冲最直觉：东西两横、南北两竖，戊己土安居中央不冲。',
      items: [
        {
          id: 'tgch-jiageng', name: '甲庚冲', py: 'jiǎ gēng chōng', tag: '阳冲 · 东西', searchTerm: '甲庚',
          nodes: [0, 6], centerSub: '东阳木 ↔ 西阳金 · 斧劈大树',
          steps: [
            '方位画面：东方大树（甲木）正对西方斧剑（庚金），一横直撞。',
            '同性规则：阳金克阳木（七杀直克），冲击感最直接。',
            '好坏辩证：强木得庚金劈砍反成栋梁（「庚金劈甲引丁」）。',
          ],
          liang: '甲庚贴身冲克颇具爆发力；若中间有壬癸水通关（金生水、水生木）或丙丁火制庚，冲克可化为用。',
        },
        {
          id: 'tgch-yixin', name: '乙辛冲', py: 'yǐ xīn chōng', tag: '阴冲 · 东西', searchTerm: '乙辛',
          nodes: [1, 7], centerSub: '东阴木 ↔ 西阴金 · 剪刀修花',
          steps: [
            '方位画面：东方花草（乙木）正对西方锋利小剪（辛金），第二条横线。',
            '同性规则：阴金克阴木，细腻而尖锐。',
            '对比记忆：阳对阳（甲庚），阴对阴（乙辛），都是东西金木战。',
          ],
          liang: '乙木柔草较怕辛金贴身直克，若见壬水泄金生木或丁火制辛，则能化解其伤。',
        },
        {
          id: 'tgch-bingren', name: '丙壬冲', py: 'bǐng rén chōng', tag: '阳冲 · 南北', searchTerm: '丙壬',
          nodes: [2, 8], centerSub: '南阳火 ↔ 北阳水 · 江河映日',
          steps: [
            '方位画面：南方太阳（丙火）正对北方江河（壬水），一条竖线直冲。',
            '同性规则：阳水克阳火，水火正面交锋，声势浩大。',
            '格局妙用：旺水得丙火辉映，反有「江河映日」之贵象。',
          ],
          liang: '梁湘润极看重丙壬并见：强壬见丙可暖局，但弱丙无根遇旺壬直冲，则如黑云蔽日。',
        },
        {
          id: 'tgch-dinggui', name: '丁癸冲', py: 'dīng guǐ chōng', tag: '阴冲 · 南北', searchTerm: '丁癸',
          nodes: [3, 9], centerSub: '南阴火 ↔ 北阴水 · 雨露灭烛',
          steps: [
            '方位画面：南方烛火（丁火）正对北方冷雨（癸水），第二条竖线。',
            '同性规则：阴水克阴火，细雨浇灭灯火。',
            '配对速记：南北两竖 = 丙壬（阳）、丁癸（阴）。',
          ],
          liang: '丁火灯烛最怕癸水贴身浇灭，若原局有甲木通关或戊土合癸，往往能转危为安。',
        },
        {
          id: 'tgch-all', name: '四冲全景（土居中）', py: 'sìchōng quánjǐng', tag: '全部4组', searchTerm: '天干相冲',
          nodes: [0,1,2,3,6,7,8,9], centerNodes: [4, 5],
          allPairs: [[0,6],[1,7],[2,8],[3,9]],
          centerSub: '两横两竖 · 戊己安居中央',
          steps: [
            '五方方位图里，天干四冲是一个工整的「井」字！',
            '两横（金木）：甲庚、乙辛；两竖（水火）：丙壬、丁癸。',
            '戊己土居中央，没有「戊己冲」，所以天干只讲「四冲」。',
          ],
          liang: '天干四冲即「隔六位同性相克」（甲1对庚7、乙2对辛8、丙3对壬9、丁4对癸10），记住「隔五合、隔六冲」永不混！',
        },
      ],
    },

    chong: {
      kind: 'branch',
      title: '地支六冲',
      py: 'Dìzhī Liù Chōng',
      accent: '#c53d2f',
      rhyme: '口诀：隔六正对面，直线穿圆心！四旺冲、四生冲、四库冲，各成两对。',
      summary: '十二地支走半圈正好是 6 步（双数），同性相斥且方位完全相反，形成 6 条穿过圆心的 180° 直径。',
      items: [
        {
          id: 'chong-ziwu', name: '子午冲', py: 'zǐ wǔ chōng', tag: '四旺冲', searchTerm: '子午冲',
          branches: [0, 6], centerSub: '南北正冲 · 水火相激',
          steps: [
            '位置记忆：子在正北，午在正南，一条竖直穿心线。',
            '五行关系：纯水对纯火，水火不容，冲突最直接。',
            '中文词汇：冲（chōng）= 对撞、冲击；四旺代表专气。',
          ],
          liang: '子午卯酉为「四正/四旺之冲」，气专而猛；若旁有丑合子或未合午，可论「贪合减冲」。',
        },
        {
          id: 'chong-maoyou', name: '卯酉冲', py: 'mǎo yǒu chōng', tag: '四旺冲', searchTerm: '卯酉冲',
          branches: [3, 9], centerSub: '东西正冲 · 金木相战',
          steps: [
            '位置记忆：卯在正东，酉在正西，春木对秋金。',
            '五行关系：酉金克卯木，宛如剪刀修枝，金木相战。',
            '掌诀记忆：食指下节（卯）斜对小指上节（酉）。',
          ],
          liang: '卯酉冲属四正之冲，须看原局木强还是金强；木过旺得酉冲反成雕琢之功，不可一概言凶。',
        },
        {
          id: 'chong-yinshen', name: '寅申冲', py: 'yín shēn chōng', tag: '四生(驿马)冲', searchTerm: '寅申冲',
          branches: [2, 8], centerSub: '东北西南 · 驿马奔动',
          steps: [
            '位置记忆：寅与申正好是一条斜穿圆心的大对角线。',
            '五行关系：申金克寅木，两者都是「四长生（驿马）」，主走动变化。',
            '关联提示：寅申既相冲，又同属「寅巳申三刑」。',
          ],
          liang: '寅申巳亥为「四生（驿马）冲」，多主奔波迁移、环境变动，因内藏天干多，影响层面更复杂。',
        },
        {
          id: 'chong-sihai', name: '巳亥冲', py: 'sì hài chōng', tag: '四生(驿马)冲', searchTerm: '巳亥冲',
          branches: [5, 11], centerSub: '东南西北 · 水火驿马',
          steps: [
            '位置记忆：巳与亥组成另一条大对角线，与寅申拼成大「✕」。',
            '五行关系：亥水克巳火，同样是四驿马相冲。',
            '掌诀记忆：食指尖（巳）正对小指根（亥）。',
          ],
          liang: '巳亥藏干繁杂（巳藏丙戊庚、亥藏壬甲），须结合月令旺衰辨水灭火还是火熬干水。',
        },
        {
          id: 'chong-chenxu', name: '辰戌冲', py: 'chén xū chōng', tag: '四库冲', searchTerm: '辰戌冲',
          branches: [4, 10], centerSub: '水库火库 · 冲开墓库',
          steps: [
            '位置记忆：辰（食指上节）斜对 戌（小指下节），穿心相对。',
            '五行关系：辰、戌都是阳土，同类相撞称「四库冲 / 朋冲」。',
            '藏干奥秘：辰为水库、戌为火库，相冲震动库中余气。',
          ],
          liang: '四库相冲「土越冲越动」，喜土则动而得用，但库中余气藏干往往互相克损。',
        },
        {
          id: 'chong-chouwei', name: '丑未冲', py: 'chǒu wèi chōng', tag: '四库冲', searchTerm: '丑未冲',
          branches: [1, 7], centerSub: '金库木库 · 寒燥相激',
          steps: [
            '位置记忆：丑（中指根）正对 未（无名指尖）。',
            '五行关系：丑是湿寒阴土（金库），未是燥热阴土（木库），一寒一燥。',
            '关联提示：丑未同时也是「丑戌未三刑」的一组。',
          ],
          liang: '丑未冲乃寒湿与燥热交锋，过寒得未冲丑可暖局，过燥得丑冲未可润局，重在调候喜忌。',
        },
        {
          id: 'chong-all', name: '六冲全景', py: 'quánjǐng', tag: '全部6条', searchTerm: '六冲',
          branches: [0,1,2,3,4,5,6,7,8,9,10,11],
          allPairs: [[0,6],[3,9],[2,8],[5,11],[4,10],[1,7]],
          centerSub: '六条直径 · 完美中心对称',
          steps: [
            '6 对六冲就是 6 条穿过圆心的直径！',
            '分三组记：四旺（子午、卯酉）+ 四生驿马（寅申、巳亥）+ 四库（辰戌、丑未）。',
            '无论「上南下北」还是「上北下南」，正对面永远是六冲。',
          ],
          liang: '熟背六冲是看大运流年「冲提纲、冲日支」的第一步，建议切到左手掌诀图闭眼点一遍。',
        },
      ],
    },

    liuhe: {
      kind: 'branch',
      title: '地支六合',
      py: 'Dìzhī Liù Hé',
      accent: '#b57c1e',
      rhyme: '口诀：圆盘掌诀摆端正，从上到下「六条水平线」，左右拉手就是六合！',
      summary: '按传统十二宫排列，六合刚好是 6 条完美的水平平行线：午未 → 巳申 → 辰酉 → 卯戌 → 寅亥 → 子丑。',
      items: [
        {
          id: 'he-wuwei', name: '午未合土', py: 'wǔ wèi hé tǔ', tag: '午未横线', searchTerm: '午未',
          resultEl: 'earth', branches: [6, 7], centerSub: '日月合明 · 烈阳化土',
          steps: [
            '位置记忆：中指尖（午）拉手无名指尖（未），最外侧一横！',
            '五行助记：午火生未土，盛夏烈阳把大地晒厚实，合化为土（亦带火气）。',
            '中文词汇：合（hé）= 牵手结合；合绊（hé bàn）= 互相牵制。',
          ],
          liang: '午未为「日月合」，火土相生关系亲密；实断时既看合土之象，也不忘午火本气极旺。',
        },
        {
          id: 'he-sishen', name: '巳申合水', py: 'sì shēn hé shuǐ', tag: '巳申横线', searchTerm: '巳申',
          resultEl: 'water', branches: [5, 8], centerSub: '顶角横连 · 刑合交织',
          steps: [
            '位置记忆：食指尖（巳）横连小指尖（申），水平拉手！',
            '五行助记：巳火炼申金，熔金化液（且申为水之长生），故合化水。',
            '特别注意：巳申既「六合」又在「寅巳申三刑」里，刑合并见！',
          ],
          liang: '巳申合最需细辨：原局水旺则真合化水，若火旺无水则反论火克金、合中有克。',
        },
        {
          id: 'he-chenyou', name: '辰酉合金', py: 'chén yǒu hé jīn', tag: '辰酉横线', searchTerm: '辰酉',
          resultEl: 'metal', branches: [4, 9], centerSub: '中线横连 · 湿土生金',
          steps: [
            '位置记忆：食指上节（辰）横连小指上节（酉），水平对齐！',
            '五行助记：辰是湿土，最能生养酉金，土生金极有情。',
            '顺口溜：辰酉相合，土生金旺。',
          ],
          liang: '辰酉合属「相生之合」，融洽度高；但若原局忌金，辰生合酉反会助长忌神。',
        },
        {
          id: 'he-maoxu', name: '卯戌合火', py: 'mǎo xū hé huǒ', tag: '卯戌横线', searchTerm: '卯戌',
          resultEl: 'fire', branches: [3, 10], centerSub: '中线横连 · 柴入火库',
          steps: [
            '位置记忆：食指下节（卯）横连小指下节（戌），水平成双！',
            '五行助记：卯木干柴投入戌「火库」，一拍即合化为火。',
            '直观画面：木柴飞入火炉，燃起火焰。',
          ],
          liang: '卯戌合若天干透丙丁火，合火更显；若无火引化而土金偏重，则卯木反受戌中辛金暗克。',
        },
        {
          id: 'he-yinhai', name: '寅亥合木', py: 'yín hài hé mù', tag: '寅亥横线', searchTerm: '寅亥',
          resultEl: 'wood', branches: [2, 11], centerSub: '底角横连 · 水润苍木',
          steps: [
            '位置记忆：食指根（寅）横连小指根（亥），水平成双！',
            '五行助记：亥水浇灌寅木，水生木旺，合化为木。',
            '记忆窍门：典型的「生合」，非常好记！',
          ],
          liang: '寅亥合虽为水生木，但也暗含「亥水克寅中丙火」的细节，靠寅中丙火调候时须留意。',
        },
        {
          id: 'he-zichou', name: '子丑合土', py: 'zǐ chǒu hé tǔ', tag: '子丑横线', searchTerm: '子丑',
          resultEl: 'earth', branches: [0, 1], centerSub: '寒冬泥合 · 冻土绊水',
          steps: [
            '位置记忆：无名指根（子）拉手中指根（丑），底排水平线！',
            '五行助记：冬天水流遇寒土冻结粘合，称「子丑合土」。',
            '合绊印象：泥水混在一起不易流动，常主牵绊变慢。',
          ],
          liang: '子丑合为「克合」（丑土克子水），多数时候按「合绊减水势」来论，非土极旺不轻易论化。',
        },
        {
          id: 'he-all', name: '六合阶梯全景', py: 'quánjǐng', tag: '全部6横', searchTerm: '六合',
          branches: [0,1,2,3,4,5,6,7,8,9,10,11],
          allPairs: [
            { pair: [6, 7], el: 'earth', label: '午未土' },
            { pair: [5, 8], el: 'water', label: '巳申水' },
            { pair: [4, 9], el: 'metal', label: '辰酉金' },
            { pair: [3, 10], el: 'fire', label: '卯戌火' },
            { pair: [2, 11], el: 'wood', label: '寅亥木' },
            { pair: [0, 1], el: 'earth', label: '子丑土' },
          ],
          centerSub: '六条水平阶梯 · 永不遗忘',
          steps: [
            '最强视觉记忆：6 条水平平行线，像梯子一样整整齐齐！',
            '合化速背：子丑土、寅亥木、卯戌火、辰酉金、巳申水、午未土。',
            '切到「左手掌诀图」：左右手指同一高度就是六合。',
          ],
          liang: '记熟六合之后，看八字扫一眼地支就能立刻看出谁在「合绊」谁、谁能「贪合解冲」。',
        },
      ],
    },

    sanhe: {
      kind: 'branch',
      title: '地支三合局',
      py: 'Dìzhī Sān Hé Jú',
      accent: '#2a7f62',
      rhyme: '口诀：每跳四格画「等边三角形」—— 长生（出生）→ 帝旺/中神（核心队长）→ 墓库（仓库）！',
      summary: '三合代表一种五行的一生三阶段：出生（长生）→ 巅峰主角（帝旺/中神）→ 收藏仓库（墓库）。记住中神（子水、卯木、午火、酉金），退4格是长生，进4格是墓库！',
      items: [
        {
          id: 'sanhe-water', name: '申子辰 · 水局', py: 'shēn zǐ chén · shuǐ jú', tag: '水局', searchTerm: '申子辰',
          resultEl: 'water', branches: [8, 0, 4], centerSub: '生(申) → 旺(子) → 库(辰)',
          steps: [
            '第1步【长生·申】：水刚刚出生（金生水，申金是水源发源地）。',
            '第2步【帝旺·子】：顺跳4格到子，「中神」决定全队姓水！',
            '第3步【墓库·辰】：再顺跳4格到辰，辰是水库，水流归湖。',
          ],
          liang: '申子半合（生地半合，力大）、子辰半合（墓地半合，力次之）；缺中神只见「申辰」叫暗拱，力弱得多。',
        },
        {
          id: 'sanhe-wood', name: '亥卯未 · 木局', py: 'hài mǎo wèi · mù jú', tag: '木局', searchTerm: '亥卯未',
          resultEl: 'wood', branches: [11, 3, 7], centerSub: '生(亥) → 旺(卯) → 库(未)',
          steps: [
            '第1步【长生·亥】：木刚刚出生（水生木，种子发芽）。',
            '第2步【帝旺·卯】：顺跳4格到卯，春木巅峰「中神」定局为木！',
            '第3步【墓库·未】：再顺跳4格到未，未是木库，枝叶归藏。',
          ],
          liang: '三合能否成化，重在中神卯木是否透干或当令；亥卯半合木气最纯，亥未缺卯仅算拱木。',
        },
        {
          id: 'sanhe-fire', name: '寅午戌 · 火局', py: 'yín wǔ xū · huǒ jú', tag: '火局', searchTerm: '寅午戌',
          resultEl: 'fire', branches: [2, 6, 10], centerSub: '生(寅) → 旺(午) → 库(戌)',
          steps: [
            '第1步【长生·寅】：火刚刚出生（寅木柴薪点起火苗）。',
            '第2步【帝旺·午】：顺跳4格到午，正午烈日「中神」定局为火！',
            '第3步【墓库·戌】：再顺跳4格到戌，戌是火库，余烬收归炉膛。',
          ],
          liang: '寅午戌火局炎燥力强；八字原局有寅午，逢戌运或戌年常引发强烈火局效应。',
        },
        {
          id: 'sanhe-metal', name: '巳酉丑 · 金局', py: 'sì yǒu chǒu · jīn jú', tag: '金局', searchTerm: '巳酉丑',
          resultEl: 'metal', branches: [5, 9, 1], centerSub: '生(巳) → 旺(酉) → 库(丑)',
          steps: [
            '第1步【长生·巳】：金刚刚出生（矿石经巳火冶炼而生精金）。',
            '第2步【帝旺·酉】：顺跳4格到酉，秋金肃杀「中神」定局为金！',
            '第3步【墓库·丑】：再顺跳4格到丑，丑是金库，宝剑入库。',
          ],
          liang: '巳火本克金，遇酉丑则火从金势；但若局中火太盛无湿土，巳仍保有克金之性。',
        },
      ],
    },

    sanhui: {
      kind: 'branch',
      title: '地支三会方局',
      py: 'Dìzhī Sān Huì Fāngjú',
      accent: '#235fa4',
      rhyme: '口诀：春夏秋冬，紧挨着的三兄弟！寅卯辰木、巳午未火、申酉戌金、亥子丑水。',
      summary: '三会又称「方局」，是同一个季节里连续三个月份抱成一团。在圆盘上是一段连续发光的大圆弧，力量为地支合力之冠！',
      items: [
        {
          id: 'hui-east', name: '寅卯辰 · 东方木', py: 'yín mǎo chén · dōngfāng mù', tag: '春季·东方', searchTerm: '寅卯辰',
          resultEl: 'wood', branches: [2, 3, 4], centerSub: '正二三月 · 春木连气',
          steps: [
            '季节记忆：正月寅、二月卯、三月辰，整整一个春天。',
            '掌诀位置：左手「食指」从下往上连续三节！',
            '记忆逻辑：从寅开始每 3 个切一刀就是四季。',
          ],
          liang: '三会方局力量大于三合局；但三会必须三字全见，两字不叫半会。',
        },
        {
          id: 'hui-south', name: '巳午未 · 南方火', py: 'sì wǔ wèi · nánfāng huǒ', tag: '夏季·南方', searchTerm: '巳午未',
          resultEl: 'fire', branches: [5, 6, 7], centerSub: '四五六月 · 夏火炎炎',
          steps: [
            '季节记忆：四月巳、五月午、六月未，整整一个夏天。',
            '掌诀位置：左手「食指尖、中指尖、无名指尖」连成一片！',
            '五行印象：从初夏暖风到盛夏酷暑，火气节节攀升。',
          ],
          liang: '巳午未三会南方火势浩大，若局中无水调候润局，往往偏于燥烈。',
        },
        {
          id: 'hui-west', name: '申酉戌 · 西方金', py: 'shēn yǒu xū · xīfāng jīn', tag: '秋季·西方', searchTerm: '申酉戌',
          resultEl: 'metal', branches: [8, 9, 10], centerSub: '七八九月 · 秋金肃杀',
          steps: [
            '季节记忆：七月申、八月酉、九月戌，整整一个秋天。',
            '掌诀位置：左手「小指」从上往下连续三节！',
            '对称巧记：食指一排是春木（寅卯辰），小指一排是秋金（申酉戌）。',
          ],
          liang: '申酉戌会金专旺，弱木遇之受克甚重，须看火制金或水化金。',
        },
        {
          id: 'hui-north', name: '亥子丑 · 北方水', py: 'hài zǐ chǒu · běifāng shuǐ', tag: '冬季·北方', searchTerm: '亥子丑',
          resultEl: 'water', branches: [11, 0, 1], centerSub: '十冬腊月 · 冬水奔流',
          steps: [
            '季节记忆：十月亥、十一月子、十二月丑，整整一个冬天。',
            '掌诀位置：左手「小指根、无名指根、中指根」连成一片！',
            '四季闭环：木 → 火 → 金 → 水，每季最后一字（辰未戌丑）全为土。',
          ],
          liang: '冬水成方寒湿极盛，梁氏《调候用神》多喜丙火暖局、戊土堤防。',
        },
        {
          id: 'hui-all', name: '四季三会全景', py: 'sìjì quánjǐng', tag: '全部4季', searchTerm: '三会',
          branches: [0,1,2,3,4,5,6,7,8,9,10,11],
          allArcs: [
            { branches: [2,3,4], el: 'wood' },
            { branches: [5,6,7], el: 'fire' },
            { branches: [8,9,10], el: 'metal' },
            { branches: [11,0,1], el: 'water' },
          ],
          centerSub: '东南西北 · 四段连弧',
          steps: [
            '从「寅（正月）」起顺时针每 3 个切一段！',
            '春木 → 夏火 → 秋金 → 冬水，正好分出 4 个 90° 扇区。',
            '每季末字（辰、未、戌、丑）都是土（四季墓库）。',
          ],
          liang: '三会最怕被冲破或少一字；三字齐全声势夺人，居地支合力之冠。',
        },
      ],
    },

    xing: {
      kind: 'branch',
      title: '地支相刑（3×4 闭环秘诀）',
      py: 'Dìzhī Xiāng Xíng',
      accent: '#7b3f8c',
      rhyme: '秘诀：四生留亥（寅巳申）、四库留辰（丑戌未）、四旺留午酉（子卯）—— 落单的【辰午酉亥】全去自刑！',
      summary: '把 12 地支按【四生、四库、四旺】分成 3 组（每组 4 字），每组拆出相刑，落单的 4 个字正好凑齐「辰午酉亥」四大自刑！',
      items: [
        {
          id: 'xing-wuli', name: '子卯相刑', py: 'zǐ mǎo xiāng xíng', tag: '无礼之刑', searchTerm: '子卯',
          xingType: 'mutual', leftovers: [6, 9], branches: [0, 3], centerSub: '四旺分家 · 子⇄卯互刑',
          steps: [
            '分组来源：来自【四旺】子、卯、午、酉（共 4 字）。',
            '怎么记：子与卯成 90° 互相拉扯，剩下的「午、酉」归入自刑！',
            '形象理解：水生木本是母子相亲，却失礼互争，称「无礼之刑」。',
          ],
          liang: '子卯刑常应于人际分寸与情绪纠葛；若原局木枯急需水润，不可单凭「刑」字断凶。',
        },
        {
          id: 'xing-wuen', name: '寅巳申三刑', py: 'yín sì shēn sān xíng', tag: '无恩之刑', searchTerm: '寅巳申',
          xingType: 'cycle', leftovers: [11], branches: [2, 5, 8], centerSub: '四生分家 · 顺时针直角三角',
          steps: [
            '分组来源：来自【四生（四驿马）】寅、巳、申、亥（共 4 字）。',
            '几何动画：顺时针连跳 90°：寅 → 巳 → 申 → 寅！落单的「亥」归入自刑！',
            '形象理解：寅生巳、巳克申、申冲寅，恩怨交加，称「无恩之刑」。',
          ],
          liang: '三字全见力重；若仅见两字，须按实际五行生克与旺衰细推，力轻于全刑。',
        },
        {
          id: 'xing-shishi', name: '丑戌未三刑', py: 'chǒu xū wèi sān xíng', tag: '恃势之刑', searchTerm: '丑戌未',
          xingType: 'cycle', leftovers: [4], branches: [1, 10, 7], centerSub: '四库分家 · 逆时针直角三角',
          steps: [
            '分组来源：来自【四库（四墓库）】丑、戌、未、辰（共 4 字）。',
            '几何动画：逆时针连跳 90°：丑 → 戌 → 未 → 丑！落单的「辰」归入自刑！',
            '形象理解：全是厚土墓库，各自倚势挤压，称「恃势之刑」。',
          ],
          liang: '丑戌未三刑是四墓库互挤，土旺而伤库中藏干；喜土则反借势成事，忌土则易固执受阻。',
        },
        {
          id: 'xing-zixing', name: '辰午酉亥 · 自刑', py: 'chén wǔ yǒu hài · zì xíng', tag: '落单四支', searchTerm: '自刑',
          xingType: 'self', branches: [4, 6, 9, 11], centerSub: '落单四支 · 自己跟自己较劲',
          steps: [
            '前面三组落单的 4 个地支分别是谁？',
            '四生剩【亥】、四库剩【辰】、四旺剩【午、酉】→ 凑齐「辰午酉亥」自刑！',
            '自刑意思：遇到两个相同的字（如两午、两酉），自己跟自己内耗较劲。',
          ],
          liang: '自刑须两字同见才触发；重点看该五行过旺后是否失衡，多主自我纠结或同类过盛。',
        },
      ],
    },
  }

  // =========================================================================
  // 2. REACTIVE STATE (Svelte 5 Runes)
  // =========================================================================
  let tab = $state<TabKey>('chong')
  let itemIdx = $state(0)
  let branchView = $state<'wheel' | 'palm'>('wheel')
  let stemView = $state<'circle' | 'compass'>('circle')
  let southTop = $state(true)
  let showPinyin = $state(true)
  let speedLevel = $state(1)
  let autoPlay = $state(false)
  let sanheSubMode = $state<'full' | 'shengban' | 'muban' | 'gong'>('full')
  let exploreBranch = $state(2)

  interface QuizQ {
    kind: 'stem' | 'branch'
    type: string
    given: number[]
    answers: number[]
    preferredView?: 'circle' | 'compass'
    prompt: string
    hint: string
    explain: string
  }

  let quizFilter = $state<string>('all')
  let quizStreak = $state(0)
  let quizTotal = $state(0)
  let quizCorrect = $state(0)
  let quizCurrent = $state<QuizQ | null>(null)
  let quizAnswered = $state(false)
  let quizLastCorrect = $state<boolean | null>(null)
  let quizLastPicked = $state<number | null>(null)

  const SPEEDS = [
    { label: '慢速', mul: 0.65 },
    { label: '正常', mul: 1.0 },
    { label: '快速', mul: 1.55 },
  ]

  // Animated positions (mutated cleanly in RAF, pushed to SVG nodes)
  const curBranchPos: Array<[number, number]> = BRANCHES.map((b) => [...b.wheelSouth])
  const curStemPos: Array<[number, number]> = STEMS.map((s) => [...s.circle])

  let animBackEl = $state<SVGGElement | null>(null)
  let animPathEl = $state<SVGGElement | null>(null)
  let animPartEl = $state<SVGGElement | null>(null)
  let branchNodesEl = $state<SVGGElement | null>(null)
  let stemNodesEl = $state<SVGGElement | null>(null)
  let centerTitleTxt = $state('子午冲')
  let centerSubTxt = $state('南北正冲 · 水火相激')

  let morphRaf: number | null = null
  let animRaf: number | null = null
  let autoTimer: ReturnType<typeof setTimeout> | null = null

  const isStemStage = $derived(
    tab === 'tg_he' || tab === 'tg_chong' || (tab === 'quiz' && quizCurrent?.kind === 'stem'),
  )
  const canFlipOrient = $derived(
    (!isStemStage && branchView === 'wheel') || (isStemStage && stemView === 'compass'),
  )
  const centerOffsetY = $derived(
    !isStemStage && branchView === 'palm' ? -18 : isStemStage && stemView === 'compass' ? -24 : 0,
  )

  const SVG_NS = 'http://www.w3.org/2000/svg'
  function elSVG(tag: string, attrs: Record<string, string | number> = {}) {
    const el = document.createElementNS(SVG_NS, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
    return el
  }
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
  const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

  function getTargetBranchPos(idx: number): [number, number] {
    if (branchView === 'palm') return BRANCHES[idx].palm
    return southTop ? BRANCHES[idx].wheelSouth : BRANCHES[idx].wheelNorth
  }
  function getTargetStemPos(idx: number): [number, number] {
    if (stemView === 'circle') return STEMS[idx].circle
    return southTop ? STEMS[idx].compassSouth : STEMS[idx].compassNorth
  }

  function syncNodeDOM() {
    if (branchNodesEl) {
      const gs = branchNodesEl.children
      for (let i = 0; i < 12 && i < gs.length; i++) {
        gs[i].setAttribute('transform', `translate(${curBranchPos[i][0].toFixed(1)}, ${curBranchPos[i][1].toFixed(1)})`)
      }
    }
    if (stemNodesEl) {
      const gs = stemNodesEl.children
      for (let i = 0; i < 10 && i < gs.length; i++) {
        gs[i].setAttribute('transform', `translate(${curStemPos[i][0].toFixed(1)}, ${curStemPos[i][1].toFixed(1)})`)
      }
    }
  }

  function clearAnim() {
    if (animRaf !== null) { cancelAnimationFrame(animRaf); animRaf = null }
    if (animBackEl) animBackEl.innerHTML = ''
    if (animPathEl) animPathEl.innerHTML = ''
    if (animPartEl) animPartEl.innerHTML = ''
    for (const grp of [branchNodesEl, stemNodesEl]) {
      if (!grp) continue
      for (const node of Array.from(grp.children)) {
        node.classList.remove('dimmed', 'active-node')
        const ring = node.querySelector('.role-ring')
        if (ring) ring.setAttribute('stroke', 'transparent')
      }
    }
  }

  function highlightNodes(kind: 'stem' | 'branch', activeIds: number[], ringIds: number[] = [], ringColor = '#7b3f8c') {
    const grp = kind === 'stem' ? stemNodesEl : branchNodesEl
    if (!grp) return
    const aSet = new Set(activeIds)
    const rSet = new Set(ringIds)
    Array.from(grp.children).forEach((node, idx) => {
      const isA = aSet.has(idx)
      const isR = rSet.has(idx)
      node.classList.toggle('active-node', isA)
      node.classList.toggle('dimmed', !isA && !isR)
      const ring = node.querySelector('.role-ring')
      if (ring) ring.setAttribute('stroke', isR ? ringColor : 'transparent')
    })
  }

  function morphLayout(animate = true) {
    const startB = curBranchPos.map((p) => [...p] as [number, number])
    const targetB = BRANCHES.map((_, i) => getTargetBranchPos(i))
    const startS = curStemPos.map((p) => [...p] as [number, number])
    const targetS = STEMS.map((_, i) => getTargetStemPos(i))

    if (!animate) {
      for (let i = 0; i < 12; i++) { curBranchPos[i][0] = targetB[i][0]; curBranchPos[i][1] = targetB[i][1] }
      for (let i = 0; i < 10; i++) { curStemPos[i][0] = targetS[i][0]; curStemPos[i][1] = targetS[i][1] }
      syncNodeDOM()
      runAnim(false)
      return
    }

    if (morphRaf !== null) cancelAnimationFrame(morphRaf)
    const t0 = performance.now(), dur = 440
    const tick = (now: number) => {
      const raw = Math.min(1, (now - t0) / dur)
      const t = easeInOutQuad(raw)
      for (let i = 0; i < 12; i++) {
        curBranchPos[i][0] = lerp(startB[i][0], targetB[i][0], t)
        curBranchPos[i][1] = lerp(startB[i][1], targetB[i][1], t)
      }
      for (let i = 0; i < 10; i++) {
        curStemPos[i][0] = lerp(startS[i][0], targetS[i][0], t)
        curStemPos[i][1] = lerp(startS[i][1], targetS[i][1], t)
      }
      syncNodeDOM()
      runAnim(true)
      if (raw < 1) morphRaf = requestAnimationFrame(tick)
      else { morphRaf = null; runAnim(false) }
    }
    morphRaf = requestAnimationFrame(tick)
  }

  function runAnim(staticOnly = false) {
    if (!animBackEl || !animPathEl || !animPartEl) return
    clearAnim()

    if (tab === 'explore') { renderExploreAnim(); return }
    if (tab === 'quiz') { renderQuizAnim(); return }

    const mod = MODULES[tab]
    const item = mod.items[itemIdx] || mod.items[0]
    centerTitleTxt = item.name.replace(/ ·.*/, '').replace(/（.*）/, '')
    centerSubTxt = item.centerSub

    if (tab === 'tg_he') animateStemHe(item, staticOnly)
    else if (tab === 'tg_chong') animateStemChong(item, staticOnly)
    else if (tab === 'chong') animateChong(item, staticOnly)
    else if (tab === 'liuhe') animateLiuHe(item, staticOnly)
    else if (tab === 'sanhe') animateSanHe(item, staticOnly)
    else if (tab === 'sanhui') animateSanHui(item, staticOnly)
    else if (tab === 'xing') animateXing(item, staticOnly)
  }

  function animateStemHe(item: MnemonicItem, staticOnly: boolean) {
    highlightNodes('stem', item.nodes ?? [])
    if (item.allPairs) {
      const rows = item.allPairs.map((obj: { pair: [number, number]; el: ElKey; label: string }, idx: number) => {
        const [a, b] = obj.pair
        const [x1, y1] = curStemPos[a], [x2, y2] = curStemPos[b]
        const col = ELEMENTS[obj.el].color, len = Math.hypot(x2 - x1, y2 - y1)
        const line = elSVG('line', {
          x1, y1, x2, y2, stroke: col, 'stroke-width': 3, 'stroke-linecap': 'round',
          'stroke-dasharray': len, 'stroke-dashoffset': staticOnly ? 0 : len, opacity: 0.82,
        })
        animPathEl!.appendChild(line)
        const bx = lerp(x1, x2, 0.28), by = lerp(y1, y2, 0.28)
        const bg = elSVG('rect', {
          x: bx - 26, y: by - 10, width: 52, height: 20, rx: 10,
          fill: elBg(obj.el), stroke: col, 'stroke-width': 1.2, opacity: staticOnly ? 1 : 0,
        })
        const tx = elSVG('text', {
          x: bx, y: by + 3.5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: col,
          opacity: staticOnly ? 1 : 0,
        })
        tx.textContent = obj.label
        animPartEl!.append(bg, tx)
        return { line, bg, tx, len, delay: idx * 200 }
      })
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const dt = (now - t0) * mul
        let done = true
        rows.forEach((o) => {
          const p = Math.max(0, Math.min(1, (dt - o.delay) / 500))
          o.line.setAttribute('stroke-dashoffset', (o.len * (1 - easeOutCubic(p))).toFixed(1))
          const tp = Math.max(0, Math.min(1, (dt - o.delay - 240) / 260))
          o.bg.setAttribute('opacity', String(tp))
          o.tx.setAttribute('opacity', String(tp))
          if (p < 1 || tp < 1) done = false
        })
        if (!done) animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }

    const [a, b] = item.nodes!
    const [x1, y1] = curStemPos[a], [x2, y2] = curStemPos[b]
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    const elInfo = ELEMENTS[item.resultEl!]

    animBackEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: elInfo.color, 'stroke-width': 7, opacity: 0.16, 'stroke-linecap': 'round' }))
    animPathEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: elInfo.color, 'stroke-width': 3.5, 'stroke-linecap': 'round' }))

    const orb1 = elSVG('circle', { cx: x1, cy: y1, r: 6.5, fill: ELEMENTS[STEMS[a].el].color })
    const orb2 = elSVG('circle', { cx: x2, cy: y2, r: 6.5, fill: ELEMENTS[STEMS[b].el].color })
    const fuse = elSVG('circle', { cx: mx, cy: my, r: 17, fill: elBg(item.resultEl!), stroke: elInfo.color, 'stroke-width': 2.2, opacity: 0 })
    const fTxt = elSVG('text', { x: mx, y: my + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: elInfo.color, opacity: 0 })
    fTxt.textContent = elInfo.name
    animPartEl!.append(orb1, orb2, fuse, fTxt)

    if (stemView === 'circle') {
      centerTitleTxt = ''
      centerSubTxt = ''
      const cap = elSVG('text', { class: 'center-callout-title', x: 260, y: 218 })
      cap.textContent = item.name
      const sub = elSVG('text', { class: 'center-callout-sub', x: 260, y: 312 })
      sub.textContent = item.centerSub
      animPartEl!.append(cap, sub)
    }

    if (staticOnly) {
      fuse.setAttribute('opacity', '1'); fTxt.setAttribute('opacity', '1')
      orb1.setAttribute('opacity', '0'); orb2.setAttribute('opacity', '0')
      return
    }
    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, dur = 2100
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % dur
      if (dt < 880) {
        const p = easeInOutQuad(dt / 880)
        orb1.setAttribute('cx', String(lerp(x1, mx, p))); orb1.setAttribute('cy', String(lerp(y1, my, p))); orb1.setAttribute('opacity', '1')
        orb2.setAttribute('cx', String(lerp(x2, mx, p))); orb2.setAttribute('cy', String(lerp(y2, my, p))); orb2.setAttribute('opacity', '1')
        const fp = p > 0.7 ? (p - 0.7) / 0.3 : 0
        fuse.setAttribute('opacity', String(fp)); fTxt.setAttribute('opacity', String(fp))
      } else {
        const p = (dt - 880) / (dur - 880)
        orb1.setAttribute('opacity', '0'); orb2.setAttribute('opacity', '0')
        fuse.setAttribute('r', String(17 + Math.sin(p * Math.PI) * 5))
        fuse.setAttribute('opacity', '1'); fTxt.setAttribute('opacity', '1')
      }
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function animateStemChong(item: MnemonicItem, staticOnly: boolean) {
    highlightNodes('stem', item.nodes ?? [], item.centerNodes ?? [], '#b07a24')
    if (item.allPairs) {
      const colors = ['#b83227', '#d9534f', '#2b6cb0', '#4299e1']
      const lines = item.allPairs.map(([a, b]: [number, number], idx: number) => {
        const [x1, y1] = curStemPos[a], [x2, y2] = curStemPos[b]
        const len = Math.hypot(x2 - x1, y2 - y1)
        const l = elSVG('line', {
          x1, y1, x2, y2, stroke: colors[idx], 'stroke-width': 3.2,
          'stroke-dasharray': len, 'stroke-dashoffset': staticOnly ? 0 : len, opacity: 0.85,
        })
        animPathEl!.appendChild(l)
        return { l, len, delay: idx * 180 }
      })
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const dt = (now - t0) * mul
        let done = true
        lines.forEach((o) => {
          const p = Math.max(0, Math.min(1, (dt - o.delay) / 520))
          o.l.setAttribute('stroke-dashoffset', (o.len * (1 - easeOutCubic(p))).toFixed(1))
          if (p < 1) done = false
        })
        if (!done) animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }
    animateClashPair(curStemPos[item.nodes![0]], curStemPos[item.nodes![1]], '#b83227', staticOnly)
  }

  function animateClashPair(p1: [number, number], p2: [number, number], col: string, staticOnly: boolean) {
    const [x1, y1] = p1, [x2, y2] = p2
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    animBackEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: col, 'stroke-width': 2, 'stroke-dasharray': '6 5', opacity: 0.35 }))
    const b1 = elSVG('line', { x1, y1, x2: x1, y2: y1, stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round' })
    const b2 = elSVG('line', { x1: x2, y1: y2, x2, y2, stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round' })
    animPathEl!.append(b1, b2)
    const w1 = elSVG('circle', { cx: mx, cy: my, r: 0, fill: 'none', stroke: col, 'stroke-width': 3, opacity: 0 })
    const w2 = elSVG('circle', { cx: mx, cy: my, r: 0, fill: 'none', stroke: '#e87a4a', 'stroke-width': 2, opacity: 0 })
    const d1 = elSVG('circle', { cx: x1, cy: y1, r: 6.5, fill: col })
    const d2 = elSVG('circle', { cx: x2, cy: y2, r: 6.5, fill: col })
    animPartEl!.append(w1, w2, d1, d2)

    if (staticOnly) {
      b1.setAttribute('x2', String(mx)); b1.setAttribute('y2', String(my))
      b2.setAttribute('x2', String(mx)); b2.setAttribute('y2', String(my))
      d1.setAttribute('opacity', '0'); d2.setAttribute('opacity', '0')
      return
    }
    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, dur = 1900
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % dur
      if (dt < 700) {
        const p = easeInOutQuad(dt / 700)
        const cx1 = lerp(x1, mx, p), cy1 = lerp(y1, my, p)
        const cx2 = lerp(x2, mx, p), cy2 = lerp(y2, my, p)
        b1.setAttribute('x2', String(cx1)); b1.setAttribute('y2', String(cy1))
        b2.setAttribute('x2', String(cx2)); b2.setAttribute('y2', String(cy2))
        d1.setAttribute('cx', String(cx1)); d1.setAttribute('cy', String(cy1)); d1.setAttribute('opacity', '1')
        d2.setAttribute('cx', String(cx2)); d2.setAttribute('cy', String(cy2)); d2.setAttribute('opacity', '1')
        w1.setAttribute('opacity', '0'); w2.setAttribute('opacity', '0')
      } else {
        const p = (dt - 700) / (dur - 700)
        b1.setAttribute('x2', String(mx)); b1.setAttribute('y2', String(my))
        b2.setAttribute('x2', String(mx)); b2.setAttribute('y2', String(my))
        d1.setAttribute('opacity', String(Math.max(0, 1 - p * 3)))
        d2.setAttribute('opacity', String(Math.max(0, 1 - p * 3)))
        w1.setAttribute('r', String(12 + easeOutCubic(p) * 62))
        w1.setAttribute('opacity', String(Math.max(0, (1 - p) * 0.85)))
        const p2v = Math.max(0, (p - 0.14) / 0.86)
        w2.setAttribute('r', String(8 + easeOutCubic(p2v) * 46))
        w2.setAttribute('opacity', String(Math.max(0, (1 - p2v) * 0.6)))
      }
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function animateChong(item: MnemonicItem, staticOnly: boolean) {
    highlightNodes('branch', item.branches ?? [])
    if (item.allPairs) {
      const colors = ['#c53d2f', '#c53d2f', '#d97706', '#d97706', '#9a6b39', '#9a6b39']
      const lines = item.allPairs.map(([a, b]: [number, number], idx: number) => {
        const [x1, y1] = curBranchPos[a], [x2, y2] = curBranchPos[b]
        const len = Math.hypot(x2 - x1, y2 - y1)
        const line = elSVG('line', {
          x1, y1, x2, y2, stroke: colors[idx], 'stroke-width': 2.5,
          'stroke-dasharray': len, 'stroke-dashoffset': staticOnly ? 0 : len, opacity: 0.78,
        })
        animPathEl!.appendChild(line)
        return { line, len, delay: idx * 140 }
      })
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const dt = (now - t0) * mul
        let done = true
        lines.forEach((o) => {
          const p = Math.max(0, Math.min(1, (dt - o.delay) / 520))
          o.line.setAttribute('stroke-dashoffset', (o.len * (1 - easeOutCubic(p))).toFixed(1))
          if (p < 1) done = false
        })
        if (!done) animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }
    animateClashPair(curBranchPos[item.branches![0]], curBranchPos[item.branches![1]], '#c53d2f', staticOnly)
  }

  function animateLiuHe(item: MnemonicItem, staticOnly: boolean) {
    highlightNodes('branch', item.branches ?? [])
    if (item.allPairs) {
      const rows = item.allPairs.map((obj: { pair: [number, number]; el: ElKey; label: string }, idx: number) => {
        const [a, b] = obj.pair
        const [x1, y1] = curBranchPos[a], [x2, y2] = curBranchPos[b]
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
        const col = ELEMENTS[obj.el].color, len = Math.hypot(x2 - x1, y2 - y1)
        const line = elSVG('line', {
          x1, y1, x2, y2, stroke: col, 'stroke-width': 3.2, 'stroke-linecap': 'round',
          'stroke-dasharray': len, 'stroke-dashoffset': staticOnly ? 0 : len, opacity: 0.85,
        })
        animPathEl!.appendChild(line)
        const pillBg = elSVG('rect', {
          x: mx - 28, y: my - 10, width: 56, height: 20, rx: 10,
          fill: elBg(obj.el), stroke: col, 'stroke-width': 1.2, opacity: staticOnly ? 1 : 0,
        })
        const pillTxt = elSVG('text', {
          x: mx, y: my + 3.5, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: col,
          opacity: staticOnly ? 1 : 0,
        })
        pillTxt.textContent = obj.label
        animPartEl!.append(pillBg, pillTxt)
        return { line, pillBg, pillTxt, len, delay: idx * 180 }
      })
      centerTitleTxt = ''; centerSubTxt = ''
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const dt = (now - t0) * mul
        let done = true
        rows.forEach((o) => {
          const p = Math.max(0, Math.min(1, (dt - o.delay) / 480))
          o.line.setAttribute('stroke-dashoffset', (o.len * (1 - easeOutCubic(p))).toFixed(1))
          const tp = Math.max(0, Math.min(1, (dt - o.delay - 260) / 260))
          o.pillBg.setAttribute('opacity', String(tp))
          o.pillTxt.setAttribute('opacity', String(tp))
          if (p < 1 || tp < 1) done = false
        })
        if (!done) animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }

    const [a, b] = item.branches!
    const [x1, y1] = curBranchPos[a], [x2, y2] = curBranchPos[b]
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    const elInfo = ELEMENTS[item.resultEl!]

    animBackEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: elInfo.color, 'stroke-width': 6, opacity: 0.16, 'stroke-linecap': 'round' }))
    animPathEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: elInfo.color, 'stroke-width': 3.5, 'stroke-linecap': 'round' }))

    const orb1 = elSVG('circle', { cx: x1, cy: y1, r: 6.5, fill: ELEMENTS[BRANCHES[a].el].color })
    const orb2 = elSVG('circle', { cx: x2, cy: y2, r: 6.5, fill: ELEMENTS[BRANCHES[b].el].color })
    const fuseRing = elSVG('circle', { cx: mx, cy: my, r: 16, fill: elBg(item.resultEl!), stroke: elInfo.color, 'stroke-width': 2.2, opacity: 0 })
    const fuseTxt = elSVG('text', { x: mx, y: my + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: elInfo.color, opacity: 0 })
    fuseTxt.textContent = elInfo.name
    animPartEl!.append(orb1, orb2, fuseRing, fuseTxt)

    if (staticOnly) {
      fuseRing.setAttribute('opacity', '1'); fuseTxt.setAttribute('opacity', '1')
      orb1.setAttribute('opacity', '0'); orb2.setAttribute('opacity', '0')
      return
    }
    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, dur = 2100
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % dur
      if (dt < 900) {
        const p = easeInOutQuad(dt / 900)
        orb1.setAttribute('cx', String(lerp(x1, mx, p))); orb1.setAttribute('cy', String(lerp(y1, my, p))); orb1.setAttribute('opacity', '1')
        orb2.setAttribute('cx', String(lerp(x2, mx, p))); orb2.setAttribute('cy', String(lerp(y2, my, p))); orb2.setAttribute('opacity', '1')
        const fp = p > 0.7 ? (p - 0.7) / 0.3 : 0
        fuseRing.setAttribute('opacity', String(fp)); fuseTxt.setAttribute('opacity', String(fp))
      } else {
        const p = (dt - 900) / (dur - 900)
        orb1.setAttribute('opacity', '0'); orb2.setAttribute('opacity', '0')
        fuseRing.setAttribute('r', String(16 + Math.sin(p * Math.PI) * 5))
        fuseRing.setAttribute('opacity', '1'); fuseTxt.setAttribute('opacity', '1')
      }
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function animateSanHe(item: MnemonicItem, staticOnly: boolean) {
    const [sheng, wang, ku] = item.branches!
    const elInfo = ELEMENTS[item.resultEl!]
    let activeIds = [sheng, wang, ku]
    let segments: Array<[number, number]> = [[sheng, wang], [wang, ku], [ku, sheng]]
    if (sanheSubMode === 'shengban') {
      activeIds = [sheng, wang]; segments = [[sheng, wang]]
      centerSubTxt = `生地半合：${BRANCHES[sheng].char}${BRANCHES[wang].char}（力较强）`
    } else if (sanheSubMode === 'muban') {
      activeIds = [wang, ku]; segments = [[wang, ku]]
      centerSubTxt = `墓地半合：${BRANCHES[wang].char}${BRANCHES[ku].char}（力次之）`
    } else if (sanheSubMode === 'gong') {
      activeIds = [sheng, ku]; segments = [[sheng, ku]]
      centerSubTxt = `拱合：${BRANCHES[sheng].char}${BRANCHES[ku].char} 暗拱中神「${BRANCHES[wang].char}」`
    }

    highlightNodes('branch', activeIds, sanheSubMode === 'gong' ? [wang] : [], elInfo.color)
    const pS = curBranchPos[sheng], pW = curBranchPos[wang], pK = curBranchPos[ku]
    if (sanheSubMode === 'full') {
      animBackEl!.appendChild(elSVG('polygon', {
        points: `${pS[0]},${pS[1]} ${pW[0]},${pW[1]} ${pK[0]},${pK[1]}`, fill: elInfo.color, opacity: 0.11,
      }))
    }

    ;[
      { id: sheng, txt: '长生' },
      { id: wang,  txt: '帝旺(中神)' },
      { id: ku,    txt: '墓库' },
    ].forEach((rl) => {
      const [rx, ry] = curBranchPos[rl.id]
      const dx = rx - 260, dy = ry - 260, dist = Math.hypot(dx, dy) || 1
      const lx = rx - (dx / dist) * 44, ly = ry - (dy / dist) * 44
      const w = rl.id === wang ? 68 : 38
      animPartEl!.appendChild(elSVG('rect', {
        x: lx - w / 2, y: ly - 9, width: w, height: 18, rx: 9,
        fill: rl.id === wang ? elInfo.color : (app.light ? '#fffdf9' : '#2c2925'),
        stroke: elInfo.color, 'stroke-width': 1.2,
        opacity: activeIds.includes(rl.id) ? 0.96 : 0.45,
      }))
      const t = elSVG('text', {
        x: lx, y: ly + 3.5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700,
        fill: rl.id === wang ? '#fff' : elInfo.color,
      })
      t.textContent = rl.txt
      animPartEl!.appendChild(t)
    })

    const segObjs = segments.map(([u, v]) => {
      const [x1, y1] = curBranchPos[u], [x2, y2] = curBranchPos[v]
      const len = Math.hypot(x2 - x1, y2 - y1)
      const line = elSVG('line', {
        x1, y1, x2, y2, stroke: elInfo.color,
        'stroke-width': sanheSubMode === 'gong' ? 2.5 : 3.4,
        'stroke-dasharray': sanheSubMode === 'gong' ? '7 6' : len,
        'stroke-dashoffset': staticOnly || sanheSubMode === 'gong' ? 0 : len,
        'stroke-linecap': 'round',
      })
      animPathEl!.appendChild(line)
      return { line, x1, y1, x2, y2, len }
    })

    const comet = elSVG('circle', { cx: pS[0], cy: pS[1], r: 6.5, fill: elInfo.color })
    animPartEl!.appendChild(comet)
    if (staticOnly) { comet.setAttribute('opacity', '0'); return }

    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, segDur = 750
    const totalDur = segObjs.length * segDur + 600
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % totalDur
      segObjs.forEach((s, idx) => {
        const p = Math.max(0, Math.min(1, (dt - idx * segDur) / segDur))
        if (sanheSubMode !== 'gong') s.line.setAttribute('stroke-dashoffset', (s.len * (1 - easeOutCubic(p))).toFixed(1))
        if (dt >= idx * segDur && dt < (idx + 1) * segDur) {
          const ep = easeInOutQuad(p)
          comet.setAttribute('cx', String(lerp(s.x1, s.x2, ep)))
          comet.setAttribute('cy', String(lerp(s.y1, s.y2, ep)))
          comet.setAttribute('opacity', '1')
        }
      })
      if (dt >= segObjs.length * segDur) comet.setAttribute('opacity', '0.35')
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function animateSanHui(item: MnemonicItem, staticOnly: boolean) {
    highlightNodes('branch', item.branches ?? [])
    const drawArc = (triple: number[], elKey: ElKey) => {
      const elInfo = ELEMENTS[elKey]
      const pts = triple.map((id) => curBranchPos[id])
      const d = branchView === 'wheel'
        ? `M ${pts[0][0]} ${pts[0][1]} A ${WHEEL_R} ${WHEEL_R} 0 0 1 ${pts[2][0]} ${pts[2][1]}`
        : `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]}`
      animBackEl!.appendChild(elSVG('path', { d, fill: 'none', stroke: elInfo.color, 'stroke-width': 18, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.16 }))
      const path = elSVG('path', { d, fill: 'none', stroke: elInfo.color, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) as SVGPathElement
      animPathEl!.appendChild(path)
      const totalLen = path.getTotalLength()
      path.setAttribute('stroke-dasharray', String(totalLen))
      path.setAttribute('stroke-dashoffset', String(staticOnly ? 0 : totalLen))
      return { path, totalLen, elInfo }
    }

    if (item.allArcs) {
      const arcs = item.allArcs.map((a, idx) => ({ ...drawArc(a.branches, a.el), delay: idx * 240 }))
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const dt = (now - t0) * mul
        let done = true
        arcs.forEach((a) => {
          const p = Math.max(0, Math.min(1, (dt - a.delay) / 620))
          a.path.setAttribute('stroke-dashoffset', (a.totalLen * (1 - easeOutCubic(p))).toFixed(1))
          if (p < 1) done = false
        })
        if (!done) animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }

    const arc = drawArc(item.branches!, item.resultEl!)
    const orb = elSVG('circle', { r: 7, fill: arc.elInfo.color })
    animPartEl!.appendChild(orb)
    if (staticOnly) { orb.setAttribute('opacity', '0'); return }

    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, dur = 1800
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % dur
      const ep = easeInOutQuad(Math.min(1, dt / 1100))
      arc.path.setAttribute('stroke-dashoffset', (arc.totalLen * (1 - ep)).toFixed(1))
      const pt = arc.path.getPointAtLength(arc.totalLen * ep)
      orb.setAttribute('cx', String(pt.x)); orb.setAttribute('cy', String(pt.y))
      orb.setAttribute('opacity', String(dt < 1300 ? 1 : Math.max(0, 1 - (dt - 1300) / 400)))
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function animateXing(item: MnemonicItem, staticOnly: boolean) {
    const purple = '#8a4ca1'
    if (item.xingType === 'self') {
      highlightNodes('branch', item.branches ?? [])
      const originMap: Record<number, string> = { 4: '四库落单', 6: '四旺落单', 9: '四旺落单', 11: '四生落单' }
      const loops = (item.branches ?? []).map((id) => {
        const [x, y] = curBranchPos[id]
        const halo = elSVG('circle', { cx: x, cy: y, r: 31, fill: 'none', stroke: purple, 'stroke-width': 3, 'stroke-dasharray': '16 8', 'stroke-linecap': 'round' })
        animPathEl!.appendChild(halo)
        const dx = x - 260, dy = y - 260, dist = Math.hypot(dx, dy) || 1
        const lx = x - (dx / dist) * 48, ly = y - (dy / dist) * 48
        animPartEl!.appendChild(elSVG('rect', {
          x: lx - 27, y: ly - 9, width: 54, height: 18, rx: 9,
          fill: app.light ? '#f5ebf8' : '#2e2036', stroke: purple, 'stroke-width': 1.1,
        }))
        const t = elSVG('text', { x: lx, y: ly + 3.5, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: purple })
        t.textContent = originMap[id]
        animPartEl!.appendChild(t)
        return { halo, x, y }
      })
      if (staticOnly) return
      const t0 = performance.now(), mul = SPEEDS[speedLevel].mul
      const frame = (now: number) => {
        const deg = ((now - t0) * 0.08 * mul) % 360
        loops.forEach((l) => l.halo.setAttribute('transform', `rotate(${deg.toFixed(1)}, ${l.x}, ${l.y})`))
        animRaf = requestAnimationFrame(frame)
      }
      animRaf = requestAnimationFrame(frame)
      return
    }

    highlightNodes('branch', item.branches ?? [], item.leftovers ?? [], '#b8860b')
    ;(item.leftovers ?? []).forEach((lid) => {
      const [x, y] = curBranchPos[lid]
      const dx = x - 260, dy = y - 260, dist = Math.hypot(dx, dy) || 1
      const lx = x - (dx / dist) * 48, ly = y - (dy / dist) * 48
      animPartEl!.appendChild(elSVG('rect', {
        x: lx - 30, y: ly - 9, width: 60, height: 18, rx: 9,
        fill: app.light ? '#fff9e6' : '#332b18', stroke: '#b8860b', 'stroke-width': 1.1,
      }))
      const t = elSVG('text', { x: lx, y: ly + 3.5, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: app.light ? '#8a6405' : '#e0b858' })
      t.textContent = '落单→自刑'
      animPartEl!.appendChild(t)
    })

    const makeArrow = (u: number, v: number, curve = 0) => {
      const [x1, y1] = curBranchPos[u], [x2, y2] = curBranchPos[v]
      const dx = x2 - x1, dy = y2 - y1, dist = Math.hypot(dx, dy) || 1, pad = 28
      const sx = x1 + (dx / dist) * pad, sy = y1 + (dy / dist) * pad
      const ex = x2 - (dx / dist) * pad, ey = y2 - (dy / dist) * pad
      const d = curve !== 0
        ? `M ${sx} ${sy} Q ${(sx + ex) / 2 + (-dy / dist) * curve} ${(sy + ey) / 2 + (dx / dist) * curve} ${ex} ${ey}`
        : `M ${sx} ${sy} L ${ex} ${ey}`
      const p = elSVG('path', { d, fill: 'none', stroke: purple, 'stroke-width': 3.2, 'stroke-linecap': 'round', 'marker-end': 'url(#zpArrowPurple)' }) as SVGPathElement
      animPathEl!.appendChild(p)
      const len = p.getTotalLength()
      p.setAttribute('stroke-dasharray', String(len))
      p.setAttribute('stroke-dashoffset', String(staticOnly ? 0 : len))
      return { path: p, len }
    }

    let segs: Array<{ path: SVGPathElement; len: number }> = []
    if (item.xingType === 'mutual') {
      segs = [makeArrow(item.branches![0], item.branches![1], 24), makeArrow(item.branches![1], item.branches![0], 24)]
    } else {
      const [a, b, c] = item.branches!
      const pa = curBranchPos[a], pb = curBranchPos[b], pc = curBranchPos[c]
      animBackEl!.appendChild(elSVG('polygon', { points: `${pa[0]},${pa[1]} ${pb[0]},${pb[1]} ${pc[0]},${pc[1]}`, fill: purple, opacity: 0.09 }))
      segs = [makeArrow(a, b, 0), makeArrow(b, c, 0), makeArrow(c, a, 0)]
    }

    const spark = elSVG('circle', { r: 5.5, fill: purple })
    animPartEl!.appendChild(spark)
    if (staticOnly) { spark.setAttribute('opacity', '0'); return }

    const t0 = performance.now(), mul = SPEEDS[speedLevel].mul, segDur = 720
    const totalDur = segs.length * segDur + 550
    const frame = (now: number) => {
      const dt = ((now - t0) * mul) % totalDur
      segs.forEach((s, idx) => {
        const p = Math.max(0, Math.min(1, (dt - idx * segDur) / segDur))
        s.path.setAttribute('stroke-dashoffset', (s.len * (1 - easeOutCubic(p))).toFixed(1))
        if (dt >= idx * segDur && dt < (idx + 1) * segDur) {
          const pt = s.path.getPointAtLength(s.len * easeInOutQuad(p))
          spark.setAttribute('cx', String(pt.x)); spark.setAttribute('cy', String(pt.y)); spark.setAttribute('opacity', '1')
        }
      })
      if (dt >= segs.length * segDur) spark.setAttribute('opacity', '0.2')
      animRaf = requestAnimationFrame(frame)
    }
    animRaf = requestAnimationFrame(frame)
  }

  function getBranchRels(id: number) {
    const chong = (id + 6) % 12
    const liuheItem = MODULES.liuhe.items.find((it) => !it.allPairs && it.branches?.includes(id))!
    const liuhePartner = liuheItem.branches!.find((x) => x !== id)!
    const sanheItem = MODULES.sanhe.items.find((it) => it.branches?.includes(id))!
    const sanhuiItem = MODULES.sanhui.items.find((it) => !it.allArcs && it.branches?.includes(id))!
    const xingItem = MODULES.xing.items.find((it) => it.branches?.includes(id))!
    return { chong, liuheItem, liuhePartner, sanheItem, sanhuiItem, xingItem }
  }

  function renderExploreAnim() {
    const id = exploreBranch
    const b = BRANCHES[id]
    const rel = getBranchRels(id)
    const involved = new Set<number>([
      id, rel.chong, rel.liuhePartner,
      ...(rel.sanheItem.branches ?? []),
      ...(rel.sanhuiItem.branches ?? []),
      ...(rel.xingItem.xingType === 'self' ? [id] : (rel.xingItem.branches ?? [])),
    ])
    highlightNodes('branch', [id], [...involved].filter((x) => x !== id), '#b8a98d')
    centerTitleTxt = `${b.char}（${ELEMENTS[b.el].name}）`
    centerSubTxt = `${b.role} · ${b.month} · 生肖${b.zodiac}`

    const [x0, y0] = curBranchPos[id]
    const drawL = (tId: number, col: string, dash = '', w = 2.6) => {
      const [tx, ty] = curBranchPos[tId]
      animPathEl!.appendChild(elSVG('line', { x1: x0, y1: y0, x2: tx, y2: ty, stroke: col, 'stroke-width': w, 'stroke-dasharray': dash, opacity: 0.85 }))
    }
    drawL(rel.chong, '#c53d2f', '6 4', 2.8)
    drawL(rel.liuhePartner, '#b57c1e', '', 3.4)
    rel.sanheItem.branches!.filter((x) => x !== id).forEach((t) => drawL(t, '#2a7f62', '3 3', 2.2))
    rel.sanhuiItem.branches!.filter((x) => x !== id).forEach((t) => drawL(t, '#2b6cb0', '', 2.2))
    if (rel.xingItem.xingType === 'self') {
      animPathEl!.appendChild(elSVG('circle', { cx: x0, cy: y0, r: 32, fill: 'none', stroke: '#8a4ca1', 'stroke-width': 2.6, 'stroke-dasharray': '10 6' }))
    } else {
      rel.xingItem.branches!.filter((x) => x !== id).forEach((t) => drawL(t, '#8a4ca1', '8 3 2 3', 2.2))
    }
  }

  // =========================================================================
  // 3. QUIZ ENGINE
  // =========================================================================
  function generateQuestion() {
    const types = quizFilter === 'all'
      ? ['tg_he', 'tg_chong', 'chong', 'liuhe', 'sanhe', 'sanhui', 'xing']
      : [quizFilter]
    const type = types[Math.floor(Math.random() * types.length)]
    let q: QuizQ

    if (type === 'tg_he') {
      const list = MODULES.tg_he.items.filter((x) => !x.allPairs)
      const item = list[Math.floor(Math.random() * list.length)]
      const flip = Math.random() < 0.5 ? 0 : 1
      const a = item.nodes![flip], ans = item.nodes![1 - flip]
      q = {
        kind: 'stem', type, given: [a], answers: [ans], preferredView: 'circle',
        prompt: `天干「${STEMS[a].char} (${STEMS[a].py})」与哪一个天干构成【天干五合】？`,
        hint: '提示：十干圆环上隔 5 位正对面（甲乙丙丁戊 ↔ 己庚辛壬癸）！',
        explain: `${item.name}（${item.tag}）。`,
      }
    } else if (type === 'tg_chong') {
      const list = MODULES.tg_chong.items.filter((x) => !x.allPairs)
      const item = list[Math.floor(Math.random() * list.length)]
      const flip = Math.random() < 0.5 ? 0 : 1
      const a = item.nodes![flip], ans = item.nodes![1 - flip]
      q = {
        kind: 'stem', type, given: [a], answers: [ans], preferredView: 'compass',
        prompt: `天干「${STEMS[a].char} (${STEMS[a].py})」的【天干四冲】对手是哪一个天干？`,
        hint: '提示：东木对西金、南火对北水，阳对阳、阴对阴（戊己居中不冲）！',
        explain: `${item.name}（${item.centerSub}）。`,
      }
    } else if (type === 'chong') {
      const a = Math.floor(Math.random() * 12), ans = (a + 6) % 12
      q = {
        kind: 'branch', type, given: [a], answers: [ans],
        prompt: `地支「${BRANCHES[a].char} (${BRANCHES[a].py})」的【六冲】是哪一个地支？`,
        hint: '提示：找正对面 180° 直线穿过圆心的那个字！',
        explain: `${BRANCHES[a].char}${BRANCHES[ans].char}相冲（隔六正对面）。`,
      }
    } else if (type === 'liuhe') {
      const list = MODULES.liuhe.items.filter((x) => !x.allPairs)
      const item = list[Math.floor(Math.random() * list.length)]
      const flip = Math.random() < 0.5 ? 0 : 1
      const a = item.branches![flip], ans = item.branches![1 - flip]
      q = {
        kind: 'branch', type, given: [a], answers: [ans],
        prompt: `地支「${BRANCHES[a].char} (${BRANCHES[a].py})」的【六合】搭档是哪一个地支？`,
        hint: '提示：找同一条水平线对面的那个字！',
        explain: `${item.name}（水平连线成对）。`,
      }
    } else if (type === 'sanhe') {
      const item = MODULES.sanhe.items[Math.floor(Math.random() * MODULES.sanhe.items.length)]
      const miss = Math.floor(Math.random() * 3)
      const given = item.branches!.filter((_, i) => i !== miss)
      const ans = item.branches![miss]
      q = {
        kind: 'branch', type, given, answers: [ans],
        prompt: `「${BRANCHES[given[0]].char}、${BRANCHES[given[1]].char}」还缺哪个地支，组成【三合${ELEMENTS[item.resultEl!].name}局】？`,
        hint: '提示：连成等边三角形（长生 → 帝旺中神 → 墓库，每边跳 4 格）！',
        explain: `${item.name}（${item.centerSub}）。`,
      }
    } else if (type === 'sanhui') {
      const list = MODULES.sanhui.items.filter((x) => !x.allArcs)
      const item = list[Math.floor(Math.random() * list.length)]
      const miss = Math.floor(Math.random() * 3)
      const given = item.branches!.filter((_, i) => i !== miss)
      const ans = item.branches![miss]
      q = {
        kind: 'branch', type, given, answers: [ans],
        prompt: `「${BRANCHES[given[0]].char}、${BRANCHES[given[1]].char}」还缺哪个邻居，组成【${item.name}】？`,
        hint: '提示：找同一个季节里紧挨着的第三个邻居！',
        explain: `${item.name}（${item.centerSub}）。`,
      }
    } else {
      const r = Math.random()
      if (r < 0.25) {
        const pair = [0, 3], flip = Math.random() < 0.5 ? 0 : 1
        q = {
          kind: 'branch', type, given: [pair[flip]], answers: [pair[1 - flip]],
          prompt: `「${BRANCHES[pair[flip]].char}」与哪个地支构成【无礼之刑】？`,
          hint: '提示：从「四旺」里找成 90° 的另一个！',
          explain: '子卯相刑为「无礼之刑」。',
        }
      } else if (r < 0.65) {
        const pick = Math.random() < 0.5 ? MODULES.xing.items[1] : MODULES.xing.items[2]
        const miss = Math.floor(Math.random() * 3)
        const given = pick.branches!.filter((_, i) => i !== miss)
        const ans = pick.branches![miss]
        q = {
          kind: 'branch', type, given, answers: [ans],
          prompt: `「${BRANCHES[given[0]].char}、${BRANCHES[given[1]].char}」还缺哪一字构成【${pick.tag}】？`,
          hint: `提示：它们同属${pick.id === 'xing-wuen' ? '「四生（驿马）」' : '「四库（墓库）」'}直角三角！`,
          explain: `${pick.name}（${pick.tag}）。`,
        }
      } else {
        const zx = [4, 6, 9, 11]
        const ans = zx[Math.floor(Math.random() * zx.length)]
        const others = zx.filter((x) => x !== ans)
        q = {
          kind: 'branch', type, given: others, answers: [ans],
          prompt: `「自刑」共有四支：已亮出「${others.map((i) => BRANCHES[i].char).join('、')}」，请点出第 4 个自刑地支！`,
          hint: '提示：四生缺亥、四库缺辰、四旺缺午酉，谁落单了？',
          explain: '辰、午、酉、亥为四大自刑。',
        }
      }
    }

    quizCurrent = q
    quizAnswered = false
    quizLastCorrect = null
    quizLastPicked = null
    if (q.kind === 'stem' && q.preferredView) stemView = q.preferredView
    setTimeout(() => morphLayout(false), 0)
  }

  function renderQuizAnim() {
    const q = quizCurrent
    if (!q) return
    const grp = q.kind === 'stem' ? stemNodesEl : branchNodesEl
    const posArr = q.kind === 'stem' ? curStemPos : curBranchPos
    if (grp) {
      Array.from(grp.children).forEach((node, idx) => {
        const isGiven = q.given.includes(idx)
        const isAns = quizAnswered && q.answers.includes(idx)
        node.classList.toggle('active-node', isGiven || isAns)
        node.classList.remove('dimmed')
        const ring = node.querySelector('.role-ring')
        if (ring) ring.setAttribute('stroke', isAns ? '#2f855a' : (isGiven ? '#b83b2a' : 'transparent'))
      })
    }
    centerTitleTxt = quizAnswered ? (quizLastCorrect ? '答对了！' : '记住图形') : (q.kind === 'stem' ? '请点选天干' : '请点选地支')
    centerSubTxt = quizAnswered ? q.explain.slice(0, 15) : '直接点击左侧图中的字作答'

    if (quizAnswered) {
      const pts = [...q.given, ...q.answers]
      const col = quizLastCorrect ? '#2f855a' : '#c53d2f'
      if (pts.length === 2) {
        const [x1, y1] = posArr[pts[0]], [x2, y2] = posArr[pts[1]]
        animPathEl!.appendChild(elSVG('line', { x1, y1, x2, y2, stroke: col, 'stroke-width': 3.5, 'stroke-linecap': 'round' }))
      } else if (pts.length === 3) {
        const p0 = posArr[pts[0]], p1 = posArr[pts[1]], p2 = posArr[pts[2]]
        animPathEl!.appendChild(elSVG('polygon', {
          points: `${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`,
          fill: col, 'fill-opacity': 0.12, stroke: col, 'stroke-width': 3,
        }))
      } else {
        pts.forEach((id) => {
          const [x, y] = posArr[id]
          animPathEl!.appendChild(elSVG('circle', { cx: x, cy: y, r: 30, fill: 'none', stroke: '#8a4ca1', 'stroke-width': 2.6, 'stroke-dasharray': '8 5' }))
        })
      }
    }
  }

  function handleNodeClick(kind: 'stem' | 'branch', id: number) {
    if (tab === 'quiz') {
      if (!quizCurrent || quizAnswered || quizCurrent.kind !== kind || quizCurrent.given.includes(id)) return
      quizAnswered = true
      quizTotal += 1
      quizLastPicked = id
      const ok = quizCurrent.answers.includes(id)
      quizLastCorrect = ok
      if (ok) { quizCorrect += 1; quizStreak += 1 } else { quizStreak = 0 }
      runAnim(false)
      return
    }
    if (tab === 'explore' && kind === 'branch') {
      exploreBranch = id
      runAnim(false)
      return
    }
    const mod = MODULES[tab as LearnTab]
    if (!mod || mod.kind !== kind) return
    const key = kind === 'stem' ? 'nodes' : 'branches'
    const idx = mod.items.findIndex((it) => !it.allPairs && !it.allArcs && it[key]?.includes(id))
    if (idx !== -1) {
      stopAutoPlay()
      itemIdx = idx
      sanheSubMode = 'full'
      runAnim(false)
    }
  }

  function switchTab(t: TabKey, startIdx = 0) {
    stopAutoPlay()
    tab = t
    itemIdx = startIdx
    sanheSubMode = 'full'
    if (t === 'tg_he') stemView = 'circle'
    else if (t === 'tg_chong') stemView = 'compass'
    if (t === 'quiz') {
      generateQuestion()
    } else {
      setTimeout(() => morphLayout(false), 0)
    }
  }

  function stepItem(delta: number) {
    if (tab === 'explore' || tab === 'quiz') return
    const len = MODULES[tab].items.length
    itemIdx = (itemIdx + delta + len) % len
    sanheSubMode = 'full'
    runAnim(false)
  }

  function stopAutoPlay() {
    autoPlay = false
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null }
  }

  function toggleAutoPlay() {
    if (autoPlay) { stopAutoPlay(); return }
    if (tab === 'explore' || tab === 'quiz') return
    autoPlay = true
    const next = () => {
      if (!autoPlay) return
      autoTimer = setTimeout(() => {
        if (!autoPlay) return
        stepItem(1)
        next()
      }, Math.round(3200 / SPEEDS[speedLevel].mul))
    }
    next()
  }

  // Re-run animation whenever SVG mounts or theme/speed changes
  $effect(() => {
    void app.light
    void animPathEl
    void branchNodesEl
    void stemNodesEl
    if (animPathEl && branchNodesEl && stemNodesEl) {
      syncNodeDOM()
      runAnim(false)
    }
  })

  onDestroy(() => {
    stopAutoPlay()
    if (morphRaf !== null) cancelAnimationFrame(morphRaf)
    if (animRaf !== null) cancelAnimationFrame(animRaf)
  })

  function onKeydown(e: KeyboardEvent) {
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
    if (e.key === 'Escape') { onClose?.(); return }
    if (tab === 'quiz' && e.key === 'Enter') { generateQuestion(); return }
    if (e.key === 'ArrowRight') { stopAutoPlay(); stepItem(1) }
    else if (e.key === 'ArrowLeft') { stopAutoPlay(); stepItem(-1) }
    else if (e.key === ' ') { e.preventDefault(); toggleAutoPlay() }
    else if (e.key.toLowerCase() === 'p') { showPinyin = !showPinyin }
    else if (e.key.toLowerCase() === 'r') { runAnim(false) }
  }

  const activeMod = $derived(tab !== 'explore' && tab !== 'quiz' ? MODULES[tab] : null)
  const activeItem = $derived(activeMod ? (activeMod.items[itemIdx] || activeMod.items[0]) : null)
  const exploreRel = $derived(getBranchRels(exploreBranch))
  const quizRate = $derived(quizTotal ? Math.round((quizCorrect / quizTotal) * 100) : 0)
</script>

<svelte:window onkeydown={onKeydown} />

<div class="zp-screen" class:hide-py={!showPinyin}>
  <!-- Header (Exact standalone style + Return button) -->
  <header class="zp-header">
    <div class="zp-brand">
      <div class="zp-seal">子平<br />助记</div>
      <div class="zp-btext">
        <h1>
          干支合冲刑会 · 助记动画工坊
          <span class="py">Gānzhī Hé Chōng Xíng Huì</span>
        </h1>
        <p>梁湘润子平法体系 · 天干五合四冲 + 地支刑冲合会 + 左手掌诀</p>
      </div>
    </div>

    <div class="zp-utils">
      <button class="ubtn" class:on={showPinyin} title="显示或隐藏汉语拼音 (快捷键 P)" onclick={() => (showPinyin = !showPinyin)}>
        <span>拼</span> {showPinyin ? '拼音已开' : '拼音已关'}
      </button>
      <button class="ubtn" title="切换动画播放速度" onclick={() => { speedLevel = (speedLevel + 1) % SPEEDS.length; runAnim(false) }}>
        ⏱ 速度: {SPEEDS[speedLevel].label}
      </button>
      <button class="ubtn pri" title="重新播放当前助记动画 (快捷键 R)" onclick={() => runAnim(false)}>
        ↻ 重播动画
      </button>
      <button class="ubtn back" title="返回甲骨文 (Esc)" onclick={() => onClose?.()}>
        ← 返回甲骨文
      </button>
    </div>
  </header>

  <!-- Two-line Pill Navigation Bar (Exact original style!) -->
  <nav class="zp-nav" aria-label="学习模块">
    <div class="zp-tabs" role="tablist">
      <button class="ztab" class:on={tab === 'tg_he'} onclick={() => switchTab('tg_he')}>
        <span class="zt-main"><i style="background:#c77d1a"></i>天干五合</span>
        <span class="zt-sub">隔五对面 · 五行生</span>
      </button>
      <button class="ztab" class:on={tab === 'tg_chong'} onclick={() => switchTab('tg_chong')}>
        <span class="zt-main"><i style="background:#b83227"></i>天干四冲</span>
        <span class="zt-sub">四方对克 · 土居中</span>
      </button>
      <span class="zsep" aria-hidden="true"></span>
      <button class="ztab" class:on={tab === 'chong'} onclick={() => switchTab('chong')}>
        <span class="zt-main"><i style="background:#c53d2f"></i>地支六冲</span>
        <span class="zt-sub">直径对撞 · 180°</span>
      </button>
      <button class="ztab" class:on={tab === 'liuhe'} onclick={() => switchTab('liuhe')}>
        <span class="zt-main"><i style="background:#b57c1e"></i>地支六合</span>
        <span class="zt-sub">水平连线 · 成双</span>
      </button>
      <button class="ztab" class:on={tab === 'sanhe'} onclick={() => switchTab('sanhe')}>
        <span class="zt-main"><i style="background:#2a7f62"></i>地支三合</span>
        <span class="zt-sub">等边三角 · 生旺库</span>
      </button>
      <button class="ztab" class:on={tab === 'sanhui'} onclick={() => switchTab('sanhui')}>
        <span class="zt-main"><i style="background:#2b6cb0"></i>地支三会</span>
        <span class="zt-sub">四季连弧 · 最强</span>
      </button>
      <button class="ztab" class:on={tab === 'xing'} onclick={() => switchTab('xing')}>
        <span class="zt-main"><i style="background:#8a4ca1"></i>地支相刑</span>
        <span class="zt-sub">3×4分宫 · 闭环</span>
      </button>
      <span class="zsep" aria-hidden="true"></span>
      <button class="ztab" class:on={tab === 'explore'} onclick={() => switchTab('explore')}>
        <span class="zt-main">🔍 单支全查</span>
        <span class="zt-sub">点地支看全部</span>
      </button>
      <button class="ztab" class:on={tab === 'quiz'} onclick={() => switchTab('quiz')}>
        <span class="zt-main">🎯 记忆闯关</span>
        <span class="zt-sub">天干地支全练</span>
      </button>
    </div>
  </nav>

  <!-- Main Two-Column Stage -->
  <div class="zp-main">
    <div class="zp-grid">
    <!-- LEFT: Interactive SVG Stage -->
    <div class="zp-stage">
      <div class="stage-bar">
        {#if isStemStage}
          <div class="seg">
            <button class:on={stemView === 'circle'} onclick={() => { stemView = 'circle'; morphLayout(true) }}>⭕ 十干圆环</button>
            <button class:on={stemView === 'compass'} onclick={() => { stemView = 'compass'; morphLayout(true) }}>🧭 五方方位</button>
          </div>
        {:else}
          <div class="seg">
            <button class:on={branchView === 'wheel'} onclick={() => { branchView = 'wheel'; morphLayout(true) }}>🧭 十二地支圆盘</button>
            <button class:on={branchView === 'palm'} onclick={() => { branchView = 'palm'; morphLayout(true) }}>✋ 左手掌诀</button>
          </div>
        {/if}

        <button
          class="obtn"
          disabled={!canFlipOrient}
          title="切换传统上南下北与现代地图上北下南"
          onclick={() => { southTop = !southTop; morphLayout(true) }}
        >
          ↕ {southTop ? '上南下北' : '上北下南'}
        </button>
      </div>

      <div class="svg-box">
        <svg viewBox="0 0 520 520" role="img" aria-label="子平干支合冲刑会助记图">
          <defs>
            <marker id="zpArrowPurple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#8a4ca1" />
            </marker>
          </defs>

          <!-- Guide 1: Branch Wheel -->
          <g opacity={!isStemStage && branchView === 'wheel' ? 1 : 0} pointer-events="none">
            <text x="260" y="25" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#c53d2f' : '#2b6cb0'}>
              {southTop ? '南 · 夏（火）' : '北 · 冬（水）'}
            </text>
            <text x="260" y="505" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#2b6cb0' : '#c53d2f'}>
              {southTop ? '北 · 冬（水）' : '南 · 夏（火）'}
            </text>
            <text x="22" y="264" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#2f855a' : '#627a91'} transform="rotate(-90, 22, 264)">
              {southTop ? '东 · 春（木）' : '西 · 秋（金）'}
            </text>
            <text x="498" y="264" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#627a91' : '#2f855a'} transform="rotate(90, 498, 264)">
              {southTop ? '西 · 秋（金）' : '东 · 春（木）'}
            </text>
            <circle cx="260" cy="260" r="192" fill="none" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="4 4" />
            <circle cx="260" cy="260" r="154" fill="none" stroke="var(--line-soft)" stroke-width="1" />
            <circle cx="260" cy="260" r="76" fill="var(--bg-2)" stroke="var(--line)" stroke-width="1" />
            <line x1="260" y1="42" x2="260" y2="478" stroke="var(--line-soft)" stroke-width="1" />
            <line x1="42" y1="260" x2="478" y2="260" stroke="var(--line-soft)" stroke-width="1" />
          </g>

          <!-- Guide 2: Left Palm -->
          <g opacity={!isStemStage && branchView === 'palm' ? 1 : 0} pointer-events="none">
            <path d="
              M 122 390
              L 122 104 Q 122 78 150 78 Q 178 78 178 104 L 178 240
              L 195 240 L 195 96 Q 195 70 223 70 Q 251 70 251 96 L 251 240
              L 269 240 L 269 100 Q 269 74 297 74 Q 325 74 325 100 L 325 240
              L 342 240 L 342 110 Q 342 84 370 84 Q 398 84 398 110 L 398 395
              Q 398 468 320 482 L 200 482 Q 130 480 112 430
              L 65 370 Q 48 348 64 332 Q 80 318 98 338 L 122 365 Z
            " fill="var(--bg)" stroke="var(--line)" stroke-width="2" />
            <text x="150" y="64" text-anchor="middle" font-size="11" fill="var(--fg-faint)" font-weight="600">食指</text>
            <text x="223" y="56" text-anchor="middle" font-size="11" fill="var(--fg-faint)" font-weight="600">中指</text>
            <text x="297" y="60" text-anchor="middle" font-size="11" fill="var(--fg-faint)" font-weight="600">无名指</text>
            <text x="370" y="70" text-anchor="middle" font-size="11" fill="var(--fg-faint)" font-weight="600">小指</text>
            <text x="64" y="314" text-anchor="middle" font-size="10.5" fill="var(--fg-faint)">大拇指点按</text>
            <text x="260" y="454" text-anchor="middle" font-size="11.5" fill="var(--fg-faint)">左手掌心朝自己 · 掐指速记十二宫</text>
          </g>

          <!-- Guide 3: Stem Circle -->
          <g opacity={isStemStage && stemView === 'circle' ? 1 : 0} pointer-events="none">
            <circle cx="260" cy="260" r="184" fill="none" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="4 4" />
            <circle cx="260" cy="260" r="76" fill="var(--bg-2)" stroke="var(--line)" stroke-width="1" />
            <text x="260" y="30" text-anchor="middle" font-size="11" fill="var(--fg-faint)">上半环：甲 乙 丙 丁 戊（前五干）</text>
            <text x="260" y="498" text-anchor="middle" font-size="11" fill="var(--fg-faint)">下半环：己 庚 辛 壬 癸（隔五正对即五合）</text>
          </g>

          <!-- Guide 4: Stem Compass -->
          <g opacity={isStemStage && stemView === 'compass' ? 1 : 0} pointer-events="none">
            <text x="260" y="28" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#c53d2f' : '#2b6cb0'}>
              {southTop ? '南 · 火（丙丁）' : '北 · 水（壬癸）'}
            </text>
            <text x="260" y="502" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#2b6cb0' : '#c53d2f'}>
              {southTop ? '北 · 水（壬癸）' : '南 · 火（丙丁）'}
            </text>
            <text x="22" y="264" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#2f855a' : '#627a91'} transform="rotate(-90, 22, 264)">
              {southTop ? '东 · 木（甲乙）' : '西 · 金（庚辛）'}
            </text>
            <text x="498" y="264" text-anchor="middle" font-size="12" font-weight="700" fill={southTop ? '#627a91' : '#2f855a'} transform="rotate(90, 498, 264)">
              {southTop ? '西 · 金（庚辛）' : '东 · 木（甲乙）'}
            </text>
            <rect x="196" y="206" width="128" height="122" rx="16" fill="var(--bg)" stroke="var(--line)" stroke-width="1.3" stroke-dasharray="5 4" />
            <text x="260" y="346" text-anchor="middle" font-size="10.5" font-weight="600" fill="#b07a24">中央土 · 戊己不冲</text>
          </g>

          <!-- Animation Layers -->
          <g bind:this={animBackEl}></g>
          <g bind:this={animPathEl}></g>
          <g bind:this={animPartEl}></g>

          <!-- Center Callout -->
          <g transform={`translate(0, ${centerOffsetY})`}>
            <text class="center-callout-title" x="260" y="254">{centerTitleTxt}</text>
            <text class="center-callout-sub" x="260" y="276">{centerSubTxt}</text>
          </g>

          <!-- 12 Earthly Branches -->
          <g bind:this={branchNodesEl} style:display={isStemStage ? 'none' : ''}>
            {#each BRANCHES as b (b.id)}
              <g class="zp-node" onclick={() => handleNodeClick('branch', b.id)}>
                <circle class="role-ring" r="29" fill="none" stroke="transparent" stroke-width="2" stroke-dasharray="4 3" />
                <circle class="node-c" r="23" fill={elBg(b.el)} stroke={ELEMENTS[b.el].color} stroke-width="2.2" />
                <text class="node-ch" y="-1" fill={ELEMENTS[b.el].color}>{b.char}</text>
                <text class="node-py py" y="-28">{b.py}</text>
                <text class="node-meta" y="34">{ELEMENTS[b.el].name}·{b.zodiac}</text>
              </g>
            {/each}
          </g>

          <!-- 10 Heavenly Stems -->
          <g bind:this={stemNodesEl} style:display={isStemStage ? '' : 'none'}>
            {#each STEMS as s (s.id)}
              <g class="zp-node" onclick={() => handleNodeClick('stem', s.id)}>
                <circle class="role-ring" r="30" fill="none" stroke="transparent" stroke-width="2" stroke-dasharray="4 3" />
                <circle class="node-c" r="24" fill={elBg(s.el)} stroke={ELEMENTS[s.el].color} stroke-width="2.2" />
                <text class="node-ch" y="-1" fill={ELEMENTS[s.el].color}>{s.char}</text>
                <text class="node-py py" y="-29">{s.py}</text>
                <text class="node-meta" y="35">{s.yy}{ELEMENTS[s.el].name}·{s.image}</text>
              </g>
            {/each}
          </g>
        </svg>
      </div>

      <div class="stage-foot">
        <div class="el-leg">
          {#each Object.values(ELEMENTS) as e (e.name)}
            <span><i style="background:{e.color}"></i>{e.name}</span>
          {/each}
        </div>
        {#if tab !== 'explore' && tab !== 'quiz'}
          <div class="play-bar">
            <button onclick={() => { stopAutoPlay(); stepItem(-1) }}>◀ 上一组</button>
            <button class:on={autoPlay} onclick={toggleAutoPlay}>{autoPlay ? '⏸ 停止' : '▶ 轮播'}</button>
            <button onclick={() => { stopAutoPlay(); stepItem(1) }}>下一组 ▶</button>
          </div>
        {/if}
      </div>
    </div>

    <!-- RIGHT: Info / Explorer / Quiz -->
    <div class="zp-info">
      {#if tab === 'explore'}
        {@const b = BRANCHES[exploreBranch]}
        <div class="banner" style="border-left-color:{ELEMENTS[b.el].color}">
          <h3>单支关系透视：{b.char} <span class="py">{b.py}</span></h3>
          <p>{ELEMENTS[b.el].name} · {b.role} · {b.month} · 掌诀「{b.finger}」</p>
        </div>

        <div class="chip-row">
          {#each BRANCHES as x (x.id)}
            <button class="chip" class:on={x.id === exploreBranch} onclick={() => { exploreBranch = x.id; runAnim(false) }}>
              {x.char}<span class="py"> {x.py}</span>
            </button>
          {/each}
        </div>

        <div class="rel-list">
          <button class="rel-row" onclick={() => { const idx = MODULES.chong.items.findIndex((it) => !it.allPairs && it.branches?.includes(exploreBranch)); switchTab('chong', Math.max(0, idx)) }}>
            <span class="rb" style="background:#c53d2f">六冲</span>
            <span class="rt"><b>{b.char}{BRANCHES[exploreRel.chong].char}冲</b> · 正对面 180°</span>
            <span class="rv">{BRANCHES[exploreRel.chong].char}</span>
          </button>
          <button class="rel-row" onclick={() => { const idx = MODULES.liuhe.items.findIndex((it) => !it.allPairs && it.branches?.includes(exploreBranch)); switchTab('liuhe', Math.max(0, idx)) }}>
            <span class="rb" style="background:#b57c1e">六合</span>
            <span class="rt"><b>{exploreRel.liuheItem.name}</b> · 水平平行线</span>
            <span class="rv">{BRANCHES[exploreRel.liuhePartner].char}</span>
          </button>
          <button class="rel-row" onclick={() => { const idx = MODULES.sanhe.items.findIndex((it) => it.branches?.includes(exploreBranch)); switchTab('sanhe', Math.max(0, idx)) }}>
            <span class="rb" style="background:#2a7f62">三合</span>
            <span class="rt"><b>{exploreRel.sanheItem.name}</b> · {exploreRel.sanheItem.centerSub}</span>
            <span class="rv">{exploreRel.sanheItem.branches!.map((i) => BRANCHES[i].char).join('·')}</span>
          </button>
          <button class="rel-row" onclick={() => { const idx = MODULES.sanhui.items.findIndex((it) => !it.allArcs && it.branches?.includes(exploreBranch)); switchTab('sanhui', Math.max(0, idx)) }}>
            <span class="rb" style="background:#2b6cb0">三会</span>
            <span class="rt"><b>{exploreRel.sanhuiItem.name}</b> · {exploreRel.sanhuiItem.centerSub}</span>
            <span class="rv">{exploreRel.sanhuiItem.branches!.map((i) => BRANCHES[i].char).join('·')}</span>
          </button>
          <button class="rel-row" onclick={() => { const idx = MODULES.xing.items.findIndex((it) => it.branches?.includes(exploreBranch)); switchTab('xing', Math.max(0, idx)) }}>
            <span class="rb" style="background:#8a4ca1">相刑</span>
            <span class="rt"><b>{exploreRel.xingItem.name}</b>（{exploreRel.xingItem.tag}）</span>
            <span class="rv">{exploreRel.xingItem.xingType === 'self' ? `${b.char}自刑` : exploreRel.xingItem.branches!.map((i) => BRANCHES[i].char).join('→')}</span>
          </button>
        </div>

      {:else if tab === 'quiz'}
        {@const dict = quizCurrent?.kind === 'stem' ? STEMS : BRANCHES}
        <div class="banner" style="border-left-color:var(--zhu)">
          <h3>干支记忆闯关 <span class="py">Jìyì Chuǎngguān</span></h3>
          <p>先在脑中画出几何图形，再直接点击左侧图中的字作答！</p>
        </div>

        <div class="chip-row">
          {#each [
            ['all', '全部混合'], ['tg_he', '天干五合'], ['tg_chong', '天干四冲'],
            ['chong', '地支六冲'], ['liuhe', '地支六合'], ['sanhe', '地支三合'],
            ['sanhui', '地支三会'], ['xing', '地支相刑'],
          ] as [k, lbl] (k)}
            <button class="chip" class:on={quizFilter === k} onclick={() => { quizFilter = k; generateQuestion() }}>{lbl}</button>
          {/each}
        </div>

        <div class="q-stats">
          <span>🔥 连对：{quizStreak}</span>
          <span>✅ 正确率：{quizRate}%（{quizCorrect}/{quizTotal}）</span>
        </div>

        {#if quizCurrent}
          <div class="q-prompt">
            <div>{quizCurrent.prompt}</div>
            <div class="q-hint">{quizCurrent.hint}</div>
          </div>

          {#if quizAnswered}
            <div class="q-fb" class:ok={quizLastCorrect} class:err={!quizLastCorrect}>
              {#if quizLastCorrect}
                <b>🎉 答对了！</b> {quizCurrent.explain}
              {:else if quizLastPicked === null}
                <b>💡 参考答案：</b> 正确答案是「{quizCurrent.answers.map((i) => dict[i].char).join('、')}」。{quizCurrent.explain}
              {:else}
                <b>💡 差一点！</b> 你点了「{dict[quizLastPicked].char}」，正确答案是「{quizCurrent.answers.map((i) => dict[i].char).join('、')}」。{quizCurrent.explain}
              {/if}
            </div>
          {/if}

          <div class="q-acts">
            <button class="ubtn pri" onclick={generateQuestion}>{quizAnswered ? '下一题 ▶' : '换一题 ↻'}</button>
            {#if !quizAnswered}
              <button class="ubtn" onclick={() => { quizAnswered = true; quizLastCorrect = false; quizLastPicked = null; quizStreak = 0; runAnim(false) }}>看参考答案</button>
            {/if}
          </div>
        {/if}

      {:else if activeMod && activeItem}
        <div class="banner" style="border-left-color:{activeMod.accent}">
          <h3>{activeMod.title} <span class="py">{activeMod.py}</span></h3>
          <div class="rhyme">{activeMod.rhyme}</div>
          <p>{activeMod.summary}</p>
        </div>

        <div class="card-grid" style="--ac:{activeMod.accent}">
          {#each activeMod.items as it, idx (it.id)}
            <button class="icard" class:on={idx === itemIdx} onclick={() => { stopAutoPlay(); itemIdx = idx; sanheSubMode = 'full'; runAnim(false) }}>
              <div class="ic-top">
                <b>{it.name}</b>
                <span>{it.tag}</span>
              </div>
              <div class="ic-py py">{it.py}</div>
            </button>
          {/each}
        </div>

        <div class="detail">
          <div class="d-hd">
            <b style="color:{activeMod.accent}">{activeItem.name} <span class="py">{activeItem.py}</span></b>
            {#if app.lib && onSearchTerm}
              <button
                class="search-lib"
                title="直接去当前书库搜索梁湘润原文"
                onclick={() => onSearchTerm?.(activeItem.searchTerm)}
              >
                📖 在书库中搜「{activeItem.searchTerm}」→
              </button>
            {/if}
          </div>

          {#if tab === 'sanhe'}
            <div class="chip-row" style="margin-bottom:8px">
              {#each [['full', '完整三合'], ['shengban', '生地半合'], ['muban', '墓地半合'], ['gong', '暗拱（缺中神）']] as [k, lbl] (k)}
                <button class="chip" class:on={sanheSubMode === k} onclick={() => { sanheSubMode = k as any; runAnim(false) }}>{lbl}</button>
              {/each}
            </div>
          {/if}

          <div class="steps">
            {#each activeItem.steps as s, i (i)}
              <div class="step"><i style="background:{activeMod.accent}">{i + 1}</i><span>{s}</span></div>
            {/each}
          </div>

          <div class="liang">
            <b>📖 梁湘润子平法要点：</b>{activeItem.liang}
          </div>
        </div>
      {/if}
    </div>
  </div>
  </div>

  <!-- Bottom Liang Xiangrun Quick Reference Cards -->
  <section class="zp-cheat">
    <div class="cheat-hd">
      <h2>
        梁湘润《子平法》干支合冲刑会 · 核心心法速查
        <span class="py">Liáng Xiāngrùn Zǐpíngfǎ Xīnfǎ</span>
      </h2>
      <span class="cheat-keys">快捷键：← / → 切换 · 空格 轮播 · P 拼音 · R 重播 · Esc 返回</span>
    </div>
    <div class="cheat-grid">
      <div class="cheat-card">
        <h3>✨ 天干合冲要诀</h3>
        <ul>
          <li><b>五合</b>：甲己土、乙庚金、丙辛水、丁壬木、戊癸火（合化按「土→金→水→木→火」相生）。</li>
          <li><b>四冲</b>：甲庚、乙辛、丙壬、丁癸（同性直克，戊己居中央不冲）。</li>
          <li>天干明露在表面，合冲往往最先应验于人际与外在事件。</li>
        </ul>
      </div>
      <div class="cheat-card">
        <h3>⚖️ 地支力量大小排序</h3>
        <p><b>三会（方局）＞ 三合（局）＞ 六合</b></p>
        <ul>
          <li>三会同季同方，三字连气，力量最大。</li>
          <li>三合以「中神（子午卯酉）」为核心，长生→帝旺→墓库齐聚成局。</li>
          <li>六合重在阴阳贴合，合而不化时常论「合绊」。</li>
        </ul>
      </div>
      <div class="cheat-card">
        <h3>🛡️ 贪合忘冲 & 不论吉凶</h3>
        <ul>
          <li><b>贪合忘冲</b>：原局相冲遇旁合可牵制减力，但并非完全消灭，岁运引动仍发。</li>
          <li><b>合未必吉、冲未必凶</b>：冲去忌神反为喜，合住用神反为绊，全看用神喜忌。</li>
        </ul>
      </div>
      <div class="cheat-card">
        <h3>🧠 一眼记住「几何图形」</h3>
        <ul>
          <li><b>天干五合 / 地支六冲</b>：穿过圆心的 180° 直线</li>
          <li><b>天干四冲</b>：东西横克 + 南北竖克，中央戊己不动</li>
          <li><b>地支六合</b>：6 条水平平行线（掌诀左右齐平）</li>
          <li><b>三合 / 三会 / 相刑</b>：等边三角 / 四季连弧 / 3×4 落单自刑</li>
        </ul>
      </div>
    </div>
  </section>
</div>

<style>
  .zp-screen {
    position: fixed;
    inset: 0;
    z-index: 260;
    overflow-y: auto;
    background:
      radial-gradient(circle at 12% 10%, rgba(184, 59, 42, 0.05), transparent 36%),
      radial-gradient(circle at 88% 85%, rgba(35, 95, 164, 0.05), transparent 40%),
      var(--bg);
    color: var(--fg);
  }
  .zp-screen.hide-py :global(.py) {
    display: none;
  }
  .py {
    font-family: var(--font-ui);
    font-size: 0.74em;
    font-weight: 500;
    color: var(--fg-faint);
    letter-spacing: 0.02em;
  }

  /* Header */
  .zp-header {
    max-width: 1240px;
    margin: 0 auto;
    padding: 18px 20px 10px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .zp-brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .zp-seal {
    width: 46px;
    height: 46px;
    border-radius: 10px;
    background: var(--zhu);
    color: #fffaf4;
    font-family: var(--font-doc);
    display: grid;
    place-items: center;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: 1px;
    box-shadow: 0 4px 12px rgba(184, 59, 42, 0.25);
    border: 2px solid var(--zhu-dim);
    flex-shrink: 0;
  }
  .zp-btext h1 {
    font-family: var(--font-doc);
    font-size: 1.4rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: 10px;
    flex-wrap: wrap;
  }
  .zp-btext p {
    font-size: 0.86rem;
    color: var(--fg-faint);
    margin: 2px 0 0;
  }

  .zp-utils {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .ubtn {
    padding: 7px 13px;
    border: 1px solid var(--line);
    background: var(--bg-2);
    color: var(--fg);
    border-radius: 999px;
    font-size: 0.84rem;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: 0.16s;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  }
  .ubtn:hover {
    border-color: var(--zhu-dim);
    transform: translateY(-1px);
  }
  .ubtn.on {
    background: var(--fg);
    color: var(--bg);
    border-color: var(--fg);
  }
  .ubtn.pri {
    background: var(--zhu);
    color: #fff;
    border-color: var(--zhu);
  }
  .ubtn.pri:hover {
    filter: brightness(1.07);
    color: #fff;
  }
  .ubtn.back {
    border-color: var(--zhu-dim);
    color: var(--zhu);
    background: var(--zhu-glow);
    font-weight: 600;
  }
  .ubtn.back:hover {
    background: var(--zhu);
    color: #fff;
  }

  /* Two-line Pill Nav Bar */
  .zp-nav {
    max-width: 1240px;
    margin: 0 auto;
    padding: 6px 20px 14px;
  }
  .zp-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: 6px;
    background: var(--bg-hover);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 6px;
  }
  .zsep {
    width: 1px;
    background: var(--line);
    margin: 6px 2px;
    align-self: stretch;
  }
  @media (max-width: 900px) {
    .zsep { display: none; }
  }
  .ztab {
    flex: 1 1 98px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 9px 8px;
    border-radius: 10px;
    color: var(--fg-dim);
    transition: 0.18s;
    white-space: nowrap;
  }
  .zt-main {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 0.88rem;
    font-weight: 600;
  }
  .zt-main i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;
  }
  .zt-sub {
    font-size: 0.7rem;
    font-weight: 400;
    opacity: 0.78;
  }
  .ztab:hover {
    color: var(--fg);
    background: var(--bg-2);
    opacity: 0.92;
  }
  .ztab.on {
    background: var(--bg-3);
    color: var(--fg);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }

  /* Main Stage Wrapper */
  .zp-main {
    max-width: 1240px;
    margin: 0 auto;
    padding: 0 20px 28px;
  }
  .zp-grid {
    display: grid;
    grid-template-columns: minmax(360px, 540px) minmax(320px, 1fr);
    gap: 20px;
    align-items: start;
  }
  @media (max-width: 960px) {
    .zp-grid {
      grid-template-columns: 1fr;
    }
  }

  .zp-stage {
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 16px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.07);
    position: sticky;
    top: 14px;
  }
  @media (max-width: 960px) {
    .zp-stage {
      position: static;
    }
  }

  .zp-info {
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.07);
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  /* Bottom Cheat Sheet */
  .zp-cheat {
    max-width: 1240px;
    margin: 0 auto 44px;
    padding: 0 20px;
  }
  .cheat-hd {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }
  .cheat-hd h2 {
    font-family: var(--font-doc);
    font-size: 1.12rem;
    margin: 0;
  }
  .cheat-keys {
    font-size: 0.8rem;
    color: var(--fg-faint);
  }
  .cheat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 14px;
  }
  .cheat-card {
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 14px 16px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  }
  .cheat-card h3 {
    font-size: 0.95rem;
    margin: 0 0 6px;
  }
  .cheat-card p,
  .cheat-card li {
    font-size: 0.82rem;
    color: var(--fg-dim);
    line-height: 1.6;
  }
  .cheat-card ul {
    padding-left: 18px;
    margin: 4px 0 0;
  }
  .stage-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }
  .seg {
    display: inline-flex;
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 2px;
  }
  .seg button {
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .seg button.on {
    background: var(--bg-3);
    color: var(--fg);
    font-weight: 600;
  }
  .obtn {
    padding: 4px 9px;
    border: 1px solid var(--line);
    background: var(--bg-2);
    border-radius: 999px;
    font-size: 11px;
    color: var(--fg-dim);
  }
  .obtn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .obtn:hover:not(:disabled) {
    border-color: var(--zhu-dim);
    color: var(--zhu);
  }

  .svg-box {
    width: 100%;
    aspect-ratio: 1 / 1;
    background: var(--bg-2);
    border: 1px solid var(--line-soft);
    border-radius: 8px;
    overflow: hidden;
    user-select: none;
  }
  .svg-box svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .zp-node {
    cursor: pointer;
    transition: opacity 0.22s;
  }
  :global(.zp-node.dimmed) {
    opacity: 0.27;
  }
  :global(.zp-node.active-node .node-c) {
    stroke-width: 3.5;
  }
  .node-ch {
    font-family: var(--font-doc);
    font-weight: 700;
    font-size: 20px;
    text-anchor: middle;
    dominant-baseline: central;
    pointer-events: none;
  }
  .node-py {
    font-size: 10px;
    font-weight: 600;
    text-anchor: middle;
    fill: var(--fg-faint);
    pointer-events: none;
  }
  .node-meta {
    font-size: 9px;
    text-anchor: middle;
    fill: var(--fg-faint);
    pointer-events: none;
  }
  .center-callout-title {
    font-family: var(--font-doc);
    font-size: 20px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--fg);
    paint-order: stroke;
    stroke: var(--bg-2);
    stroke-width: 6px;
    stroke-linejoin: round;
  }
  .center-callout-sub {
    font-size: 11px;
    text-anchor: middle;
    fill: var(--fg-dim);
    paint-order: stroke;
    stroke: var(--bg-2);
    stroke-width: 4.5px;
    stroke-linejoin: round;
  }

  .stage-foot {
    margin-top: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .el-leg {
    display: flex;
    gap: 8px;
    font-size: 11px;
    color: var(--fg-faint);
  }
  .el-leg span {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }
  .el-leg i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }
  .play-bar {
    display: flex;
    gap: 4px;
  }
  .play-bar button {
    padding: 4px 8px;
    border: 1px solid var(--line);
    background: var(--bg-2);
    border-radius: 6px;
    font-size: 11.5px;
    color: var(--fg-dim);
  }
  .play-bar button:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
  .play-bar button.on {
    background: var(--zhu);
    color: #fff;
    border-color: var(--zhu);
  }

  .banner {
    background: var(--bg);
    border: 1px solid var(--line);
    border-left: 4px solid var(--zhu);
    border-radius: 10px;
    padding: 14px 16px;
  }
  .banner h3 {
    font-family: var(--font-doc);
    font-size: 17px;
    margin: 0 0 6px;
  }
  .banner .rhyme {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--zhu);
    margin: 5px 0;
  }
  .banner p {
    font-size: 13px;
    color: var(--fg-dim);
    margin: 0;
    line-height: 1.7;
  }

  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
    gap: 9px;
  }
  .icard {
    border: 1px solid var(--line);
    background: var(--bg-3);
    border-radius: 9px;
    padding: 10px 12px;
    text-align: left;
    transition: 0.14s;
  }
  .icard:hover {
    border-color: var(--zhu-dim);
  }
  .icard.on {
    border-color: var(--ac, var(--zhu));
    background: var(--zhu-glow);
  }
  .ic-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 14px;
  }
  .ic-top span {
    font-size: 11px;
    color: var(--fg-faint);
  }
  .ic-py {
    font-size: 11.5px;
    margin-top: 3px;
  }

  .detail {
    border: 1px solid var(--line);
    background: var(--bg);
    border-radius: 10px;
    padding: 15px 17px;
  }
  .d-hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 10px;
    font-family: var(--font-doc);
    font-size: 17px;
  }
  .search-lib {
    font-family: var(--font-ui);
    font-size: 12.5px;
    padding: 5px 12px;
    border-radius: 999px;
    border: 1px solid var(--zhu-dim);
    color: var(--zhu);
    background: var(--zhu-glow);
    transition: 0.14s;
  }
  .search-lib:hover {
    background: var(--zhu);
    color: #fff;
  }

  .steps {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .step {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    background: var(--bg-2);
    border: 1px solid var(--line-soft);
    border-radius: 8px;
    padding: 9px 12px;
    font-size: 13.5px;
    line-height: 1.65;
  }
  .step i {
    font-style: normal;
    width: 21px;
    height: 21px;
    border-radius: 50%;
    color: #fff;
    font-size: 11.5px;
    font-weight: 700;
    display: grid;
    place-items: center;
    flex: none;
    margin-top: 2px;
  }
  .liang {
    margin-top: 11px;
    padding: 11px 13px;
    border-radius: 8px;
    background: var(--zhu-glow);
    border: 1px dashed var(--zhu-dim);
    font-size: 13px;
    line-height: 1.7;
    color: var(--fg-dim);
  }
  .liang b {
    color: var(--zhu);
  }

  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .chip {
    padding: 4px 9px;
    border: 1px solid var(--line);
    background: var(--bg-3);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--fg-dim);
  }
  .chip.on {
    background: var(--fg);
    color: var(--bg);
    border-color: var(--fg);
  }

  .rel-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .rel-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 11px;
    border: 1px solid var(--line);
    background: var(--bg-3);
    border-radius: 8px;
    text-align: left;
  }
  .rel-row:hover {
    background: var(--bg-hover);
  }
  .rb {
    font-size: 11px;
    font-weight: 700;
    color: #fff;
    padding: 2px 8px;
    border-radius: 5px;
    flex: none;
  }
  .rt {
    flex: 1;
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .rt b {
    color: var(--fg);
  }
  .rv {
    font-family: var(--font-doc);
    font-size: 14px;
    font-weight: 700;
    color: var(--zhu);
  }

  .q-stats {
    display: flex;
    gap: 10px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .q-stats span {
    background: var(--bg);
    border: 1px solid var(--line);
    padding: 4px 10px;
    border-radius: 999px;
  }
  .q-prompt {
    background: var(--bg);
    border: 1.5px solid var(--jin);
    border-radius: 8px;
    padding: 13px 14px;
    font-size: 14px;
    font-weight: 600;
  }
  .q-hint {
    font-size: 12px;
    font-weight: 400;
    color: var(--fg-faint);
    margin-top: 5px;
  }
  .q-fb {
    padding: 10px 12px;
    border-radius: 7px;
    font-size: 12.5px;
  }
  .q-fb.ok {
    background: rgba(47, 133, 90, 0.14);
    border: 1px solid rgba(47, 133, 90, 0.45);
  }
  .q-fb.err {
    background: rgba(197, 61, 47, 0.13);
    border: 1px solid rgba(197, 61, 47, 0.45);
  }
  .q-acts {
    display: flex;
    gap: 8px;
  }
</style>
