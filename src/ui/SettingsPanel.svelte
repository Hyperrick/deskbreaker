<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from '../i18n';
  import type { DisplayInfo } from '../desktop/capture';
  import StampChips from './StampChips.svelte';
  import ScreenShareGuide from './ScreenShareGuide.svelte';

  let {
    muted,
    reduced,
    playing,
    fullscreen,
    nativeCapture,
    captureBusy,
    showingGuide,
    guideStep,
    guideError,
    displays,
    chosenDisplay,
    message,
    stampTexts,
    onclose,
    onmute,
    onmotion,
    onfullscreen,
    onreset,
    onmenu,
    onchooseScreen,
    onallow,
    onsettings,
    onrestart,
    onchoose,
    onfreeze,
    onback,
    oncancel,
    onstampTexts,
  }: {
    muted: boolean;
    reduced: boolean;
    playing: boolean;
    fullscreen: boolean;
    nativeCapture: boolean;
    captureBusy: boolean;
    showingGuide: boolean;
    guideStep: 'intro' | 'permission' | 'display';
    guideError: string;
    displays: DisplayInfo[];
    chosenDisplay: string;
    message: string;
    stampTexts: string[];
    onclose: () => void;
    onmute: () => void;
    onmotion: () => void;
    onfullscreen: () => void;
    onreset: () => void;
    onmenu: () => void;
    onchooseScreen: () => void;
    onallow: () => void;
    onsettings: () => void;
    onrestart: () => void;
    onchoose: (value: string) => void;
    onfreeze: () => void;
    onback: () => void;
    oncancel: () => void;
    onstampTexts: (value: string[]) => void;
  } = $props();
  let heading: HTMLHeadingElement;
  onMount(() => heading.focus({ preventScroll: true }));
</script>

<div class="settings-layer">
  <div
    class="settings-panel"
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
  >
    <div class="settings-brand" aria-hidden="true"><span>✳</span> deskbreaker<sup>™</sup></div>
    <div class="settings-heading">
      <div>
        <p class="settings-kicker"><span aria-hidden="true">✦</span> {t('settings.kicker')}</p>
        <h2 bind:this={heading} tabindex="-1" id="settings-title">
          {showingGuide ? t('screen.setupTitle') : t('settings.title')}<span aria-hidden="true">.</span>
        </h2>
      </div>
      <button
        class="settings-close"
        onclick={onclose}
        disabled={captureBusy}
        aria-label={t('settings.close')}>×</button
      >
    </div>
    {#if showingGuide}
      <ScreenShareGuide
        step={guideStep}
        busy={captureBusy}
        error={guideError}
        {displays}
        {chosenDisplay}
        {onallow}
        {onsettings}
        {onrestart}
        {onchoose}
        {onfreeze}
        {onback}
        {oncancel}
      />
    {:else}
      <h3>{t('settings.game')}</h3>
      <div class="settings-actions">
        <button onclick={onmute} aria-pressed={muted} disabled={captureBusy}
          >{muted ? t('settings.soundOff') : t('settings.soundOn')}</button
        >
        <button onclick={onmotion} aria-pressed={reduced} disabled={captureBusy}
          >{reduced ? t('settings.motionOn') : t('settings.motion')}</button
        >
        {#if playing}
          <button onclick={onfullscreen} disabled={captureBusy}
            >{fullscreen
              ? t('settings.exitFullscreen')
              : t('settings.fullscreen')}</button
          >
          <button onclick={onreset} disabled={captureBusy}
            >{t('game.reset')}</button
          >
          <button onclick={onmenu} disabled={captureBusy}
            >{t('settings.menu')}</button
          >
        {/if}
      </div>
      <StampChips entries={stampTexts} onchange={onstampTexts} />
      {#if playing}
        <h3>{t('settings.desktop')}</h3>
        {#if nativeCapture}
          <div class="settings-actions">
            <button onclick={onchooseScreen} disabled={captureBusy}
              >{t('screen.chooseButton')}</button
            >
          </div>
        {:else}
          <p class="settings-note">{t('screen.browserHint')}</p>
        {/if}
      {/if}
    {/if}
    {#if message && !showingGuide}<p class="settings-note" aria-live="polite">
        {message}
      </p>{/if}
  </div>
</div>
