<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms, type TermDef } from '../terms'
  import { buildQuiz, buildSectionQuiz, type Question } from '../quiz'
  import { detectSections, type Section } from '../sections'
  import { verdict, saveAttempt, lastFor, sectionKey, type Attempt } from '../mastery'
  import { sfx } from '../sound'
  import { logAnswer } from '../studyLog'

  type Phase = 'setup' | 'playing' | 'done'

  let phase = $state<Phase>('setup')
  let terms = $state<TermDef[]>([])
  let sections = $state<Section[]>([])
  let chosen = $state<Section | null>(null)
  let count = $state(10)
  let questions = $state<Question[]>([])
  let idx = $state(0)
  let picked = $state<string | null>(null)
  let right = $state(0)
  let wrongList = $state<Question[]>([])
  let scope = $state('')
  let scopeKey = $state('')
  let loading = $state(true)
  let warn = $state('')

  $effect(() => {
    const lib = app.lib
    if (!lib) return
    const t = setTimeout(() => {
      terms = extractTerms(lib, 400)
      sections = detectSections(lib.pages)
      loading = false
    }, 30)
    return () => clearTimeout(t)
  })

  const q = $derived(questions[idx] ?? null)
  const total = $derived(questions.length)
  const ratio = $derived(total ? right / total : 0)
  const judge = $derived(verdict(ratio))

  function bookNameOf(i: number): string {
    return app.lib?.books[i]?.name ?? '未知'
  }

  /** 这一章上一次的成绩，用于列表里「上次 7/10」 */
  function lastOf(s: Section): Attempt | null {
    return lastFor(sectionKey(bookNameOf(s.book), s.title, s.from))
  }

  function begin(sec: Section | null, n = count) {
    const lib = app.lib
    if (!lib) return
    let qs: Question[] = []
    if (sec) {
      qs = buildSectionQuiz(terms, lib.pages, sec, bookNameOf(sec.book), n)
      scope = sec.title
      scopeKey = sectionKey(bookNameOf(sec.book), sec.title, sec.from)
    } else {
      qs = buildQuiz(terms, n)
      scope = '全书随机'
      scopeKey = `全书／${lib.name}`
    }
    if (!qs.length) {
      warn = sec
        ? '这一章能出题的术语不够（至少 2 个）。换一章，或直接用全书随机。'
        : '术语太少（至少 4 个），凑不成选择题。'
      return
    }
    warn = ''
    questions = qs
    idx = 0
    right = 0
    picked = null
    wrongList = []
    phase = 'playing'
  }

  $effect(() => {
    // 答完最后一题即结算，并把成绩记下来
    if (phase === 'playing' && total > 0 && idx >= total) {
      phase = 'done'
      if (scopeKey) {
        saveAttempt({ key: scopeKey, book: scope, title: scope, at: Date.now(), right, total })
      }
    }
  })

  function choose(opt: string) {
    if (picked || !q) return
    picked = opt
    const ok = opt === q.answer
    logAnswer('quiz', ok, q.term)
    if (ok) {
      right++
      sfx.good(right)
    } else {
      wrongList = [...wrongList, q]
      sfx.bad()
    }
    setTimeout(() => {
      idx++
      picked = null
    }, ok ? 620 : 1600)
  }

  function again() {
    if (chosen) begin(chosen)
    else begin(null)
  }

  function retryWrong() {
    if (!wrongList.length) return
    questions = [...wrongList]
    idx = 0
    right = 0
    wrongList = []
    picked = null
    phase = 'playing'
  }

  function onKey(e: KeyboardEvent) {
    if (phase === 'setup' && e.key === 'Enter' && chosen) {
      e.preventDefault()
      begin(chosen)
      return
    }
    if (!q || picked) return
    const n = Number(e.key)
    if (n >= 1 && n <= 4 && q.options[n - 1]) {
      e.preventDefault()
      choose(q.options[n - 1])
    }
  }
</script>

<svelte:window onkeydown={onKey} />

{#if !app.lib}
  <div class="msg">先选一个书库文件夹。</div>
{:else if loading}
  <div class="msg">正在切章…</div>
{:else if phase === 'setup'}
  <div class="setup">
    <p class="lead">
      选一章，只考这一章。<br />
      <span class="sm">题从本章的术语和原文里出，干扰项也是本章的邻居词——考的是你有没有真分辨。</span>
    </p>

    <div class="pick">
      <span class="lab">题量</span>
      <button class="chip" class:on={count === 10} onclick={() => (count = 10)}>10 题</button>
      <button class="chip" class:on={count === 20} onclick={() => (count = 20)}>20 题</button>
    </div>

    {#if sections.length}
      <div class="list">
        {#each sections as s (s.book + ':' + s.from + ':' + s.title)}
          {@const last = lastOf(s)}
          <button
            class="sec"
            class:on={chosen === s}
            onclick={() => {
              chosen = s
              warn = ''
            }}
            ondblclick={() => begin(s)}
          >
            <span class="st">{s.title}</span>
            <span class="sm2">
              {bookNameOf(s.book)} · p{s.from}–{s.to} · {s.chars} 字
              {#if last}· 上次 {last.right}/{last.total}{/if}
            </span>
          </button>
        {/each}
      </div>
      <button class="go" disabled={!chosen} onclick={() => chosen && begin(chosen)}>
        {#if chosen}开始测《{chosen.title}》{:else}先选一章{/if}
      </button>
    {:else}
      <div class="msg2">
        这本书没切出章节——多半是扫描版没有小标题行。<br />
        可以先全书出题，或者换有文字层、带章节标题的版本。
      </div>
    {/if}

    {#if warn}<div class="warn">{warn}</div>{/if}

    <button class="ghost" onclick={() => begin(null)}>全书随机 {count} 题</button>
  </div>
{:else if phase === 'done'}
  <div class="result">
    <div class="verdict" data-tone={judge.tone}>{judge.label}</div>
    <div class="rate">
      <em>{Math.round(ratio * 100)}%</em>
      <span>{right} / {total} 正确 · {scope}</span>
    </div>
    <p class="hint">{judge.hint}</p>

    {#if wrongList.length}
      <div class="wrongs">
        <div class="wh">错的 {wrongList.length} 题</div>
        {#each wrongList as w (w.term + w.prompt)}
          <div class="wrow">
            <div class="wq">{w.ask}</div>
            <div class="wp">{w.prompt}</div>
            <div class="wa">应作：{w.answer.length > 30 ? w.answer.slice(0, 30) + '…' : w.answer}</div>
            {#if w.source}
              <div class="ws">原句：{w.source}</div>
            {/if}
            <div class="wm">{w.book} · 第 {w.page} 页</div>
          </div>
        {/each}
      </div>
    {/if}

    <div class="acts">
      {#if wrongList.length}
        <button class="go" onclick={retryWrong}>只练错题</button>
      {/if}
      <button class="ghost" onclick={again}>再来一轮</button>
      <button class="ghost" onclick={() => (phase = 'setup')}>换一章</button>
      <button class="ghost" onclick={() => (app.modal = 'cards')}>去抽认卡</button>
    </div>
  </div>
{:else if q}
  <div class="hud">
    <span>第 {idx + 1} / {total} 题</span>
    <span class="pbar"><i style="width:{((idx + 1) / total) * 100}%"></i></span>
    <span>正确 {right}</span>
  </div>

  <div class="stem">
    <div class="ask">{q.ask}{q.kind === 'cloze' ? '（原文挖空）' : ''}</div>
    <div class="prompt" class:small={q.prompt.length > 20}>{q.prompt}</div>
  </div>

  <div class="opts">
    {#each q.options as opt, i (opt)}
      <button
        class="opt"
        class:right={picked && opt === q.answer}
        class:wrong={picked === opt && opt !== q.answer}
        class:muted={picked && opt !== q.answer && picked !== opt}
        onclick={() => choose(opt)}
        disabled={!!picked}
      >
        <span class="ix">{i + 1}</span>
        <span class="tx">{opt}</span>
      </button>
    {/each}
  </div>

  <div class="srcline">{q.book} · 第 {q.page} 页 · {scope}</div>
{/if}

<style>
  .msg {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 2;
  }
  .sm {
    font-size: 11.5px;
    color: var(--fg-faint);
  }

  /* ── 选题 ── */
  .setup {
    padding: 2px 0 6px;
  }
  .lead {
    margin: 0 0 14px;
    font-size: 13px;
    line-height: 1.9;
    color: var(--fg-dim);
  }
  .pick {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }
  .lab {
    font-size: 10.5px;
    color: var(--fg-faint);
    letter-spacing: 0.08em;
  }
  .chip {
    padding: 4px 12px;
    border: 1px solid var(--line);
    border-radius: 20px;
    font-size: 11.5px;
    color: var(--fg-dim);
  }
  .chip.on {
    border-color: var(--accent-dim);
    color: var(--accent);
    background: var(--zhu-glow);
  }
  .list {
    max-height: 42vh;
    overflow: auto;
    border-top: 1px solid var(--line-soft);
    border-bottom: 1px solid var(--line-soft);
    margin-bottom: 14px;
  }
  .sec {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    text-align: left;
    padding: 9px 10px;
    border-bottom: 1px solid var(--line-soft);
    transition: 0.1s;
  }
  .sec:last-child {
    border-bottom: none;
  }
  .sec:hover {
    background: var(--bg-3);
  }
  .sec.on {
    background: var(--zhu-glow);
    box-shadow: inset 2px 0 0 var(--accent);
  }
  .st {
    font-family: var(--font-doc);
    font-size: 14px;
    color: var(--fg);
  }
  .sm2 {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .warn {
    margin: 0 0 10px;
    padding: 8px 10px;
    border-left: 2px solid var(--accent);
    background: var(--zhu-glow);
    font-size: 12px;
    color: var(--fg-dim);
  }
  .msg2 {
    font-size: 12px;
    line-height: 2;
    color: var(--fg-faint);
    padding: 14px 0;
  }

  /* ── 结算 ── */
  .result {
    text-align: center;
    padding: 6px 0;
  }
  .verdict {
    font-family: var(--font-doc);
    font-size: 20px;
    color: var(--fg);
    margin-bottom: 10px;
  }
  .verdict[data-tone='good'] {
    color: #3f6b33;
  }
  .verdict[data-tone='bad'] {
    color: var(--accent);
  }
  .rate {
    margin-bottom: 6px;
  }
  .rate em {
    display: block;
    font-style: normal;
    font-size: 40px;
    color: var(--accent);
    font-family: var(--font-mono);
    line-height: 1.05;
  }
  .rate span {
    font-size: 11px;
    color: var(--fg-faint);
  }
  .hint {
    margin: 6px 0 14px;
    font-size: 12px;
    color: var(--fg-faint);
  }
  .wrongs {
    text-align: left;
    max-height: 32vh;
    overflow: auto;
    border-top: 1px solid var(--line-soft);
    padding-top: 10px;
    margin-bottom: 12px;
  }
  .wh {
    font-size: 10.5px;
    color: var(--fg-faint);
    margin-bottom: 6px;
    letter-spacing: 0.08em;
  }
  .wrow {
    padding: 7px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .wq {
    font-size: 10px;
    color: var(--fg-faint);
  }
  .wp {
    font-family: var(--font-doc);
    font-size: 12.5px;
    color: var(--fg-dim);
    margin: 2px 0;
  }
  .wa {
    font-family: var(--font-doc);
    font-size: 12.5px;
    color: var(--accent);
  }
  .ws {
    font-family: var(--font-doc);
    font-size: 11.5px;
    color: var(--fg-faint);
    margin-top: 3px;
    line-height: 1.7;
  }
  .wm {
    font-size: 9.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin-top: 2px;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
  }
  .go {
    display: block;
    width: 100%;
    margin: 0 0 8px;
    padding: 9px 18px;
    border: 1px solid var(--accent-dim);
    border-radius: 6px;
    background: var(--zhu-glow);
    color: var(--accent);
    font-size: 13px;
    transition: 0.12s;
  }
  .acts .go {
    width: auto;
    margin: 0;
  }
  .go:hover:not(:disabled) {
    background: var(--accent);
    color: #fffdf6;
  }
  .go:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .ghost {
    display: block;
    width: 100%;
    padding: 7px 18px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .acts .ghost {
    width: auto;
  }
  .ghost:hover {
    background: var(--bg-3);
    color: var(--fg);
  }

  /* ── 答题 ── */
  .hud {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin-bottom: 16px;
  }
  .pbar {
    flex: 1;
    height: 2px;
    background: var(--line-soft);
    border-radius: 1px;
    overflow: hidden;
  }
  .pbar i {
    display: block;
    height: 100%;
    background: var(--accent-dim);
    transition: width 0.3s;
  }
  .stem {
    min-height: 96px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 16px 18px;
    background:
      radial-gradient(120% 100% at 50% 0%, rgba(205, 174, 116, 0.07), transparent 60%),
      var(--bg-3);
    border: 1px solid rgba(205, 174, 116, 0.22);
    border-radius: 8px;
    margin-bottom: 14px;
  }
  .ask {
    font-size: 10.5px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
  }
  .prompt {
    font-family: var(--font-doc);
    font-size: 19px;
    line-height: 1.7;
    color: var(--fg);
  }
  .prompt.small {
    font-size: 15px;
  }
  .opts {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .opt {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    text-align: left;
    font-family: var(--font-doc);
    font-size: 13.5px;
    line-height: 1.7;
    color: var(--fg);
    transition: 0.12s;
  }
  .opt:hover:not(:disabled) {
    background: var(--bg-3);
    border-color: var(--fg-dim);
    transform: translateX(2px);
  }
  .opt:disabled {
    cursor: default;
  }
  .ix {
    flex: none;
    width: 18px;
    height: 18px;
    display: grid;
    place-items: center;
    border-radius: 3px;
    background: var(--bg-2);
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .tx {
    flex: 1;
    min-width: 0;
  }
  .opt.right {
    border-color: #6f9c5a;
    background: rgba(111, 156, 90, 0.14);
    color: #3f6b33;
  }
  .opt.right .ix {
    background: #6f9c5a;
    color: #10180c;
  }
  .opt.wrong {
    border-color: #b35c58;
    background: rgba(179, 92, 88, 0.12);
    color: var(--accent);
  }
  .opt.wrong .ix {
    background: #b35c58;
    color: #1a0d0d;
  }
  .opt.muted {
    opacity: 0.42;
  }
  .srcline {
    margin-top: 12px;
    text-align: center;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
