<script lang="ts">
  import { t } from '../i18n';
  import type { DisplayInfo } from '../desktop/capture';

  let section: HTMLElement;
  let heading: HTMLHeadingElement;
  let {
    step,
    busy,
    error,
    displays,
    chosenDisplay,
    onallow,
    onsettings,
    onrestart,
    onchoose,
    onfreeze,
    onback,
    oncancel,
  }: {
    step: 'intro' | 'permission' | 'display';
    busy: boolean;
    error: string;
    displays: DisplayInfo[];
    chosenDisplay: string;
    onallow: () => void;
    onsettings: () => void;
    onrestart: () => void;
    onchoose: (value: string) => void;
    onfreeze: () => void;
    onback: () => void;
    oncancel: () => void;
  } = $props();

  const stepNumber = $derived(
    step === 'intro' ? 1 : step === 'permission' ? 2 : 3,
  );
  $effect(() => {
    // Each new step gets focus and remains visible even on a short window.
    step;
    const frame = requestAnimationFrame(() => {
      heading?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  });
  $effect(() => {
    if (error) {
      const frame = requestAnimationFrame(() =>
        section?.scrollIntoView({ block: 'nearest' }),
      );
      return () => cancelAnimationFrame(frame);
    }
  });
</script>

<section
  bind:this={section}
  class="screen-guide"
  aria-labelledby="screen-guide-title"
>
  <span class="screen-guide-progress"
    >{t('screen.guideProgress', { step: stepNumber })}</span
  >
  <h2 bind:this={heading} tabindex="-1" id="screen-guide-title">
    {step === 'intro'
      ? t('screen.guideTitle')
      : step === 'permission'
        ? t('screen.permissionTitle')
        : t('screen.guideSelectTitle')}
  </h2>
  {#if step === 'intro'}
    <p>{t('screen.guideIntro')}</p>
    <p>{t('screen.guidePrompt')}</p>
  {:else if step === 'permission'}
    <p>{t('screen.permissionBody')}</p>
    <p>{t('screen.permissionRestart')}</p>
  {:else}
    <p>{t('screen.guideSelectIntro')}</p>
    <div class="screen-guide-select">
      <label for="wizard-display-select">{t('screen.label')}</label>
      <select
        id="wizard-display-select"
        value={chosenDisplay}
        disabled={busy}
        onchange={(event) => onchoose(event.currentTarget.value)}
      >
        {#each displays as display, i (display.id)}
          <option value={String(display.id)}
            >{t('screen.displayOption', {
              number: i + 1,
              width: display.width,
              height: display.height,
            })}</option
          >
        {/each}
      </select>
    </div>
  {/if}
  {#if error}<p class="screen-guide-error" role="alert">{error}</p>{/if}
  <div class="screen-guide-actions">
    {#if step === 'intro'}
      <button class="primary" onclick={onallow} disabled={busy}
        >{busy ? t('screen.loading') : t('screen.guideAllow')}</button
      >
    {:else if step === 'permission'}
      <button class="primary" onclick={onrestart} disabled={busy}
        >{t('screen.guideRestart')}</button
      >
      <button onclick={onallow} disabled={busy}
        >{busy ? t('screen.loading') : t('screen.guideRetry')}</button
      >
      <button onclick={onsettings} disabled={busy}
        >{t('screen.guideSettings')}</button
      >
    {:else}
      <button
        class="primary"
        onclick={onfreeze}
        disabled={busy || !chosenDisplay}
        >{busy ? t('screen.loading') : t('screen.freeze')}</button
      >
      {#if error}<button onclick={onallow} disabled={busy}
          >{t('screen.guideRefresh')}</button
        >{/if}
    {/if}
    {#if step !== 'intro'}<button onclick={onback} disabled={busy}
        >{t('screen.guideBack')}</button
      >{/if}
    <button onclick={oncancel} disabled={busy}>{t('screen.cancel')}</button>
  </div>
</section>
