<script lang="ts">
  import { app } from '../state.svelte'
  import BrandMark from './BrandMark.svelte'
</script>

<header class="bar">
  {#if app.lib}
    <button class="home" title="回到起始页（换书库 / 用示例）" onclick={() => app.clearLibrary()}>
      <svg viewBox="0 0 16 16"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
      <span>首页</span>
    </button>
  {/if}
  <div class="brand">
    <span class="seal"><BrandMark size={19} weight={3.2} /></span>
    <div class="titles">
      <span class="name">{app.lib?.name ?? '甲骨文'}</span>
      <span class="sub">
        {#if app.lib}
          {app.lib.books.length} 种 · {app.lib.pages.length} 页 · 本地
        {:else}
          子平法研习 · 离线书库
        {/if}
      </span>
    </div>
  </div>

  <div class="acts">
    <button class="act" title="十神生克 · 动画讲解与背诵自测" onclick={() => (app.modal = 'shishen')}>
      <svg viewBox="0 0 16 16"><path d="M8 1.5 14.3 6 12 13.5H4L1.7 6Z M8 1.5 12 13.5 1.7 6H14.3L4 13.5Z" /></svg>
      <span>十神生克</span>
    </button>
    <button class="act" title="梁湘润子平法 · 干支合冲刑会助记动画与掌诀" onclick={() => (app.modal = 'ziping')}>
      <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.6" /><path d="M8 2.4v11.2M2.4 8h11.2" /><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none" /></svg>
      <span>干支助记</span>
    </button>
    {#if app.lib}
      <button class="act" title="抽认卡（空格翻面，1-4 评价）" onclick={() => (app.modal = 'cards')}>
        <svg viewBox="0 0 16 16"><rect x="2" y="4" width="10" height="9" rx="1.2" /><path d="M5 2h9v9" /></svg>
        <span>温习</span>
      </button>
      <button class="act" title="术语表" onclick={() => (app.modal = 'terms')}>
        <svg viewBox="0 0 16 16"><path d="M3 2.5h7l3 3V13a.5.5 0 0 1-.5.5H3.5A.5.5 0 0 1 3 13z" /><path d="M6 7h5M6 9.6h5" /></svg>
        <span>术语</span>
      </button>
    {/if}
    <span class="div"></span>
    <button class="icon" title="明暗主题" onclick={() => (app.light = !app.light)}>
      {#if app.light}
        <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2" /><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" /></svg>
      {:else}
        <svg viewBox="0 0 16 16"><path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6z" /></svg>
      {/if}
    </button>
    <button class="icon" title="使用说明" onclick={() => (app.modal = 'help')}>
      <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.8" /><path d="M6.4 6.2a1.7 1.7 0 1 1 2.4 1.5c-.5.3-.8.7-.8 1.2v.3" /><circle cx="8" cy="11.3" r=".7" fill="currentColor" stroke="none" /></svg>
    </button>
  </div>
</header>

<style>
  .bar {
    height: var(--topbar-h);
    flex: none;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px 0 14px;
    background: var(--bg-2);
    border-bottom: 1px solid var(--line);
    box-shadow: 0 1px 0 rgba(209, 85, 63, 0.1);
    user-select: none;
  }
  /* 回起始页：以前只有左栏底部一个「换一个文件夹」，书一多就滚没了 */
  .home {
    flex: none;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 9px 4px 6px;
    margin-right: -6px;
    border: 1px solid var(--line);
    border-radius: 5px;
    font-size: 12px;
    color: var(--fg-dim);
    transition: 0.12s;
  }
  .home:hover {
    border-color: var(--accent-dim);
    background: var(--zhu-glow);
    color: var(--accent);
  }
  .home svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  /* 印章式标识：这是这套工具自己的记号 */
  .seal {
    flex: none;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border: 2px solid var(--zhu);
    border-radius: 4px;
    font-family: var(--font-doc);
    font-size: 16px;
    font-weight: 600;
    color: var(--zhu);
    background: rgba(209, 85, 63, 0.07);
  }
  .titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
  }
  .name {
    font-size: 13px;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: 0.02em;
  }
  .sub {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .acts {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .act {
    display: flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 9px;
    border-radius: 5px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .act:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
  .act svg,
  .icon svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .act span {
    letter-spacing: 0.04em;
  }
  .div {
    width: 1px;
    height: 16px;
    background: var(--line);
    margin: 0 6px;
  }
  .icon {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 5px;
    color: var(--fg-faint);
  }
  .icon:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
</style>
