<script lang="ts">
  import { onMount } from 'svelte';
  import { Game } from '../engine/game';
  import ToolWheel from './ToolWheel.svelte';
  import SettingsPanel from './SettingsPanel.svelte';
  import { ReleaseCheck } from '../updates/state.svelte';
  import StartScreen from './StartScreen.svelte';
  import Countdown from './Countdown.svelte';
  import { CountdownSounds } from '../audio/countdown-sounds';
  import PaintPalette from './PaintPalette.svelte';
  import GameHud from './GameHud.svelte';
  import { wheelLayout, nextWheelIndex } from '../tools/wheel-layout';
  import { paintColors, cyclePaintColor } from '../tools/paint';
  import {
    playableTools,
    wheelItems,
    wheelIndex,
    type WheelItem,
  } from '../tools/roster';
  import { t, locale, captureError } from '../i18n';
  import type { Tool } from '../tools/types';
  import {
    captureAvailable,
    hasScreenCaptureAccess,
    listDisplays,
    captureDisplay,
    prepareDisplayCapture,
    fitDesktop,
    openScreenSettings,
    restartForScreenAccess,
    shouldResumeScreenSetup,
    isCapturePermissionError,
    type DisplayInfo,
  } from '../desktop/capture';
  import {
    enterGameFullscreen,
    exitGameFullscreen,
  } from '../desktop/fullscreen';
  import { configureWorld } from '../desktop/surface';
  import { PointerTracker, fullscreenPointer } from '../desktop/pointer';
  let screen: HTMLCanvasElement;
  let display: HTMLDivElement;
  let tools: HTMLCanvasElement;
  let effects: HTMLCanvasElement;
  let game: Game | undefined;
  let playing = $state(false);
  let countingDown = $state(false);
  let tool = $state<Tool>('hammer');
  let paintColor = $state(paintColors[0].value);
  let stampTexts = $state<string[]>([]);
  let coverage = $state(0);
  let muted = $state(false);
  let reduced = $state(false);
  let fullscreen = $state(false);
  let message = $state(t('game.initialMessage'));
  let nativeCapture = $state(false);
  let captureBusy = $state(false);
  let displays = $state<DisplayInfo[]>([]);
  let chosenDisplay = $state('');
  let showingGuide = $state(false);
  let guideStep = $state<'intro' | 'permission' | 'display'>('intro');
  let guideError = $state('');
  let isMac = $state(false);
  let settingsOpen = $state(false);
  let wheelOpen = $state(false);
  let wheelHeld = $state(false);
  let wheelX = $state(0);
  let wheelY = $state(0);
  let wheelSize = $state(300);
  let wheelHighlighted = $state<number | null>(null);
  let wheelPointer: number | null = null;
  let wheelStartX = 0;
  let wheelStartY = 0;
  let wheelMoved = false;
  let startSession = 0;
  let captureReady = false;
  let countdownFinished = false;
  const pointerTracker = new PointerTracker();
  const countdownSounds = new CountdownSounds();
  function highlightWheel(index: number) {
    if (wheelHighlighted === index) return;
    wheelHighlighted = index;
    game?.toolHover();
  }
  function closeWheel() {
    const pointer = wheelPointer;
    wheelPointer = null;
    wheelHeld = false;
    wheelOpen = false;
    if (pointer !== null && display?.hasPointerCapture(pointer))
      display.releasePointerCapture(pointer);
  }
  function wheelDown(event: PointerEvent) {
    if (countingDown) return;
    if (event.button === 2) {
      event.preventDefault();
      game?.stopInput();
      const rect = display.getBoundingClientRect();
      const layout = wheelLayout(
        rect.width,
        rect.height,
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      wheelSize = layout.size;
      wheelX = layout.x;
      wheelY = layout.y;
      wheelStartX = event.clientX;
      wheelStartY = event.clientY;
      wheelPointer = event.pointerId;
      wheelMoved = false;
      wheelHighlighted = null;
      wheelHeld = true;
      wheelOpen = true;
      display.setPointerCapture(event.pointerId);
    } else if (
      wheelOpen &&
      event.button === 0 &&
      event.target instanceof Element &&
      event.target.classList.contains('wheel-layer')
    ) {
      closeWheel();
    }
  }
  function wheelMove(event: PointerEvent) {
    if (!wheelHeld || event.pointerId !== wheelPointer) return;
    const dx = event.clientX - wheelStartX,
      dy = event.clientY - wheelStartY;
    if (Math.hypot(dx, dy) > 15) {
      wheelMoved = true;
      highlightWheel(wheelIndex(dx, dy, wheelItems.length));
    } else {
      wheelMoved = false;
      wheelHighlighted = null;
    }
  }
  function wheelUp(event: PointerEvent) {
    if (!wheelHeld || event.pointerId !== wheelPointer) return;
    const selected =
      wheelHighlighted === null ? undefined : wheelItems[wheelHighlighted];
    const moved = wheelMoved;
    wheelPointer = null;
    wheelHeld = false;
    if (display.hasPointerCapture(event.pointerId))
      display.releasePointerCapture(event.pointerId);
    // A short right-click opens the wheel; dragging and releasing commits a tool.
    if (moved) {
      closeWheel();
      activateWheelItem(selected);
    }
  }

  async function chooseScreen() {
    if (!muted) countdownSounds.unlock();
    if (captureBusy) return;
    game?.stopInput();
    if (!isMac) return requestScreen();
    captureBusy = true;
    try {
      if (await hasScreenCaptureAccess()) await requestScreen();
      else {
        guideError = '';
        guideStep = 'intro';
        settingsOpen = true;
        showingGuide = true;
      }
    } catch (error) {
      settingsOpen = true;
      showingGuide = true;
      guideStep = 'intro';
      guideError = captureError(error);
    } finally {
      captureBusy = false;
    }
  }
  async function requestScreen() {
    game?.stopInput();
    captureBusy = true;
    guideError = '';
    try {
      displays = await listDisplays();
      if (!displays.length) throw new Error('capture.none');
      chosenDisplay = String(displays[0]?.id ?? '');
      if (displays.length === 1) {
        await useScreen();
        return;
      }
      if (isMac) {
        guideStep = 'display';
        settingsOpen = true;
        showingGuide = true;
      }
      message = t('screen.chooseMessage');
    } catch (error) {
      guideError = captureError(error);
      message = guideError;
      settingsOpen = true;
      if (isMac) showingGuide = true;
      if (isMac && isCapturePermissionError(error)) {
        const firstDenial = guideStep !== 'permission';
        guideStep = 'permission';
        showingGuide = true;
        if (firstDenial) await openSettings();
      }
    } finally {
      captureBusy = false;
    }
  }
  async function openSettings() {
    try {
      await openScreenSettings();
    } catch {
      guideError = t('screen.settingsError');
    }
  }
  async function restartForPermission() {
    captureBusy = true;
    try {
      await restartForScreenAccess();
    } catch {
      guideError = t('screen.restartError');
      captureBusy = false;
    }
  }
  async function useScreen() {
    if (!muted) countdownSounds.unlock();
    captureBusy = true;
    const session = ++startSession;
    try {
      await prepareDisplayCapture(Number(chosenDisplay));
    } catch (error) {
      if (session !== startSession) return;
      captureBusy = false;
      settingsOpen = true;
      showingGuide = isMac;
      guideError = message = captureError(error);
      if (isCapturePermissionError(error)) {
        guideStep = 'permission';
        await openSettings();
      }
      return;
    }
    if (session !== startSession) return;
    captureReady = false;
    countdownFinished = false;
    game?.setInputEnabled(false);
    settingsOpen = false;
    showingGuide = false;
    playing = true;
    try {
      if (!fullscreen) {
        await enterGameFullscreen(isMac);
        fullscreen = true;
      }
    } catch {
      message = t('settings.fullscreenUnavailable');
    } finally {
      captureBusy = false;
    }
    if (session !== startSession) {
      if (!playing && fullscreen) await escapeFullscreen().catch(() => {});
      return;
    }
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    if (session === startSession) countingDown = true;
  }
  function startReal() {
    if (!muted) countdownSounds.unlock();
    message = '';
    if (nativeCapture) void chooseScreen();
    else {
      settingsOpen = true;
      message = t('screen.browserHint');
    }
  }
  async function captureAtGo() {
    if (!playing || !countingDown) return;
    const session = startSession;
    try {
      const desktop = await captureDisplay(Number(chosenDisplay));
      const cursor = await fullscreenPointer();
      if (session !== startSession) {
        desktop.width = desktop.height = 1;
        return;
      }
      initializeGame(desktop, cursor);
      game?.setInputEnabled(false);
      message = t('screen.frozenMessage');
      captureReady = true;
      finishCountdown();
    } catch (error) {
      if (session !== startSession) return;
      await backToMenu().catch(() => {});
      message = guideError = captureError(error);
      settingsOpen = true;
      if (isMac) {
        showingGuide = true;
        guideStep = isCapturePermissionError(error) ? 'permission' : 'intro';
        if (isCapturePermissionError(error)) await openSettings();
      }
    }
  }
  function finishCountdown() {
    if (!captureReady || !countdownFinished) return;
    countingDown = false;
    game?.setInputEnabled(true);
  }
  async function backToMenu() {
    countdownSounds.stop();
    startSession += 1;
    game?.stopInput();
    closeWheel();
    settingsOpen = false;
    showingGuide = false;
    countingDown = false;
    playing = false;
    game?.dispose();
    game = undefined;
    for (const canvas of [screen, tools, effects]) {
      canvas.width = 1;
      canvas.height = 1;
    }
    await escapeFullscreen();
  }
  const percent = $derived(
    coverage === 0 ? 0 : Math.max(1, Math.round(coverage * 100)),
  );
  function activateWheelItem(item: WheelItem | undefined) {
    if (item?.tool) select(item.tool);
    else if (item?.action === 'settings') showSettings();
  }
  function showSettings() {
    closeWheel();
    game?.stopInput();
    settingsOpen = true;
    message = '';
  }
  function select(next: Tool) {
    closeWheel();
    tool = next;
    game?.setTool(next);
    message = t(playableTools.find((item) => item.tool === next)!.message);
  }
  function setPaintColor(value: string) {
    paintColor = value;
    game?.setPaintColor(value);
  }
  function scrollPaint(event: WheelEvent) {
    if (
      !playing ||
      countingDown ||
      settingsOpen ||
      wheelOpen ||
      tool !== 'paint' ||
      !event.deltaY ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    setPaintColor(cyclePaintColor(paintColor, event.deltaY > 0 ? 1 : -1));
  }
  function reset() {
    game?.reset();
    message = t('game.resetMessage');
  }
  async function toggleFullscreen() {
    game?.stopInput();
    try {
      if (fullscreen) await escapeFullscreen();
      else {
        await enterGameFullscreen(isMac);
        fullscreen = true;
      }
    } catch {
      message = t('settings.fullscreenUnavailable');
    }
  }
  async function escapeFullscreen() {
    game?.stopInput();
    await exitGameFullscreen(isMac);
    fullscreen = false;
  }
  function keyboard(event: KeyboardEvent) {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Escape') {
      if (settingsOpen) {
        event.preventDefault();
        if (captureBusy) return;
        settingsOpen = false;
        showingGuide = false;
        return;
      }
      if (wheelOpen) {
        event.preventDefault();
        closeWheel();
        return;
      }
      if (playing)
        void backToMenu().catch(() => {
          message = t('settings.fullscreenExitError');
        });
      return;
    }
    if (
      settingsOpen ||
      countingDown ||
      !playing ||
      (event.target as HTMLElement)?.matches(
        'input,textarea,select,[contenteditable="true"]',
      )
    )
      return;
    if (
      wheelOpen &&
      ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)
    ) {
      event.preventDefault();
      highlightWheel(nextWheelIndex(tool, wheelHighlighted, event.key));
      return;
    }
    if (wheelOpen && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      const selected =
        wheelHighlighted === null
          ? wheelItems.find((item) => item.tool === tool)
          : wheelItems[wheelHighlighted];
      activateWheelItem(selected);
      return;
    }
    if (event.key.toLowerCase() === 's') {
      showSettings();
      return;
    }
    const shortcut = playableTools.find((item) => item.shortcut === event.key);
    if (shortcut) select(shortcut.tool);
  }
  function initializeGame(
    capture: HTMLCanvasElement,
    cursor: { x: number; y: number } | null,
  ) {
    configureWorld(display.clientWidth, display.clientHeight);
    const desktop = fitDesktop(
      capture,
      display.clientWidth,
      display.clientHeight,
    );
    game?.dispose();
    game = undefined;
    game = new Game(screen, tools, effects, desktop, {
      coverage: (value) => (coverage = value),
      clean: () => (message = t('game.cleanMessage')),
      warning: (value) => (message = value),
    });
    game.setMuted(muted);
    game.setReducedMotion(reduced);
    game.setPaintColor(paintColor);
    game.setStampTexts(stampTexts);
    const pointer = cursor ?? pointerTracker.fallback();
    game.setInitialPointer(pointer.x, pointer.y);
    tool = 'hammer';
    coverage = 0;
  }
  const updates = new ReleaseCheck();
  onMount(() => {
    if (captureAvailable()) void updates.check();
    document.documentElement.lang = locale;
    document.title = t('app.title');
    nativeCapture = captureAvailable();
    if (nativeCapture) {
      void import('@tauri-apps/api/window')
        .then(({ getCurrentWindow }) => getCurrentWindow().isFullscreen())
        .then((value) => {
          fullscreen = value;
        })
        .catch(() => {});
    }
    isMac = /Mac/.test(navigator.platform);
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (nativeCapture && isMac) {
      void shouldResumeScreenSetup()
        .then((resume) => {
          if (!resume) return;
          settingsOpen = true;
          showingGuide = true;
          guideStep = 'permission';
          void requestScreen();
        })
        .catch(() => {});
    }
    const changed = () => (fullscreen = !!document.fullscreenElement);
    document.addEventListener('fullscreenchange', changed);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      game?.dispose();
      countdownSounds.dispose();
    };
  });
</script>

<svelte:window
  onkeydown={keyboard}
  onblur={closeWheel}
  onpointerdown={pointerTracker.remember}
  onpointermove={pointerTracker.remember}
/>
<main class="game-shell" aria-label={t('game.label')}>
  <div
    bind:this={display}
    class:cleaning={tool === 'wash'}
    class:starting={!playing}
    class:counting={countingDown}
    class="display"
    role="group"
    aria-hidden={!playing}
    aria-label={t('game.label')}
    oncontextmenu={(event) => event.preventDefault()}
    onwheel={scrollPaint}
    onpointerdown={wheelDown}
    onpointermove={wheelMove}
    onpointerup={wheelUp}
    onpointercancel={closeWheel}
    onlostpointercapture={(event) => {
      if (event.target === display && wheelHeld) closeWheel();
    }}
  >
    <canvas
      bind:this={screen}
      class="desktop-canvas"
      aria-label={t('game.screenLabel')}
    ></canvas>
    <canvas bind:this={effects} class="effect-canvas" aria-hidden="true"
    ></canvas>
    <canvas bind:this={tools} class="tool-canvas" aria-hidden="true"></canvas>
    <div class="glass" aria-hidden="true"></div>
    <GameHud {tool} {percent} />
    {#if playing && !countingDown && tool === 'paint' && !wheelOpen && !settingsOpen}
      <PaintPalette color={paintColor} onchange={setPaintColor} />
    {/if}
    {#if countingDown}
      <Countdown
        {reduced}
        onstep={(go) => countdownSounds.play(go, muted)}
        ongo={captureAtGo}
        onfinish={() => {
          countdownFinished = true;
          finishCountdown();
        }}
      />
    {/if}
    {#if wheelOpen}
      <ToolWheel
        x={wheelX}
        y={wheelY}
        size={wheelSize}
        current={tool}
        highlighted={wheelHighlighted}
        held={wheelHeld}
        onselect={select}
        onsettings={showSettings}
        onhighlight={highlightWheel}
      />
    {/if}
  </div>
  {#if !playing}
    <StartScreen onstart={startReal} onsettings={showSettings} {reduced} {updates} />
  {/if}
  {#if settingsOpen}
    <SettingsPanel
      {updates}
      {muted}
      {reduced}
      {playing}
      {fullscreen}
      {nativeCapture}
      {captureBusy}
      {showingGuide}
      {guideStep}
      {guideError}
      {displays}
      {chosenDisplay}
      {message}
      {stampTexts}
      onclose={() => {
        settingsOpen = false;
        showingGuide = false;
      }}
      onmute={() => {
        muted = !muted;
        if (muted) countdownSounds.stop();
        else countdownSounds.unlock();
        game?.setMuted(muted);
      }}
      onmotion={() => {
        reduced = !reduced;
        game?.setReducedMotion(reduced);
      }}
      onfullscreen={toggleFullscreen}
      onreset={reset}
      onmenu={backToMenu}
      onchooseScreen={chooseScreen}
      onallow={requestScreen}
      onsettings={openSettings}
      onrestart={restartForPermission}
      onchoose={(value) => {
        chosenDisplay = value;
      }}
      onfreeze={useScreen}
      onback={() => {
        guideStep = 'intro';
        guideError = '';
      }}
      oncancel={() => {
        showingGuide = false;
        if (!playing) settingsOpen = false;
        else message = t('screen.cancelMessage');
      }}
      onstampTexts={(value) => {
        stampTexts = value;
        game?.setStampTexts(value);
      }}
    />
  {/if}
</main>
