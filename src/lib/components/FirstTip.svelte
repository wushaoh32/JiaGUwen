<script lang="ts">
  import { app } from '../state.svelte'

  const KEY = 'gsearch.tipsSeen'

  let show = $state(false)
  let step = $state(0)

  // 只在「示例书库」且第一次时提示
  $effect(() => {
    const isSample = app.lib?.name?.includes('示例') ?? false
    if (!isSample) return
    try {
      if (localStorage.getItem(KEY)) return
    } catch {}
    show = true
  })

  const tips = [
    { k: '点上面的「要点」', v: '直接跳到原文那一页' },
    { k: '用鼠标划选任意一个词', v: '立刻查它在全书怎么讲' },
    { k: '按 Ctrl+K', v: '打开全部功能' },
  ]

  function next() {
    if (step < tips.length - 1) {
      step++
    } else {
      dismiss()
    }
  }

  function dismiss() {
    show = false
    try {
      localStorage.setItem(KEY, '1')
    } catch {}
  }
</script>

{#if show}
  <div class="tip">
    <div class="lead">
      <span class="dot"></span>
      <b>这是示例书库</b>
      <span class="sm">3 本古籍节选，你可以随便试</span>
    </div>
    <div class="items">
      {#each tips as t, i (t.k)}
        <button class="item" class:on={i === step} onclick={() => (step = i)}>
          <span class="n">{i + 1}</span>
          <span class="k">{t.k}</span>
          <span class="v">{t.v}</span>
        </button>
      {/each}
    </div>
    <div class="acts">
      <button class="go" onclick={next}>{step < tips.length - 1 ? '下一条' : '开始用'}</button>
      <button class="skip" onclick={dismiss}>不用了</button>
    </div>
  </div>
{/if}

<style>
  .tip {
    max-width: var(--read-w);
    margin: 8px auto 0;
    padding: 11px 14px 10px;
    border: 1px solid var(--line);
    border-left: 2px solid var(--zhu);
    border-radius: 0 6px 6px 0;
    background: var(--bg-2);
  }
  .lead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 9px;
    font-size: 12px;
  }
  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--zhu);
    transform: translateY(-2px);
  }
  .lead b {
    color: var(--fg);
    font-weight: 600;
  }
  .sm {
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .items {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 9px;
  }
  .item {
    display: flex;
    align-items: baseline;
    gap: 8px;
    width: 100%;
    padding: 4px 7px;
    border-radius: 4px;
    text-align: left;
    font-size: 11.5px;
    opacity: 0.55;
    transition: 0.14s;
  }
  .item.on {
    opacity: 1;
    background: rgba(194, 90, 72, 0.07);
  }
  .item:hover {
    opacity: 1;
  }
  .n {
    flex: none;
    width: 13px;
    font-family: var(--font-mono);
    font-size: 9.5px;
    color: var(--zhu);
  }
  .k {
    flex: none;
    color: var(--fg);
  }
  .v {
    color: var(--fg-faint);
    font-size: 11px;
  }
  .acts {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .go {
    padding: 3px 14px;
    border-radius: 4px;
    background: var(--zhu);
    color: #fff;
    font-size: 11.5px;
  }
  .go:hover {
    background: var(--zhu-dim);
  }
  .skip {
    font-size: 11px;
    color: var(--fg-faint);
  }
  .skip:hover {
    color: var(--fg-dim);
  }
</style>
