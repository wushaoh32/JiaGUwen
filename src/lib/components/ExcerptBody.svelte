<script lang="ts">
  import { app } from '../state.svelte'
  import { downloadText, exportMarkdown, loadExcerpts, removeExcerpt, saveExcerpts, updateNote } from '../storage'
  import type { Excerpt } from '../types'

  let list = $state<Excerpt[]>(loadExcerpts())
  /** 正在编辑批注的那一条（用 book+page 定位） */
  let editing = $state<string | null>(null)
  let draft = $state('')

  function keyOf(ex: Excerpt): string {
    return ex.book + '|' + ex.page
  }

  function startEdit(ex: Excerpt) {
    editing = keyOf(ex)
    draft = ex.note ?? ''
  }

  function saveEdit(ex: Excerpt) {
    updateNote(ex.book, ex.page, draft)
    list = loadExcerpts()
    editing = null
    draft = ''
  }

  function cancelEdit() {
    editing = null
    draft = ''
  }

  function del(i: number) {
    removeExcerpt(i)
    list = loadExcerpts()
    app.excerptCount = list.length
  }

  function clearAll() {
    if (!list.length) return
    if (confirm('清空全部摘录？批注也会一起删掉。')) {
      saveExcerpts([])
      list = []
      app.excerptCount = 0
    }
  }

  function exportMd() {
    if (!list.length) return
    downloadText(`摘录_${new Date().toISOString().slice(0, 10)}.md`, exportMarkdown(list))
  }

  const notedCount = $derived(list.filter((x) => x.note).length)

  function jump(ex: Excerpt) {
    app.query = ex.text.slice(0, 12).replace(/\s+/g, ' ').trim()
    app.runSearch()
    app.modal = 'none'
  }
</script>

{#if list.length === 0}
  <div class="none">
    还没有摘录。在搜索结果里点 ☆ 收藏一处，或划选文字后点「复制引用」。
  </div>
{:else}
  <div class="lead">
    共 {list.length} 条{notedCount > 0 ? `，其中 ${notedCount} 条有批注` : '　·　点「＋写批注」记下你自己的想法'}
  </div>

  {#each list as ex, i (keyOf(ex) + i)}
    {@const k = keyOf(ex)}
    <div class="ex">
      <div class="hd">
        <button class="bk" onclick={() => jump(ex)} title="回到原文">{ex.book}</button>
        <span class="pg">第 {ex.page} 页</span>
        <button class="del" onclick={() => del(i)}>删除</button>
      </div>

      <div class="tx">{ex.text}</div>

      {#if editing === k}
        <div class="edit">
          <textarea
            bind:value={draft}
            placeholder="写下你读这段的想法——它会跟着出处一起导出"
            rows="3"
            onkeydown={(e) => {
              if (e.key === 'Escape') cancelEdit()
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveEdit(ex)
            }}
          ></textarea>
          <div class="acts">
            <button class="save" onclick={() => saveEdit(ex)}>保存</button>
            <button class="cn" onclick={cancelEdit}>取消</button>
            <span class="hintk">Ctrl+Enter 保存 · Esc 取消</span>
          </div>
        </div>
      {:else if ex.note}
        <button class="note" onclick={() => startEdit(ex)} title="点击修改">
          <span class="nl">批注</span>
          <span class="nt">{ex.note}</span>
        </button>
      {:else}
        <button class="addnote" onclick={() => startEdit(ex)}>＋ 写批注</button>
      {/if}
    </div>
  {/each}
{/if}

<div class="foot">
  <button onclick={exportMd} disabled={!list.length}>导出 Markdown</button>
  <button onclick={clearAll} disabled={!list.length}>清空</button>
</div>

<style>
  .none {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 1.9;
  }
  .lead {
    font-size: 11px;
    color: var(--fg-faint);
    padding-bottom: 8px;
    border-bottom: 1px solid var(--line-soft);
  }
  .ex {
    padding: 12px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .hd {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 11.5px;
    color: var(--fg-faint);
    margin-bottom: 5px;
  }
  .bk {
    color: var(--fg-dim);
  }
  .bk:hover {
    color: var(--zhu);
  }
  .del {
    margin-left: auto;
    color: var(--fg-faint);
    font-size: 11px;
  }
  .del:hover {
    color: #e06c75;
  }
  .tx {
    font-family: var(--font-doc);
    font-size: 14px;
    line-height: 1.85;
    color: var(--fg);
  }

  /* 已有批注：像书页边上的手写，缩进 + 左侧一道朱线 */
  .note {
    display: block;
    width: 100%;
    margin-top: 7px;
    padding: 6px 10px;
    border-left: 2px solid var(--zhu-dim);
    border-radius: 0 4px 4px 0;
    background: rgba(194, 90, 72, 0.05);
    text-align: left;
  }
  .note:hover {
    background: rgba(194, 90, 72, 0.09);
    border-left-color: var(--zhu);
  }
  .nl {
    display: block;
    font-size: 9.5px;
    letter-spacing: 0.14em;
    color: var(--zhu);
    margin-bottom: 2px;
    opacity: 0.85;
  }
  .nt {
    display: block;
    font-size: 12.5px;
    line-height: 1.75;
    color: var(--fg-dim);
    white-space: pre-wrap;
  }

  .addnote {
    margin-top: 7px;
    font-size: 11px;
    color: var(--fg-faint);
    padding: 2px 0;
  }
  .addnote:hover {
    color: var(--zhu);
  }

  .edit {
    margin-top: 7px;
  }
  .edit textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--bg-3);
    color: var(--fg);
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.75;
    resize: vertical;
  }
  .edit textarea:focus {
    outline: none;
    border-color: var(--zhu-dim);
  }
  .acts {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 6px;
  }
  .save {
    padding: 3px 13px;
    border-radius: 4px;
    background: var(--zhu);
    color: #fff;
    font-size: 11.5px;
  }
  .save:hover {
    background: var(--zhu-dim);
  }
  .cn {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .cn:hover {
    color: var(--fg-dim);
  }
  .hintk {
    margin-left: auto;
    font-size: 10px;
    color: var(--fg-faint);
    opacity: 0.7;
  }

  .foot {
    display: flex;
    gap: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    margin-top: 10px;
  }
  .foot button {
    font-size: 12.5px;
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
    padding-bottom: 1px;
  }
  .foot button:hover:not(:disabled) {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .foot button:disabled {
    color: var(--fg-faint);
    cursor: default;
    border-bottom-color: transparent;
  }
</style>
