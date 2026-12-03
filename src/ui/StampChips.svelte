<script lang="ts">
  import { t } from '../i18n';

  let { entries, onchange }: {
    entries: string[];
    onchange: (entries: string[]) => void;
  } = $props();
  let draft = $state('');

  function add(text: string) {
    const next = text.split(',').map((entry) => entry.trim()).filter(Boolean);
    if (next.length) onchange([...entries, ...next]);
  }

  function flush() {
    add(draft);
    draft = '';
  }
</script>

<div class="stamp-setting">
  <label for="stamp-entry">{t('settings.stampText')}</label>
  {#if entries.length}
    <ul class="stamp-chips">
      {#each entries as entry, index}
        <li>
          {entry}
          <button type="button" aria-label={t('settings.removeStamp', { entry })}
            onclick={() => onchange(entries.filter((_, position) => position !== index))}>×</button>
        </li>
      {/each}
    </ul>
  {/if}
  <input
    id="stamp-entry"
    type="text"
    value={draft}
    placeholder={t('settings.stampPlaceholder')}
    oninput={(event) => {
      const parts = event.currentTarget.value.split(',');
      draft = parts.pop() ?? '';
      event.currentTarget.value = draft;
      add(parts.join(','));
    }}
    onpaste={(event) => {
      const pasted = event.clipboardData?.getData('text') ?? '';
      if (!pasted.includes(',')) return;
      event.preventDefault();
      const input = event.currentTarget;
      const start = input.selectionStart ?? draft.length;
      const end = input.selectionEnd ?? start;
      add(draft.slice(0, start) + pasted + draft.slice(end));
      draft = '';
    }}
    onkeydown={(event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        flush();
      }
    }}
    onblur={flush}
  />
</div>
