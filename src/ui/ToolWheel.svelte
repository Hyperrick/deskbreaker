<script lang="ts">
  import { t } from '../i18n';
  import {
    wheelItems,
    wheelPosition,
    wheelSector,
    wheelIndex,
  } from '../tools/roster';
  import ToolIcon from './ToolIcon.svelte';
  import type { Tool } from '../tools/types';
  let {
    x,
    y,
    size,
    current,
    highlighted,
    held,
    onselect,
    onsettings,
    onhighlight,
  }: {
    x: number;
    y: number;
    size: number;
    current: Tool;
    highlighted: number | null;
    held: boolean;
    onselect: (tool: Tool) => void;
    onsettings: () => void;
    onhighlight: (index: number) => void;
  } = $props();
  let shown = $derived(
    highlighted === null
      ? wheelItems.find((item) => item.tool === current)!
      : wheelItems[highlighted],
  );
  function highlightAt(event: MouseEvent) {
    if (held) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = event.clientX - rect.left - size / 2;
    const dy = event.clientY - rect.top - size / 2;
    const radius = Math.hypot(dx, dy);
    if (radius > size * 0.17 && radius < size * 0.49)
      onhighlight(wheelIndex(dx, dy, wheelItems.length));
  }
</script>

<div class="wheel-layer" role="presentation">
  <div
    class="weapon-wheel"
    role="dialog"
    tabindex="-1"
    aria-label={t('wheel.title')}
    style:left={`${x - size / 2}px`}
    style:top={`${y - size / 2}px`}
    style:width={`${size}px`}
    style:height={`${size}px`}
    onpointermove={highlightAt}
    onmousemove={highlightAt}
  >
    <svg class="wheel-sectors" viewBox="0 0 320 320" aria-hidden="true">
      <circle class="wheel-rim" cx="160" cy="160" r="157" />
      {#each wheelItems as item, i (item.id)}
        <path
          d={wheelSector(i, wheelItems.length)}
          class:highlighted={highlighted === i}
          class:equipped={highlighted === null && item.tool === current}
          class:locked={!item.tool && !item.action}
        />
      {/each}
      <circle class="wheel-center" cx="160" cy="160" r="53" />
    </svg>
    {#each wheelItems as item, i (item.id)}
      {@const position = wheelPosition(i, wheelItems.length, 104)}
      <button
        class="wheel-item"
        class:highlighted={highlighted === i}
        style:left={`${(position.x / 320) * 100}%`}
        style:top={`${(position.y / 320) * 100}%`}
        disabled={!item.tool && !item.action}
        aria-label={item.tool || item.action
          ? t(item.label)
          : `${t(item.label)} — ${t('wheel.soon')}`}
        aria-pressed={item.tool ? item.tool === current : undefined}
        title={item.tool || item.action
          ? t(item.label)
          : `${t(item.label)} — ${t('wheel.soon')}`}
        onpointerenter={() => {
          if (!held) onhighlight(i);
        }}
        onclick={() => {
          if (item.tool) onselect(item.tool);
          else if (item.action === 'settings') onsettings();
        }}
      >
        <span class="wheel-icon"
          ><ToolIcon tool={item.tool ?? 'settings'} /></span
        >
      </button>
    {/each}
    <div class="wheel-info" aria-live="polite">
      <span class="wheel-caption">{t('wheel.title')}</span>
      <strong>{t(shown.label)}</strong>
      <small
        >{!shown.tool && !shown.action
          ? t('wheel.soon')
          : held
            ? t('wheel.release')
            : shown.action
              ? t('wheel.openSettings')
              : t('wheel.choose')}</small
      >
    </div>
  </div>
</div>
