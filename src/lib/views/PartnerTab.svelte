<script lang="ts">
  import SharingSection from './SharingSection.svelte'

  let message = $state<string | null>(null)

  function flash(text: string) {
    message = text
    setTimeout(() => {
      if (message === text) message = null
    }, 3000)
  }
</script>

<div class="view">
  <header>
    <h1 class="page-title">Partner</h1>
    <p>Share a simple page with someone you trust. You choose what is on it.</p>
  </header>
  {#if message}<div class="toast" role="status">{message}</div>{/if}
  <SharingSection {flash} partner />
</div>

<style>
  .view {
    display: grid;
    gap: 1.5rem;
    padding: 0.5rem 0 2rem;
  }
  header p {
    max-width: 30rem;
    margin: 0.5rem 0 0;
    color: var(--muted);
  }
</style>
