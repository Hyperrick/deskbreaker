<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { t } from '../i18n';

  let { reduced, onstep, ongo, onfinish }: {
    reduced: boolean;
    onstep: (go: boolean) => void;
    ongo: () => void;
    onfinish: () => void;
  } = $props();
  let step = $state(0);
  const labels = ['3', '2', '1', t('countdown.go')];

  onMount(() => {
    let timer = 0;
    let active = true;
    onstep(false);
    const advance = () => {
      if (step === labels.length - 1) {
        onfinish();
      } else {
        step += 1;
        onstep(step === labels.length - 1);
        if (step === labels.length - 1)
          void tick().then(() => {
            if (active) ongo();
          });
        timer = window.setTimeout(advance, 1000);
      }
    };
    timer = window.setTimeout(advance, 1000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  });
</script>

<div
  class="countdown"
  class:reduced
  role="status"
  aria-live="assertive"
  aria-atomic="true"
  onselectstart={(event) => event.preventDefault()}
  ondragstart={(event) => event.preventDefault()}
>
  {#key step}
    <span class:go={step === labels.length - 1}>{labels[step]}</span>
  {/key}
</div>
