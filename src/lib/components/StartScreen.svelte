<script lang="ts">
  import { app } from '../state.svelte'
  import { sampleLibrary } from '../sample'
  import { loadRecent } from '../storage'
  import BrandMark from './BrandMark.svelte'

  let { onPick }: { onPick: (files: FileList) => void } = $props()
  let recent = $state(loadRecent())

  function changed(e: Event) {
    const el = e.currentTarget as HTMLInputElement
    if (el.files && el.files.length) onPick(el.files)
  }
</script>

<div class="start">
  <div class="sky" aria-hidden="true">
    <svg viewBox="0 0 900 900" fill="none" stroke="currentColor">
      <circle cx="450" cy="450" r="394" stroke-dasharray="1 9.315" stroke-width="7"/>
      <circle cx="450" cy="450" r="404"/>
      <circle cx="450" cy="450" r="373"/>
      {#each '子丑寅卯辰巳午未申酉戌亥'.split('') as branch,i}
        <g transform={'rotate(' + (180+i*30) + ' 450 450)'}>
          <path d="M450 46v31" />
          <text x="450" y="31" transform={'rotate(' + (-180-i*30) + ' 450 24)'}>{branch}</text>
        </g>
      {/each}
      <g class="orbit">
        {#each [18,138,258] as a}
          <path transform={'rotate(' + a + ' 450 450)'} fill="currentColor" d="M450 33Q451 45 461 46Q451 47 450 59Q449 47 439 46Q449 45 450 33"/>
        {/each}
      </g>
    </svg>
  </div>
  <div class="inner">
    <div class="seal" title="甲骨文「龍」"><BrandMark size={82} /></div>

    <h1>甲骨文</h1>
    <p class="sub">子平法研习</p>

    <div class="lessons">
      <button class="lesson" onclick={() => (app.modal = 'ziping')}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" /><circle cx="50" cy="50" r="32" />
          {#each '子丑寅卯辰巳午未申酉戌亥'.split('') as branch, i}
            <text x={50-38*Math.sin(i*Math.PI/6)} y={53.5+38*Math.cos(i*Math.PI/6)}>{branch}</text>
          {/each}
          <path class="spokes" d="M50 18V82M18 50H82M22.3 34L77.7 66M22.3 66L77.7 34" opacity=".55"/>
          <circle cx="50" cy="50" r="5" fill="currentColor"/>
          <g class="dial"><path d="M47 18 50 11 53 18Z" fill="currentColor"/></g>
        </svg>
        <strong>干支助记</strong>
        <span>天干五合 · 地支刑冲合会</span>
        <em>学掌诀　→</em>
      </button>
      <button class="lesson" onclick={() => (app.modal = 'shishen')}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45"/>
          <path class="star" pathLength="1" d="M50 15 70.6 78.3 16.7 39.2 83.3 39.2 29.4 78.3Z"/>
          {#each '比食财官印'.split('') as word,i}
            <g transform={'translate('+(50+35*Math.sin(i*2*Math.PI/5))+' '+(50-35*Math.cos(i*2*Math.PI/5))+')'}>
              <circle r="9" fill="var(--bg-2)"/><text y="3.5">{word}</text>
            </g>
          {/each}
        </svg>
        <strong>十神生克</strong>
        <span>顺生隔克 · 比喻助记</span>
        <em>看动画　→</em>
      </button>
    </div>

    <div class="books">
      <label class="pick">
        <span>导入子平书库</span>
        <input type="file" webkitdirectory multiple onchange={changed} />
      </label>
      <button class="sample" onclick={() => { app.setLibrary(sampleLibrary()); app.query = '用神'; app.runSearch() }}>
        <span>在示例书库查「用神」 →</span>
        <em>三部典籍节选改写 · 41 页</em>
      </button>
    </div>

    <div class="tip">完全离线 · 不上传 · 索引存在本机</div>

    {#if recent.length}
      <div class="recent">
        <div class="rh"><span>最近</span><i></i></div>
        {#each recent.slice(0, 4) as r (r.name)}
          <button class="ri" onclick={() => app.openRecent(r.name)}>
            <span class="rname">{r.name}</span>
            <span class="rmeta">
              {#if r.books}{r.books} 种{/if}{#if r.pages} · {r.pages} 页{/if}
            </span>
            <span class="rgo">→</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .start {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 32px 24px;
    overflow: auto;
    position: relative;
  }
  /* 背景一层极淡的朱砂光晕，让空白不空 */
  .start::before {
    content: '';
    position: absolute;
    top: 16%;
    left: 50%;
    width: 560px;
    height: 420px;
    transform: translateX(-50%);
    background: radial-gradient(circle, var(--zhu-glow), transparent 68%);
    pointer-events: none;
  }
  .inner {
    position: relative;
    width: min(620px, 100%);
    text-align: center;
    padding-bottom: 16px;
  }

  .seal {
    width: fit-content;
    margin: 0 auto 16px;
    transform: rotate(-5deg);
    filter: drop-shadow(0 5px 5px #80221323);
  }
  .sky {
    position: absolute;
    inset: 0;
    overflow: hidden;
    display: grid;
    place-items: center;
    pointer-events: none;
    color: var(--zhu);
    opacity: .14;
  }
  .sky svg { position: absolute; width: min(104%, 1020px); }
  .sky text { fill: currentColor; stroke: none; font: 20px var(--font-doc); text-anchor: middle; }
  .orbit, .dial, .spokes { transform-origin: 50% 50%; }
  @keyframes stamp {
    from { opacity: 0; transform: rotate(-13deg) scale(1.8); }
    66% { opacity: 1; transform: rotate(-5deg) scale(.94); }
    to { transform: rotate(-5deg) scale(1); }
  }
  @keyframes circle { to { transform: rotate(360deg); } }
  @keyframes trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @keyframes wheel { from { transform: rotate(-90deg); opacity: 0; } }
  @media (prefers-reduced-motion: no-preference) {
    .seal { animation: stamp .62s ease-out both; }
    .orbit { animation: circle 100s linear infinite; }
    .lesson { animation: rise .55s .26s ease-out backwards; }
    .lesson:last-child { animation-delay: .38s; }
    .dial { animation: circle 24s steps(12,end) infinite; }
    .spokes { animation: wheel 1s .42s ease-out backwards; }
    .star { stroke-dasharray: 1; animation: trace 1.6s .63s ease-in-out backwards; }
    .lesson:is(:hover,:focus-visible) .spokes { animation: circle 9s linear infinite; }
    .lesson:is(:hover,:focus-visible) .star { animation: trace 1.45s ease-out infinite; stroke-width: 2; }
    .lesson:is(:hover,:focus-visible) { transform: translateY(-4px); box-shadow: 0 12px 26px #49351416; }
  }
  @media (max-width: 800px) { .sky { display: none; } }

  h1 {
    font-family: var(--font-doc);
    font-size: 44px;
    font-weight: 600;
    letter-spacing: 0.2em;
    margin: 0 0 12px;
    color: var(--fg);
    text-indent: 0.2em;
    animation: rise 0.5s 0.18s ease-out both;
  }
  .sub {
    font-family: var(--font-doc);
    font-size: 16px;
    color: var(--fg-dim);
    letter-spacing: 0.38em;
    margin: 0 0 22px;
    animation: rise 0.5s 0.26s ease-out both;
  }
  /* 开了「减少动态效果」的用户：直接给最终状态，
     否则 animation-fill-mode: both 会让标题和按钮停在 opacity:0 —— 整页像空的 */
  @media (prefers-reduced-motion: reduce) {
    h1,
    .sub,
    .pick,
    .sample {
      animation: none;
      opacity: 1;
      transform: none;
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  .lessons, .books { display: flex; gap: 18px; justify-content: center; align-items: center; }
  .lessons { margin: 26px 0; }
  .lesson {
    flex: 1;
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 22px 6px;
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 10px;
    box-shadow: 0 6px 22px #49351409;
    color: var(--zhu);
    transition: border-color .2s, transform .2s, box-shadow .2s;
  }
  .lesson:last-child { color: #328579; }
  .lesson:hover { border-color: currentColor; }
  .lesson svg { width: 92px; stroke: currentColor; fill: none; stroke-width: 1.15; }
  .lesson text { text-anchor: middle; font: 10px var(--font-doc); fill: currentColor; stroke: none; }
  .lesson strong { font: 600 24px var(--font-doc); letter-spacing: .14em; color: var(--fg); }
  .lesson span { color: var(--fg-dim); font-size: 13px; }
  .lesson em { font: 13px var(--font-ui); margin-top: 6px; }
  .books { flex-wrap: wrap; }
  @media(max-width:640px){.lessons{gap:8px}.lesson strong{font-size:18px}.lesson span{font-size:11px}}
  .pick {
    display: inline-block;
    padding: 11px 34px;
    border: 1px solid var(--zhu-dim);
    border-radius: 6px;
    cursor: pointer;
    font-size: 13.5px;
    color: var(--zhu);
    letter-spacing: 0.06em;
    transition: 0.16s;
    background: rgba(209, 85, 63, 0.06);
    animation: rise 0.5s 0.34s ease-out both;
  }
  .sample {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 7px 16px;
    border-radius: 5px;
    border: 1px dashed var(--line);
    color: var(--fg-faint);
    font-size: 12px;
    animation: rise 0.5s 0.42s ease-out both;
    transition: 0.14s;
  }
  .sample em {
    font-style: normal;
    font-size: 10px;
    opacity: 0.75;
  }
  .sample:hover {
    border-color: var(--zhu-dim);
    color: var(--zhu);
    border-style: solid;
  }

  .pick:hover {
    background: var(--zhu);
    color: #fff;
    border-color: var(--zhu);
  }
  .pick input {
    display: none;
  }
  .tip {
    margin-top: 14px;
    font-size: 11px;
    color: var(--fg-faint);
    letter-spacing: 0.04em;
  }

  .recent {
    margin-top: 24px;
    text-align: left;
  }
  .rh {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
    font-size: 10.5px;
    letter-spacing: 0.18em;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .rh i {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, var(--line), transparent);
  }
  .ri {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    margin-bottom: 4px;
    border: 1px solid transparent;
    border-radius: 6px;
    text-align: left;
    transition: 0.14s;
  }
  .ri:hover {
    background: var(--bg-2);
    border-color: var(--line);
  }
  .rname {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    color: var(--fg-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ri:hover .rname {
    color: var(--fg);
  }
  .rmeta {
    flex: none;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .rgo {
    flex: none;
    width: 12px;
    font-size: 12px;
    color: var(--fg-faint);
    opacity: 0;
    transform: translateX(-3px);
    transition: 0.14s;
  }
  .ri:hover .rgo {
    opacity: 1;
    transform: none;
    color: var(--zhu);
  }
  @media (prefers-reduced-motion: reduce) {
    .pick, .sample, .lesson { animation: none; transition: none; }
  }
</style>
