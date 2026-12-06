<script lang="ts">
  import { app } from '../state.svelte'
  import { extractKeyPoints } from '../keypoints'

  let showAll = $state(false)

  const points = $derived.by(() => {
    if (!app.lib || !app.hits.length || !app.terms.length) return []
    return extractKeyPoints(app.lib, app.hits, app.terms, 6)
  })

  const shown = $derived(showAll ? points : points.slice(0, 3))

  function jump(b: number, page: number) {
    const el = document.querySelector(`[data-b="${b}"][data-p="${page}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
</script>

{#if points.length}
  <div class="wrap">
    <div class="hd">
      <span class="t">要点</span>
      <span class="sub">从命中里挑出最值得读的几句</span>
    </div>
    {#each shown as p, i (p.text + p.page)}
      <button class="pt" onclick={() => jump(app.lib!.books.findIndex((b) => b.name === p.book), p.page)}>
        <span class="idx">{i + 1}</span>
        <span class="body">
          <span class="txt">{p.text}</span>
          <span class="meta">
            {p.book}<em>第 {p.page} 页</em>
            {#each p.reasons as r (r)}<span class="why">{r}</span>{/each}
          </span>
        </span>
      </button>
    {/each}
    {#if points.length > 3}
      <button class="more" onclick={() => (showAll = !showAll)}>
        {showAll ? '收起' : `还有 ${points.length - 3} 条`}
      </button>
    {/if}
  </div>
{/if}

<style>
  .wrap {
    max-width: var(--read-w);
    margin: 6px auto 0;
    padding: 6px 14px 8px;
    border-bottom: 1px solid var(--line-soft);
  }
  .hd {
    display: flex;
    align-items: baseline;
    gap: 9px;
    margin-bottom: 6px;
    font-size: 10px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
  }
  .sub {
    letter-spacing: 0;
    opacity: 0.7;
  }
  .pt {
    display: flex;
    gap: 9px;
    width: 100%;
    padding: 7px 8px;
    margin: 0 -8px 2px;
    border-radius: 5px;
    text-align: left;
    transition: background 0.13s;
  }
  .pt:hover {
    background: var(--bg-2);
  }
  .idx {
    flex: none;
    width: 13px;
    font-family: var(--font-mono);
    font-size: 9.5px;
    color: var(--zhu);
    opacity: 0.8;
    padding-top: 2px;
  }
  .body {
    flex: 1;
    min-width: 0;
  }
  .txt {
    display: block;
    font-family: var(--font-doc);
    font-size: 13px;
    line-height: 1.75;
    color: var(--fg-dim);
  }
  .pt:hover .txt {
    color: var(--fg);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 3px;
    font-size: 10px;
    color: var(--fg-faint);
  }
  .meta em {
    font-style: normal;
    font-family: var(--font-mono);
    opacity: 0.8;
    margin-left: -3px;
  }
  .why {
    font-size: 9px;
    padding: 0 5px;
    border-radius: 8px;
    border: 1px solid var(--line);
    color: var(--fg-faint);
    font-family: var(--font-doc);
  }
  .pt:hover .why {
    border-color: var(--zhu-dim);
    color: var(--zhu);
  }
  .more {
    margin-top: 3px;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .more:hover {
    color: var(--zhu);
  }
</style>
