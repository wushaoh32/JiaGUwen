<script lang="ts">
  import { onMount } from 'svelte'
  import { app } from '../state.svelte'
  import { splitUnindexed } from '../dupes'
  import { probe } from '../ocrclient'

  let { onOcr }: { onOcr?: (name: string) => void } = $props()
  /** 本地 OCR 服务在不在；探不到就只是不给按钮，不报错 */
  let service = $state<{ ok: boolean; workers: number } | null>(null)
  let checked = $state(false)
  let busy = $state('')

  onMount(async () => {
    service = await probe()
    checked = true
  })

  async function run(name: string) {
    if (!onOcr) return
    busy = name
    try {
      onOcr(name)
    } finally {
      busy = ''
    }
  }

  const failed = $derived(app.lib?.failed ?? [])
  const split = $derived(splitUnindexed(failed, app.lib?.books ?? []))
  const noText = $derived(split.orphan.filter((f) => f.reason.includes('文字层')))
  const broken = $derived(split.orphan.filter((f) => !f.reason.includes('文字层')))
  const covered = $derived(split.covered)
</script>

<div class="wrap">
  {#if failed.length === 0}
    <div class="ok">
      全部解析成功。
      <div class="sm">这一批 PDF 的文字层都能读出来。</div>
    </div>
  {:else}
    <div class="lead">
      {#if split.orphan.length}
        共 <b>{split.orphan.length}</b> 个文件没有进入索引，所以搜不到它们的内容。
      {:else}
        没有遗漏——剩下的文件都已在索引里。
      {/if}
    </div>

    {#if noText.length}
      <div class="group">
        <div class="gh">
          <span class="gt">扫描件（没有文字层）</span>
          <span class="gc">{noText.length}</span>
        </div>
        <div class="why">
          {#if service}
            这类 PDF 每一页都是图。点右边的「用本地 OCR 识别」，软件会把原文件交给本机的识别服务，
            认完直接并入书库——原文件不动，也不会联网。
          {:else}
            这类 PDF 每一页都是图。本地网页不能被浏览器允许加载 OCR 引擎，所以识别要靠软件目录里的
            那个小服务：双击 <code>ocr\启动OCR服务.cmd</code>，回来这里就能一键识别。
          {/if}
        </div>
        {#if checked && !service}
          <div class="svc off">识别服务未启动 · 启动后这里会出现「用本地 OCR 识别」</div>
        {:else if service}
          <div class="svc on">
            本地 OCR 已就绪 · {service.engine === 'win' ? '系统识别' : 'RapidOCR'} ·
            {service.workers} 进程并行
          </div>
        {/if}
        {#each noText as f (f.name)}
          <div class="row">
            <span class="rn">{f.name}</span>
            {#if service}
              <button class="ocrbtn" disabled={busy !== ''} onclick={() => run(f.name)}>
                {busy === f.name ? '识别中…' : '用本地 OCR 识别'}
              </button>
            {/if}
          </div>
        {/each}
      </div>
    {/if}

    {#if covered.length}
      <div class="group quiet">
        <div class="gh">
          <span class="gt">已自动跳过 · 同书已有可读版本</span>
          <span class="gc">{covered.length}</span>
        </div>
        {#each covered as f (f.name)}
          <div class="row">
            <span class="rn">{f.name}</span>
            <span class="rr">改读《{f.twin.name}》</span>
          </div>
        {/each}
      </div>
    {/if}

    {#if broken.length}
      <div class="group">
        <div class="gh">
          <span class="gt">无法打开</span>
          <span class="gc">{broken.length}</span>
        </div>
        {#each broken as f (f.name)}
          <div class="row">
            <span class="rn">{f.name}</span>
            <span class="rr">{f.reason}</span>
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .wrap {
    text-align: left;
  }
  .ok {
    padding: 30px 0;
    text-align: center;
    color: var(--fg-dim);
    font-size: 13px;
  }
  .sm {
    margin-top: 8px;
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .lead {
    font-size: 12.5px;
    color: var(--fg-dim);
    line-height: 1.8;
    margin-bottom: 16px;
  }
  .lead b {
    color: var(--zhu);
    font-family: var(--font-mono);
  }
  .svc {
    font-size: 11.5px;
    line-height: 1.9;
    padding: 7px 9px;
    margin: 2px 0 8px;
    border-radius: 5px;
  }
  .svc.on {
    background: rgba(111, 156, 90, 0.1);
    color: #3f6b33;
  }
  .svc.off {
    background: var(--bg-2);
    color: var(--fg-faint);
  }
  .svc code {
    background: var(--bg-3);
    padding: 1px 4px;
    border-radius: 3px;
  }
  .ocrbtn {
    flex: none;
    padding: 2px 9px;
    border: 1px solid var(--accent-dim);
    border-radius: 10px;
    font-size: 11px;
    color: var(--accent);
    background: var(--zhu-glow);
  }
  .ocrbtn:hover:not(:disabled) {
    background: var(--accent);
    color: #fffdf6;
  }
  .ocrbtn:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .group.quiet .gh .gt {
    color: var(--fg-faint);
  }
  .group.quiet .rr {
    color: var(--fg-faint);
  }
  .group {
    margin-bottom: 18px;
  }
  .gh {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }
  .gt {
    font-size: 12px;
    color: var(--fg);
  }
  .gc {
    font-size: 10.5px;
    color: var(--zhu);
    font-family: var(--font-mono);
  }
  .why {
    font-size: 11.5px;
    line-height: 1.85;
    color: var(--fg-faint);
    margin-bottom: 8px;
  }
  .why code {
    font-family: var(--font-mono);
    font-size: 10.5px;
    padding: 1px 4px;
    border-radius: 3px;
    background: var(--bg-3);
    color: var(--fg-dim);
  }
  .row {
    display: flex;
    gap: 10px;
    align-items: baseline;
    padding: 5px 8px;
    margin: 0 -8px;
    border-radius: 4px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .row:hover {
    background: var(--bg-3);
  }
  .rn {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rr {
    flex: none;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
</style>
