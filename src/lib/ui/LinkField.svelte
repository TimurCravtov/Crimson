<script lang="ts">
  let { label, url, color }: { label: string; url: string; color?: string } = $props()

  let field: HTMLInputElement
  let hint = $state<'Copy' | 'Copied' | 'Selected'>('Copy')

  async function copy() {
    field.select()
    try {
      await navigator.clipboard.writeText(url)
      hint = 'Copied'
    } catch {
      // No clipboard access here: the link is selected, ready to copy by hand.
      hint = 'Selected'
    }
    setTimeout(() => (hint = 'Copy'), 2000)
  }
</script>

<div class="link">
  <label>
    <span>{#if color}<i style:background={color}></i>{/if}{label}</span>
    <input bind:this={field} readonly value={url} onfocus={(e) => e.currentTarget.select()} />
  </label>
  <button class="tonal" onclick={copy} aria-live="polite">{hint}</button>
</div>

<style>
  .link {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0;
  }
  label {
    flex: 1;
    min-width: 0;
    font-weight: 600;
  }
  span {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  i {
    width: 11px;
    height: 11px;
    border-radius: 50%;
  }
  input {
    display: block;
    width: 100%;
    padding: 0.1rem 0;
    border: none;
    background: none;
    font: inherit;
    font-size: 0.87rem;
    font-weight: 400;
    color: var(--muted);
    text-overflow: ellipsis;
  }
  button {
    min-width: 88px;
    height: 40px;
    border-radius: 999px;
    background: var(--bg);
  }
</style>
