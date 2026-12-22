<script lang="ts">
  import { loadPartner } from '../share/server.svelte'
  import type { PartnerShare } from '../share/share'
  import PartnerView from './PartnerView.svelte'

  let { token }: { token: string } = $props()

  let partner = $state<PartnerShare | null>(null)
  let updated = $state<Date | null>(null)
  let message = $state('Loading…')

  async function refresh() {
    try {
      const res = await loadPartner(token)
      partner = res.partner
      updated = new Date(res.updated)
      message = 'Nothing is shared right now.'
    } catch (e) {
      message = (e as Error).message
      // Keep showing the last known dates through a dropped connection, but not once the link is gone.
      if (!message.startsWith('Could not reach')) partner = null
    }
  }

  $effect(() => {
    refresh()
  })
</script>

<svelte:document onvisibilitychange={() => document.visibilityState === 'visible' && refresh()} />

{#if partner}
  <PartnerView data={partner} />
  {#if updated}
    <p>
      Updated {updated.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.
      Dates are estimates.
    </p>
  {/if}
{:else}
  <p class="empty">{message}</p>
{/if}

<style>
  p {
    margin: 1.5rem 0;
    text-align: center;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .empty {
    margin-top: 30vh;
    font-size: 1rem;
  }
</style>
