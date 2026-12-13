<script lang="ts">
  /** 品牌标记：一个空心圆，三根线，三片叶——与桌面图标同一枚 */
  let { size = 24, weight = 2.5 }: { size?: number; weight?: number } = $props()
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 64 64"
  fill="none"
  aria-hidden="true"
  class="brandmark"
>
  <g transform="translate(4.4 0) translate(32 32) scale(0.82) translate(-32 -32)" stroke="currentColor" stroke-width={weight} stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(32 32) rotate(-49)">
      <path d="M8.4 0H17.40" />
      <path transform="translate(17.40 0) rotate(18)" d="M0 0 C2.24 -2.35 5.02 -5.2 8.45 -5.1 C11.62 -5 13.2 -2.45 13.2 0 C13.2 2.75 11.35 4.9 7.92 4.69 C5.02 4.39 2.24 2.35 0 0 Z" />
    </g>
    <g transform="translate(32 32) rotate(56)">
      <path d="M8.4 0H16.20" />
      <path transform="translate(16.20 0) rotate(-14)" d="M0 0 C2.04 -2.16 4.56 -4.79 7.68 -4.7 C10.56 -4.61 12 -2.26 12 0 C12 2.54 10.32 4.51 7.2 4.32 C4.56 4.04 2.04 2.16 0 0 Z" />
    </g>
    <g transform="translate(32 32) rotate(184)">
      <path d="M8.4 0H18.20" />
      <path transform="translate(18.20 0) rotate(26)" d="M0 0 C2.18 -2.3 4.86 -5.1 8.19 -5 C11.26 -4.9 12.8 -2.4 12.8 0 C12.8 2.7 11.01 4.8 7.68 4.6 C4.86 4.3 2.18 2.3 0 0 Z" />
    </g>
    <circle cx="32" cy="32" r="7.2" />
  </g>
</svg>

<style>
  .brandmark {
    display: block;
  }
</style>
