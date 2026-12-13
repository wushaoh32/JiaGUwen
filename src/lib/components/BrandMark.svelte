<script lang="ts">
  /** 品牌标记：一个空心圆、三根等长的线、三片叶——相隔 120°，绕中心旋转即与自身重合 */
  let { size = 24, weight = 2.5 }: { size?: number; weight?: number } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" class="brandmark">
  <g
    transform="translate(32 32) scale(0.86) translate(-32 -32)"
    stroke="currentColor"
    stroke-width={weight}
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <g transform="translate(32 32) rotate(0)">
      <path d="M8.6 0H17.8" />
      <path transform="translate(17.8 0)" d="M0 0 C2.1 -2.29 5.6 -4.4 9.24 -4.05 C12.32 -3.7 14 -1.85 14 0 C14 1.85 12.32 3.7 9.24 4.05 C5.6 4.4 2.1 2.29 0 0 Z" />
    </g>
    <g transform="translate(32 32) rotate(120)">
      <path d="M8.6 0H17.8" />
      <path transform="translate(17.8 0)" d="M0 0 C2.1 -2.29 5.6 -4.4 9.24 -4.05 C12.32 -3.7 14 -1.85 14 0 C14 1.85 12.32 3.7 9.24 4.05 C5.6 4.4 2.1 2.29 0 0 Z" />
    </g>
    <g transform="translate(32 32) rotate(240)">
      <path d="M8.6 0H17.8" />
      <path transform="translate(17.8 0)" d="M0 0 C2.1 -2.29 5.6 -4.4 9.24 -4.05 C12.32 -3.7 14 -1.85 14 0 C14 1.85 12.32 3.7 9.24 4.05 C5.6 4.4 2.1 2.29 0 0 Z" />
    </g>
    <circle cx="32" cy="32" r="7.4" />
  </g>
</svg>

<style>
  .brandmark {
    display: block;
  }
</style>
