<script lang="ts">
  import dragon from '../../../public/favicon.svg?raw'
  let { size = 24 }: { size?: number } = $props()
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dragon)
</script>

<img {src} width={size} height={size} alt="" style="display:block" />
