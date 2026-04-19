<script lang="ts">
  import Catalog from './routes/Catalog.svelte';
  import Scene   from './routes/Scene.svelte';
  import { route } from './lib/router.svelte';
</script>

<main class="stage">
  {#if route.view === 'catalog'}
    <Catalog />
  {:else if route.view === 'scene' && route.scriptId}
    <Scene scriptId={route.scriptId} />
  {/if}
</main>

<style>
  .stage {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: var(--bg);
  }
</style>
