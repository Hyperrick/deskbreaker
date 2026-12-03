<script lang="ts">
  import { t } from '../i18n';
  import { playableTools } from '../tools/roster';
  import type { Tool } from '../tools/types';

  let { tool, percent }: { tool: Tool; percent: number } = $props();
  let hint = $derived(
    playableTools.find((item) => item.tool === tool)?.hint ?? 'game.hammerHint',
  );
</script>

<div class="game-hud" aria-hidden="true">
  <div class="game-instructions">
    <span>{t(hint)}</span>
    <span>{t('wheel.hint')}</span>
  </div>
  <div class="game-percent">
    <span>{t('game.destruction')}</span>
    <strong>{percent}<small>%</small></strong>
  </div>
</div>
