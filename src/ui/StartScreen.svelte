<script lang="ts">
  import { t } from '../i18n';
  import StartArtwork from './StartArtwork.svelte';
  let {
    onstart,
    onsettings,
    reduced,
  }: {
    onstart: () => void;
    onsettings: () => void;
    reduced: boolean;
  } = $props();
</script>

<div class="start-screen" class:reduced>
  <div class="start-card">
    <header class="start-top">
      <div class="start-logo">
        <span aria-hidden="true">✳</span> deskbreaker<sup>™</sup>
      </div>
      <button class="start-settings" onclick={onsettings}>
        <span aria-hidden="true">⚙</span>
        {t('start.settings')}
      </button>
    </header>
    <div class="start-body">
      <div class="start-copy">
        <div class="start-kicker">
          <span aria-hidden="true">✦</span>
          {t('start.kicker')}
        </div>
        <h1>{t('start.title')} <em>{t('start.punchline')}</em></h1>
        <p class="start-tagline">{t('start.tagline')}</p>
        <button class="start-play" onclick={onstart}>
          {t('start.play')} <span aria-hidden="true">↗</span>
        </button>
        <p class="start-privacy">
          <span aria-hidden="true">✳</span>
          {t('start.hint')}
        </p>
      </div>
      <div class="start-art"><StartArtwork /></div>
    </div>
    <footer class="start-footer" aria-hidden="true">
      <span>✳ &nbsp; DESKBREAKER</span><span>{t('start.footer')}</span>
    </footer>
  </div>
</div>
