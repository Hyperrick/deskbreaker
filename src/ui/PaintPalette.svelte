<script lang="ts">
  import { t } from '../i18n';
  import { paintColors } from '../tools/paint';
  let {
    color,
    onchange,
  }: { color: string; onchange: (color: string) => void } = $props();
</script>

<div
  class="paint-palette"
  role="group"
  aria-label={t('paint.palette')}
  title={t('paint.scrollHint')}
>
  {#each paintColors as item (item.value)}
    <button
      class:selected={item.value === color}
      style:background={item.value}
      aria-label={t(item.label)}
      aria-pressed={item.value === color}
      title={t(item.label)}
      onclick={() => onchange(item.value)}
    ></button>
  {/each}
  <span class="scroll-hint" aria-hidden="true">↕ {t('paint.scroll')}</span>
</div>

<style>
  .paint-palette {
    position: absolute;
    z-index: 5;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border-radius: 999px;
    background: #253830e8;
    box-shadow: 0 3px 12px #07140b80;
  }
  button {
    width: 30px;
    height: 30px;
    padding: 0;
    border: 2px solid #ffffff80;
    border-radius: 50%;
  }
  button.selected {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
  .scroll-hint {
    padding: 0 3px;
    color: #e1f4dfc9;
    font: 10px monospace;
    white-space: nowrap;
  }
</style>
