<script lang="ts">
  import { app } from '../state.svelte'
  import { buildThread, kindSummary, type SentenceKind } from '../thread'

  let open = $state(false)

  const nodes = $derived.by(() => {
    if (!app.hits.length || !app.lib) return []
    return buildThread(app.hits, app.lib.books.map((b) => b.name))
  })

  const summary = $derived(kindSummary(nodes))
  const maxKinds = $derived(summary.slice(0, 4))

  const KIND_COLOR: Record<SentenceKind, string> = {
    定义: 'var(--zhu)',
    举例: 'var(--qing)',
    推论: 'var(--jin)',
    转折: '#a67c8a',
    设问: '#8a9c6f',
    论述: 'var(--fg-faint)',
  }

  function jump(b: number, page: number) {
    const el = document.querySelector(`[data-b="${b}"][data-p="${page}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
</script>

{#if nodes.length >= 2}
  <div class="wrap">
    <button class="hd" onclick={() => (open = !open)} aria-expanded={open}>
      <span class="arrow" class:open>▸</span>
      <span class="t">论述脉络</span>
      <span class="sub">按书中顺序看作者怎么讲</span>
      <span class="kinds">
        {#each maxKinds as k (k.kind)}
          <em style="color:{KIND_COLOR[k.kind]}">{k.kind}{k.n}</em>
        {/each}
      </span>
    </button>

    {#if open}
      <div class="body">
        {#each nodes as n, i (n.b + ':' + n.page)}
          {#if i === 0 || nodes[i - 1].b !== n.b}
            <div class="book">{n.book}</div>
          {/if}
          <button class="node" onclick={() => jump(n.b, n.page)} title="跳到这一页">
            <span class="dot" style="background:{KIND_COLOR[n.kind]}"></span>
            <span class="idx">{i + 1}</span>
            <span class="pg">{n.page}</span>
            <span class="kind" style="color:{KIND_COLOR[n.kind]}">{n.kind}</span>
            <span class="s">{n.sentence}</span>
            {#if n.n > 1}<span class="cnt">{n.n}</span>{/if}
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .wrap {
    max-width: var(--read-w);
    margin: 0 auto;
    border-bottom: 1px solid var(--line-soft);
  }
  .hd {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 7px 14px;
    text-align: left;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .hd:hover {
    background: var(--bg-2);
    color: var(--fg-dim);
  }
  .arrow {
    display: inline-block;
    font-size: 9px;
    transition: transform 0.16s;
    color: var(--zhu);
  }
  .arrow.open {
    transform: rotate(90deg);
  }
  .t {
    letter-spacing: 0.1em;
  }
  .sub {
    opacity: 0.7;
  }
  .kinds {
    margin-left: auto;
    display: flex;
    gap: 8px;
  }
  .kinds em {
    font-style: normal;
    font-size: 9.5px;
    font-family: var(--font-mono);
    opacity: 0.85;
  }

  .body {
    padding: 2px 14px 10px;
  }
  .book {
    margin: 8px 0 5px;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .node {
    display: flex;
    align-items: baseline;
    gap: 7px;
    width: 100%;
    padding: 4px 8px 4px 4px;
    margin: 0 -4px;
    border-radius: 4px;
    text-align: left;
    font-size: 11.5px;
    color: var(--fg-dim);
  }
  .node:hover {
    background: var(--bg-3);
    color: var(--fg);
  }
  .dot {
    flex: none;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    transform: translateY(-2px);
  }
  .idx {
    flex: none;
    width: 16px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    font-size: 9.5px;
  }
  .pg {
    flex: none;
    width: 34px;
    font-family: var(--font-mono);
    font-size: 9.5px;
    color: var(--fg-faint);
  }
  .kind {
    flex: none;
    width: 32px;
    font-size: 10.5px;
    font-family: var(--font-doc);
  }
  .s {
    flex: 1;
    min-width: 0;
    font-family: var(--font-doc);
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cnt {
    flex: none;
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--zhu);
    opacity: 0.8;
  }
</style>
