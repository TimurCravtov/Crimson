<script lang="ts">
  import { encode } from 'uqr'
  import { todayIso } from '../cycle/dates'
  import { MOCK } from '../cycle/mock'
  import { cycleData, useStats } from '../cycle/store.svelte'
  import { saveTextFile } from '../platform/files'
  import { isWeb } from '../platform/platform'
  import { CALENDAR_LOOK, toIcs } from '../share/ics'
  import {
    calendarLink,
    connect,
    disconnect,
    forget,
    partnerLink,
    removePartner,
    replaceLink,
    saveSharing,
    sharing,
    sync,
    upload,
  } from '../share/server.svelte'
  import { calendarEvents, partnerShare, type EventKind } from '../share/share'
  import ConfirmDialog from '../ui/ConfirmDialog.svelte'
  import Icon from '../ui/Icon.svelte'
  import LinkField from '../ui/LinkField.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import PartnerView from './PartnerView.svelte'

  /** Calendar links and the server live in Settings; the partner controls are a tab of their own (`partner`). */
  let { flash, partner = false }: { flash: (message: string) => void; partner?: boolean } = $props()

  let open = $state<'calendar' | 'server' | null>(null)
  let address = $state(isWeb && !import.meta.env.DEV && location.pathname === '/' ? location.origin : '')
  let password = $state('')
  let removing = $state(false)
  let busy = $state(false)
  let problem = $state<string | null>(null)

  const link = $derived(sharing.connection)
  const host = $derived(link ? new URL(link.server).host : null)
  const prefs = $derived(sharing.prefs)
  const preview = $derived(partnerShare(cycleData, useStats(), { ...prefs.partner, on: true }, todayIso()))
  const code = $derived(link ? encode(partnerLink(link), { border: 0 }) : null)
  const dots = $derived(code?.data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('') ?? '')

  const KINDS: { id: EventKind; label: string }[] = [
    { id: 'period', label: 'Period' },
    { id: 'fertile', label: 'Fertile window' },
    { id: 'ovulation', label: 'Ovulation' },
  ]

  function show(sheet: typeof open) {
    problem = null
    open = sheet
  }

  async function attempt(work: () => Promise<unknown>, done?: string) {
    busy = true
    problem = null
    try {
      await work()
      if (done) flash(done)
    } catch (e) {
      problem = (e as Error).message
    }
    busy = false
  }

  const saveFile = () =>
    attempt(async () => {
      const text = toIcs(calendarEvents(cycleData, useStats(), prefs.calendar), sharing.fileId)
      saveSharing()
      const kind = { name: 'Calendar', extension: 'ics', mime: 'text/calendar' }
      if (await saveTextFile('crimson.ics', text, kind)) flash('Calendar file saved')
    })

  function submit(e: SubmitEvent) {
    e.preventDefault()
    attempt(async () => {
      await connect(address, password)
      password = ''
      // Back to inviting, which is what they were connecting for.
      if (partner) show(null)
    }, 'Connected')
  }
</script>

{#snippet toggle(label: string, sub: string, on: boolean, set: (on: boolean) => void)}
  <label class="line">
    <span class="copy"><strong>{label}</strong>{#if sub}<span>{sub}</span>{/if}</span>
    <input
      type="checkbox"
      role="switch"
      checked={on}
      onchange={(e) => {
        set(e.currentTarget.checked)
        saveSharing()
      }}
    />
  </label>
{/snippet}

{#snippet needsServer(what: string)}
  <p>{what}</p>
  <button class="primary wide" onclick={() => show('server')}>Connect a server</button>
{/snippet}

{#snippet notes()}
  {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
  {#if MOCK}<p class="mock">Mock mode is on: only made-up dates are shared.</p>{/if}
{/snippet}

{#if partner}
  <div class="page">
    <div class="sheet">
      {#if !open}{@render notes()}{/if}
      {#if link}
        <div class="group">
          {@render toggle('Share with a partner', 'Cycle day and period dates', prefs.partner.on, (on) => {
            prefs.partner.on = on
            if (on) prefs.partner.invited = true
          })}
          {#if prefs.partner.on}
            {@render toggle('Fertile window', '', prefs.partner.fertile, (on) => (prefs.partner.fertile = on))}
            {@render toggle("Today's mood", '', prefs.partner.moods, (on) => (prefs.partner.moods = on))}
            {@render toggle("Today's symptoms", '', prefs.partner.symptoms, (on) => (prefs.partner.symptoms = on))}
          {/if}
        </div>
        {#if prefs.partner.on}
          <label class="field">
            Your name on their page
            <input maxlength="40" placeholder="Optional" bind:value={prefs.partner.name} onchange={saveSharing} />
          </label>
          {#if code}
            <svg class="qr" viewBox="-3 -3 {code.size + 6} {code.size + 6}" role="img" aria-label="QR code of the partner link">
              <rect x="-3" y="-3" width="100%" height="100%" rx="2.5" />
              <path d={dots} />
            </svg>
          {/if}
          <div class="group"><LinkField label="Partner link" url={partnerLink(link)} /></div>
          <p>Your partner scans the code or opens the link. No account needed. Your notes and flow are never shared.</p>
          <button class="text" disabled={busy} onclick={() => attempt(() => replaceLink('partner'), 'Old partner link stopped working')}>
            Replace the link
          </button>
        {/if}
        {#if prefs.partner.on || prefs.partner.invited}
          <button class="danger wide" disabled={busy} onclick={() => (removing = true)}>Remove partner</button>
        {/if}
      {:else}
        {@render needsServer('Your partner gets a private page with the dates you choose. It lives on your own Crimson server.')}
      {/if}
    </div>
    <section class="preview">
      <h2 class="section-label">{link && prefs.partner.on ? 'What your partner sees' : 'What your partner would see'}</h2>
      <div class="card">
        {#if preview}<PartnerView data={preview} />{:else}<p>Log a period first, and their page shows up here.</p>{/if}
      </div>
    </section>
  </div>
{:else}
  <section>
    <h2 class="section-label">Calendar and server</h2>
    <div class="group">
      <button class="line" onclick={() => show('calendar')}>
        <span class="copy"><strong>Calendar</strong><span>Your dates in your calendar app</span></span>
        <Icon name="chevronRight" size={16} />
      </button>
      <button class="line" onclick={() => show('server')}>
        <span class="copy"><strong>Your server</strong><span>{sync.error ?? host ?? 'Not connected'}</span></span>
        <Icon name="chevronRight" size={16} />
      </button>
    </div>
  </section>
{/if}

{#if open}
  {#key open}
    <Sheet
      title={{ calendar: 'Calendar', server: 'Your server' }[open]}
      onClose={() => show(null)}
    >
      <div class="sheet">
        {@render notes()}

        {#if open === 'calendar'}
          <section>
            <h3>Show</h3>
            <div class="group">
              {#each KINDS as k (k.id)}
                {@render toggle(k.label, CALENDAR_LOOK[k.id].title, prefs.calendar[k.id], (on) => (prefs.calendar[k.id] = on))}
              {/each}
            </div>
          </section>
          <section>
            <h3>Links that stay up to date</h3>
            {#if link}
              <p>Add a link in your calendar app under "subscribe" or "from URL". For a color per kind, add them one by one.</p>
              <div class="group">
                <LinkField label="Everything" url={calendarLink(link, 'crimson')} />
                {#each KINDS.filter((k) => prefs.calendar[k.id]) as k (k.id)}
                  <LinkField label={k.label} url={calendarLink(link, k.id)} color={CALENDAR_LOOK[k.id].hex} />
                {/each}
              </div>
              <p>Anyone with a link can see these dates.</p>
              <button class="text" disabled={busy} onclick={() => attempt(() => replaceLink('calendar'), 'Old calendar links stopped working')}>
                Replace the links
              </button>
            {:else}
              {@render needsServer('Links update by themselves and need your own Crimson server.')}
            {/if}
          </section>
          <section>
            <h3>One-time file</h3>
            <p>Works without a server. Save it again when your dates change.</p>
            <button class="tonal wide" disabled={busy} onclick={saveFile}>Save calendar file</button>
          </section>
        {:else if link}
          <div class="group">
            <div class="line"><span class="copy"><strong>{host}</strong>
              <span>{sync.error ?? (sync.updated ? `Updated at ${sync.updated.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : 'Waiting for the first update')}</span>
            </span></div>
          </div>
          <p>Only the dates and details you switched on are sent. Your full log stays on this device.</p>
          <button class="tonal wide" disabled={busy} onclick={() => attempt(upload)}>Update now</button>
          <button class="text" disabled={busy} onclick={() => attempt(disconnect, 'Disconnected and deleted from the server')}>
            Disconnect and delete from the server
          </button>
          {#if problem}
            <button class="text" onclick={forget}>Forget it on this device only</button>
          {/if}
        {:else}
          <form onsubmit={submit}>
            <p>Run Crimson on your own server, then connect it here for calendar links and partner sharing.</p>
            <label class="field">
              Address
              <input id="server-address" required inputmode="url" autocapitalize="none" autocomplete="url" placeholder="crimson.example.com" bind:value={address} />
            </label>
            <label class="field">
              Server password
              <input id="server-password" required type="password" autocomplete="off" bind:value={password} />
            </label>
            <button class="primary wide" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
          </form>
        {/if}
      </div>
    </Sheet>
  {/key}
{/if}

{#if removing}
  <ConfirmDialog
    title="Remove partner?"
    message="Their link and QR code stop working right away, for everyone who has them. You can invite someone again with a new link."
    confirmLabel="Remove"
    danger={true}
    onConfirm={() => {
      removing = false
      attempt(removePartner, 'Partner removed')
    }}
    onCancel={() => (removing = false)}
  />
{/if}

<style>
  .page {
    display: grid;
    gap: 2rem;
  }
  .page > .sheet {
    align-content: start;
  }
  .card {
    padding: 1.4rem 1.2rem;
    border-radius: 28px;
    border: 1.5px solid var(--surface-strong);
  }
  @media (min-width: 820px) {
    .page {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 2.5rem;
    }
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    min-height: 58px;
    padding: 0.55rem 0;
    border-radius: 0;
    text-align: left;
  }
  label.line {
    cursor: pointer;
  }
  .copy {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .copy strong {
    font-weight: 600;
  }
  .copy span,
  p {
    font-size: 0.92rem;
    color: var(--muted);
  }
  .sheet,
  .sheet section,
  form {
    display: grid;
    gap: 0.9rem;
  }
  .sheet {
    gap: 1.25rem;
  }
  h3,
  p {
    margin: 0;
  }
  h3 {
    font-size: 1.05rem;
    font-weight: 650;
  }
  .mock,
  .problem {
    padding: 0.7rem 1rem;
    border-radius: 18px;
    background: var(--surface-strong);
    color: var(--fg);
  }
  .problem {
    background: var(--blush);
    color: var(--accent-ink);
    font-weight: 600;
  }
  .wide {
    height: 50px;
    border-radius: 999px;
    font-weight: 650;
  }
  .danger.wide {
    background: var(--surface);
  }
  .text {
    justify-self: center;
    color: var(--accent-ink);
    font-weight: 600;
  }
  button:disabled {
    opacity: 0.55;
  }
  .field {
    display: grid;
    gap: 0.4rem;
    font-weight: 600;
  }
  .field input {
    height: 50px;
    padding: 0 1.1rem;
    border: none;
    border-radius: 18px;
    background: var(--surface);
    color: var(--fg);
    font: inherit;
    font-size: 1rem;
    font-weight: 400;
  }
  .field input::placeholder {
    color: var(--muted);
  }
  /* Always dark on white, so every camera can read it */
  .qr {
    justify-self: center;
    width: 210px;
  }
  .qr rect {
    fill: #fff;
  }
  .qr path {
    fill: #262626;
  }
</style>
