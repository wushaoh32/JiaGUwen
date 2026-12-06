<script lang="ts">
  import { app } from '../state.svelte'
  import { splitHighlight } from '../text'
  import { toggleExcerpt } from '../storage'

  let bookIndex = $derived(app.readBook)
  let bookName = $derived(bookIndex >= 0 ? (app.lib?.books[bookIndex]?.name ?? '') : '')

  /** 该书所有页，按页码排序 */
  const pages = $derived.by(() => {
    if (!app.lib || bookIndex < 0) return []
    return app.lib.pages
      .filter((p) => p.b === bookIndex)
      .sort((a, b) => a.p - b.p)
  })

  /** 懒加载：先给这么多页，滚到底再加 */
  const CHUNK = 24
  let shown = $state(CHUNK)
  const visible = $derived(pages.slice(0, shown))
  const hasMore = $derived(shown < pages.length)

  let listEl = $state<HTMLElement | null>(null)

  function onScroll() {
    if (!listEl || !hasMore) return
    const { scrollTop, scrollHeight, clientHeight } = listEl
    if (scrollHeight - scrollTop - clientHeight < 600) {
      shown = Math.min(shown + CHUNK, pages.length)
    }
  }

  function jumpTo(page: number) {
    // 保证目标页在已渲染范围内
    const idx = pages.findIndex((p) => p.p === page)
    if (idx >= shown) shown = Math.min(idx + 4, pages.length)
    requestAnimationFrame(() => {
      const el = listEl?.querySelector(`[data-rp="${page}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function star(ex: { book: string; page: number; text: string }) {
    const added = toggleExcerpt({ ...ex, ts: Date.now() })
    app.excerptCount = added ? app.excerptCount + 1 : Math.max(0, app.excerptCount - 1)
  }

  let currentPage = $state(0)

  function trackPage() {
    if (!listEl) return
    const mid = listEl.scrollTop + listEl.clientHeight * 0.35
    let best = currentPage
    for (const el of listEl.querySelectorAll<HTMLElement>('[data-rp]')) {
      if (el.offsetTop <= mid + 40) best = Number(el.dataset.rp)
    }
    currentPage = best
  }

  const progress = $derived(pages.length ? Math.round(((currentPage || pages[0]?.p || 0) / (pages.at(-1)?.p || 1)) * 100) : 0)
</script>

<div class="reader">
  <div class="top">
    <button class="back" onclick={() => (app.readBook = -1)}>← 回到检索</button>
    <span class="bk">{bookName}</span>
    <span class="pos">
      {#if currentPage}第 <b>{currentPage}</b> 页{:else}共 {pages.length} 页{/if}
    </span>
    <span class="prog"><i style="width:{Math.min(100, Math.max(0, progress))}%"></i></span>
    <button class="goto" onclick={() => {
      const v = prompt('跳到第几页？')
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) jumpTo(n)
    }}>跳页</button>
  </div>

  <div class="list" bind:this={listEl} onscroll={() => { onScroll(); trackPage() }}>
    {#each visible as pg (pg.p)}
      {@const segs = splitHighlight(pg.t, app.terms)}
      <section class="rpage" data-rp={pg.p}>
        <div class="ph">
          <span class="pn">{pg.p}</span>
          <span class="pl"></span>
          <button class="star" title="收藏这一页" onclick={() => star({ book: bookName, page: pg.p, text: pg.t.slice(0, 200) })}>☆</button>
        </div>
        <div class="rt full">
          {#each segs as s (s.text + s.hit)}
            {#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}
          {/each}
        </div>
      </section>
    {/each}

    {#if hasMore}
      <div class="more">继续往下滚，还有 {pages.length - shown} 页</div>
    {:else if pages.length > 8}
      <div class="more end">— 全书 {pages.length} 页，已到末尾 —</div>
    {/if}
  </div>
</div>

<style>
  .reader {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .top {
    flex: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--line);
    background: var(--bg);
    max-width: var(--read-w);
    margin: 0 auto;
    width: 100%;
    box-sizing: border-box;
  }
  .back {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .back:hover {
    color: var(--zhu);
  }
  .bk {
    font-family: var(--font-doc);
    font-size: 13.5px;
    color: var(--fg);
  }
  .pos {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin-left: auto;
  }
  .pos b {
    color: var(--zhu);
  }
  .prog {
    width: 90px;
    height: 2px;
    background: var(--line);
    border-radius: 1px;
    overflow: hidden;
  }
  .prog i {
    display: block;
    height: 100%;
    background: var(--zhu);
    transition: width 0.3s;
  }
  .goto {
    font-size: 10.5px;
    color: var(--fg-faint);
    border-bottom: 1px solid var(--line);
  }
  .goto:hover {
    color: var(--zhu);
    border-bottom-color: var(--zhu);
  }

  .list {
    flex: 1;
    overflow: auto;
    padding: 0 14px 80px;
  }

  .rpage {
    max-width: var(--read-w);
    margin: 0 auto 4px;
    padding: 14px 6px 16px;
    border-bottom: 1px solid var(--line-soft);
  }
  .ph {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .pn {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--fg-faint);
    min-width: 26px;
  }
  .pl {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, var(--line-soft), transparent);
  }
  .star {
    font-size: 11px;
    color: var(--fg-faint);
    opacity: 0.6;
  }
  .star:hover {
    color: var(--zhu);
    opacity: 1;
  }
  .rt {
    font-family: var(--font-doc);
    font-size: 15px;
    line-height: 2.05;
    color: var(--fg);
    white-space: pre-wrap;
    word-break: break-word;
  }
  .rt :global(mark) {
    background: var(--mark-bg);
    color: var(--mark-fg);
    border-radius: 2px;
    padding: 0 1px;
  }

  .more {
    max-width: var(--read-w);
    margin: 20px auto;
    text-align: center;
    font-size: 11px;
    color: var(--fg-faint);
  }
  .more.end {
    opacity: 0.7;
  }
</style>
