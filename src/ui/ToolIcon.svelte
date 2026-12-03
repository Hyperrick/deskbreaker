<script lang="ts">
  import type { Tool } from '../tools/types';
  let { tool }: { tool: Tool | 'settings' } = $props();
</script>

<svg
  viewBox="0 0 32 32"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if tool === 'hammer'}
    <path d="M5 5h22v8h-8v15h-6V13H5zM13 23h6" transform="rotate(35 16 16)" />
  {:else if tool === 'chainsaw'}
    <path
      d="m15 14 10-10c4-3 8 2 5 5L20 19M24 6l2 2m-5 1 2 2m-5 1 2 2M3 18l9-7 11 11-9 8L3 24zM5 18l9 8m-7-7 3-3m0 6 3-3m1 6 3-3M3 17l-1-5 5-4 5 2"
    />
  {:else if tool === 'machinegun'}
    <path
      d="M3 9h19v8H3zM22 11h7v4h-7M5 9V6m11 3V6M8 17 5 27h6l4-10m2 0v8h6v-8M3 12H1m9 1h7"
    />
  {:else if tool === 'flamethrower'}
    <path
      d="M18 2c2 8 9 10 9 18a11 11 0 0 1-22 0c0-5 3-9 6-12-1 5 1 7 3 8 4-5 4-9 4-14zM16 19c-3 4-5 5-5 8m5-8c3 3 5 5 5 8"
    />
  {:else if tool === 'paint'}
    <path
      d="M7 8h15v8H7zM22 10h6v4h-6M11 16 9 26h5l3-10M10 8V3h9v5M3 11H1m3 4-2 2m1-9L1 6M24 21c0 2-3 4-3 6a3 3 0 0 0 6 0c0-2-3-4-3-6z"
    />
  {:else if tool === 'phaser'}
    <path d="m18 2-13 17h10l-2 11 14-18H17z" />
  {:else if tool === 'stamp'}
    <path d="M4 23h24v6H4zM7 23v-5h18v5M12 18l1-7c-7-8 13-8 6 0l1 7M4 29h24" />
  {:else if tool === 'termites'}
    <ellipse cx="16" cy="20" rx="5" ry="8" /><circle cx="16" cy="8" r="4" />
    <path
      d="m13 5-3-3m9 3 3-3M11 15l-6-3m16 3 6-3M11 20H4m17 0h7M12 25l-6 4m14-4 6 4M13 18h6m-6 5h6"
    />
  {:else if tool === 'wash'}
    <path
      d="M3 11h26v7H3zM7 18l2 4h14l2-4M13 22v7h6v-7M7 5l1-3m8 3V1m8 4-1-3M5 14h22"
    />
  {:else}
    <path
      d="m12 4 1-3h6l1 3 3 2 3-1 3 5-2 3v4l2 3-3 5-3-1-3 2-1 4h-6l-1-4-3-2-3 1-3-5 2-3v-4l-2-3 3-5 3 1z"
    />
    <circle cx="16" cy="15" r="5" />
  {/if}
</svg>
