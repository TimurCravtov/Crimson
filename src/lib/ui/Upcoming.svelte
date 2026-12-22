<script lang="ts">
  import { diffDays, formatRelativeDays, formatShortDate } from '../cycle/dates'
  import type { UpcomingDate } from '../cycle/dial'

  let { items, today }: { items: UpcomingDate[]; today: string } = $props()

  const when = (item: UpcomingDate) =>
    diffDays(today, item.date) < 0 ? (item.kind === 'period' ? 'late' : 'now') : formatRelativeDays(item.date, today).toLowerCase()
</script>

<ul class="group">
  {#each items as item (item.name)}
    <li>
      <i class={item.kind}></i>
      <span class="what"><strong>{item.name}</strong><span>{item.note}</span></span>
      <span class="when"><strong>{formatShortDate(item.date)}</strong><span>{when(item)}</span></span>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.7rem 0;
  }
  .what,
  .when {
    display: flex;
    flex-direction: column;
    line-height: 1.35;
    text-align: left;
  }
  .when {
    margin-left: auto;
    text-align: right;
  }
  .what span,
  .when span {
    font-size: 0.87rem;
    color: var(--muted);
  }
  i {
    width: 16px;
    height: 16px;
    margin: 0 2px;
    border-radius: 0 50% 50% 50%;
    rotate: 45deg;
    background: var(--blush);
  }
  .period {
    background: var(--accent);
  }
  .ovulation {
    background: var(--blush-strong);
  }
</style>
