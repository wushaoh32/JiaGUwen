<script lang="ts">
  import { app } from '../state.svelte'

  const t = $derived(app.ocrTask)
  const pct = $derived(t && t.total > 0 ? Math.min(100, (t.done / t.total) * 100) : 0)
</script>

{#if t}
  <div class="bar" role="status" aria-live="polite">
    <div class="hd">
      <span class="dot"></span>
      <span class="t">
        正在识别《{t.name.replace(/\.pdf$/i, '')}》
        {#if t.queue > 1}<em>{t.index} / {t.queue}</em>{/if}
      </span>
      <button class="x" title="停止识别" onclick={() => (app.ocrAbort = true)}>停止</button>
    </div>
    <div class="track"><i style="width:{pct}%"></i></div>
    <div class="ft">
      <span>{t.done} / {t.total} 页</span>
      <span>识别完自动并入书库，期间可以继续检索</span>
    </div>
  </div>
{/if}

<style>
  .bar {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 60;
    width: 300px;
    padding: 11px 13px 10px;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
    animation: rise 0.22s ease-out both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  .hd {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 8px;
  }
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    animation: pulse 1.4s ease-in-out infinite;
  }
  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.28;
    }
  }
  .t {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .t em {
    font-style: normal;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin-left: 5px;
  }
  .x {
    flex: none;
    padding: 1px 7px;
    border: 1px solid var(--line);
    border-radius: 9px;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .x:hover {
    color: var(--accent);
    border-color: var(--accent-dim);
    background: var(--zhu-glow);
  }
  .track {
    height: 3px;
    border-radius: 2px;
    background: var(--line-soft);
    overflow: hidden;
  }
  .track i {
    display: block;
    height: 100%;
    background: var(--accent-dim);
    transition: width 0.4s ease;
  }
  .ft {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin-top: 6px;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
