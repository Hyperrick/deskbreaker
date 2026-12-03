import { DamageSurfaces, type Point } from '../damage/surfaces';
import { context, WIDTH, HEIGHT } from '../desktop/surface';
import { ToolViewport } from '../tools/viewport';
import type { Tool } from '../tools/types';
import { ToyAudio } from '../audio/synth';
import { Particles } from '../effects/particles';
import { t } from '../i18n';
import { ExtraTools } from './extra-tools';
import { PointerFollow } from '../desktop/pointer-follow';
import type { SawFragment } from '../damage/saw';
type Callbacks = {
  coverage: (value: number) => void;
  clean: () => void;
  warning: (message: string) => void;
};
export class Game {
  private damage: DamageSurfaces;
  private audio = new ToyAudio();
  private particles: Particles;
  private extra: ExtraTools;
  private lastFrame = 0;
  private viewport?: ToolViewport;
  private tool: Tool = 'hammer';
  private pointer: Point | null = null;
  private activePointer: number | null = null;
  private frame = 0;
  private lastHit = -1000;
  private lastProbe = 0;
  private lastWashSound = 0;
  private lastShot = -1000;
  private shotIndex = 0;
  private lastCut = -1000;
  private lastSawSound = -1000;
  private lastPieceSound = -1000;
  private wasDamaged = false;
  private pendingClean = false;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private running = true;
  private inputEnabled = true;
  private abort = new AbortController();
  private pointerFollow: PointerFollow;
  constructor(
    private canvas: HTMLCanvasElement,
    tools: HTMLCanvasElement,
    private effects: HTMLCanvasElement,
    desktop: HTMLCanvasElement,
    private callbacks: Callbacks,
  ) {
    this.damage = new DamageSurfaces(desktop);
    this.particles = new Particles(effects);
    this.extra = new ExtraTools(this.damage, this.audio, () => {
      this.wasDamaged = true;
      this.pendingClean = false;
    });
    canvas.width = desktop.width;
    canvas.height = desktop.height;
    context(canvas).setTransform(
      canvas.width / WIDTH,
      0,
      0,
      canvas.height / HEIGHT,
      0,
      0,
    );
    try {
      this.viewport = new ToolViewport(tools, desktop);
    } catch {
      callbacks.warning(t('game.graphicsUnavailable'));
    }
    const signal = this.abort.signal;
    canvas.addEventListener('pointerdown', this.down, { signal });
    this.pointerFollow = new PointerFollow(this.followPointer);
    canvas.addEventListener('pointerup', this.up, { signal });
    canvas.addEventListener('pointercancel', this.up, { signal });
    canvas.addEventListener('lostpointercapture', this.up, { signal });
    canvas.addEventListener(
      'pointerleave',
      () => {
        if (this.activePointer === null) this.pointer = null;
      },
      { signal },
    );
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), {
      signal,
    });
    window.addEventListener('blur', this.pause, { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.pause();
      },
      { signal },
    );
    this.frame = requestAnimationFrame(this.tick);
  }
  private position(event: PointerEvent): Point {
    return this.clientPosition(event.clientX, event.clientY);
  }
  private clientPosition(clientX: number, clientY: number): Point {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: Math.max(
        0,
        Math.min(WIDTH, ((clientX - rect.left) / rect.width) * WIDTH),
      ),
      y: Math.max(
        0,
        Math.min(HEIGHT, ((clientY - rect.top) / rect.height) * HEIGHT),
      ),
    };
  }
  setInitialPointer(clientX: number, clientY: number) {
    this.pointer = this.clientPosition(clientX, clientY);
  }
  private down = (event: PointerEvent) => {
    if (!this.inputEnabled || event.button !== 0 || this.activePointer !== null)
      return;
    this.audio.unlock();
    this.pointer = this.position(event);
    this.activePointer = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
    if (this.tool === 'hammer') {
      const shattered = this.damage.strike(this.pointer);
      this.extra.hitTermites(this.pointer, this.pointer, 32);
      this.audio.impact(shattered);
      if (shattered && !this.reduced) this.particles.shatter(this.pointer);
      this.lastHit = performance.now();
      this.wasDamaged = true;
      this.pendingClean = false;
    } else if (this.tool === 'wash') {
      this.wash(this.pointer, this.pointer);
    } else if (this.tool === 'machinegun') {
      this.shotIndex = 0;
      this.fire(this.pointer, performance.now());
    } else if (this.tool === 'chainsaw') {
      this.damage.beginSawStroke(this.pointer);
      this.audio.startSaw();
      this.cut(this.pointer, this.pointer, performance.now());
    } else {
      const now = performance.now();
      this.extra.down(this.tool, this.pointer, now);
      if (this.tool === 'stamp') this.lastHit = now;
    }
  };
  private followPointer = (point: Point, pointerId?: number) => {
    if (!this.inputEnabled) return;
    if (
      this.activePointer !== null &&
      pointerId !== undefined &&
      pointerId !== this.activePointer
    )
      return;
    if (
      this.activePointer === null &&
      document.elementFromPoint(point.x, point.y) !== this.canvas
    ) {
      this.pointer = null;
      return;
    }
    const previous = this.pointer;
    this.pointer = this.clientPosition(point.x, point.y);
    if (previous?.x === this.pointer.x && previous.y === this.pointer.y) return;
    if (this.activePointer !== null && this.tool === 'wash' && previous)
      this.wash(previous, this.pointer);
    if (this.activePointer !== null && this.tool === 'chainsaw' && previous)
      this.cut(previous, this.pointer, performance.now());
    if (this.activePointer !== null && this.tool === 'flamethrower' && previous)
      this.extra.burnStroke(previous, this.pointer);
  };
  private fire(point: Point, now: number) {
    const angle = this.shotIndex * 2.399963 + (Math.random() - 0.5) * 0.3;
    const radius =
      this.shotIndex++ === 0 ? 0 : 10 + Math.sqrt(Math.random()) * 60;
    const impact = {
      x: Math.max(0, Math.min(WIDTH, point.x + Math.cos(angle) * radius)),
      y: Math.max(0, Math.min(HEIGHT, point.y + Math.sin(angle) * radius)),
    };
    this.damage.bullet(impact);
    this.extra.hitTermites(impact, impact, 16);
    this.audio.gunshot();
    if (!this.reduced) this.particles.gun(impact);
    this.lastShot = now;
    this.wasDamaged = true;
    this.pendingClean = false;
  }
  private cut(from: Point, to: Point, now: number) {
    this.dropFragments(this.damage.cutStroke(from, to, now), now);
    this.extra.hitTermites(from, to, 18);
    if (!this.reduced) this.particles.saw(to, now);
    if (now - this.lastSawSound >= 100) {
      this.audio.saw();
      this.lastSawSound = now;
    }
    this.lastCut = now;
    this.wasDamaged = true;
    this.pendingClean = false;
  }
  private dropFragments(fragments: SawFragment[], now: number) {
    for (const fragment of fragments)
      this.viewport?.dropSawFragment(fragment, this.reduced);
    if (fragments.length && now - this.lastPieceSound >= 350) {
      this.audio.screenPieceFell();
      this.lastPieceSound = now;
    }
  }
  private wash(from: Point, to: Point) {
    this.damage.washStroke(from, to);
    this.extra.wash(from, to);
    if (!this.reduced) this.particles.foam(to, performance.now());
    this.pendingClean = this.wasDamaged;
    const now = performance.now();
    if (now - this.lastWashSound > 190) {
      this.audio.wash();
      this.lastWashSound = now;
    }
  }
  private up = (event: PointerEvent) => {
    if (event.pointerId !== this.activePointer) return;
    if (this.tool === 'chainsaw') {
      this.dropFragments(this.damage.endSawStroke(), performance.now());
    }
    const pointer = this.activePointer;
    this.activePointer = null;
    if (this.canvas.hasPointerCapture(pointer))
      this.canvas.releasePointerCapture(pointer);
    if (this.tool === 'chainsaw' && event.type === 'pointerup')
      this.audio.endSaw();
    if (
      [
        'wash',
        'machinegun',
        'chainsaw',
        'flamethrower',
        'paint',
        'phaser',
      ].includes(this.tool)
    )
      this.audio.stopHeld();
    if (this.tool === 'flamethrower' && event.type === 'pointerup')
      this.audio.endFlame();
  };
  private pause = () => {
    this.stopInput();
    this.audio.suspendTermites();
    this.pointer = null;
  };
  stopInput() {
    this.damage.cancelSawStroke();
    const flameStopped =
      this.activePointer !== null &&
      this.tool === 'flamethrower' &&
      document.hasFocus() &&
      !document.hidden;
    const sawStopped =
      this.activePointer !== null &&
      this.tool === 'chainsaw' &&
      document.hasFocus() &&
      !document.hidden;
    const pointer = this.activePointer;
    this.activePointer = null;
    if (pointer !== null && this.canvas.hasPointerCapture(pointer))
      this.canvas.releasePointerCapture(pointer);
    if (sawStopped) this.audio.endSaw();
    this.audio.stopTransient();
    if (flameStopped) this.audio.endFlame();
  }
  setInputEnabled(value: boolean) {
    if (!value) this.stopInput();
    this.inputEnabled = value;
  }
  setTool(tool: Tool) {
    this.stopInput();
    this.tool = tool;
  }
  setMuted(value: boolean) {
    this.audio.setMuted(value);
  }
  toolHover() {
    this.audio.toolHover();
  }
  setPaintColor(color: string) {
    this.extra.setColor(color);
    this.viewport?.setPaintColor(color);
  }
  setStampTexts(text: string[]) {
    this.extra.setStampTexts(text);
  }
  setReducedMotion(value: boolean) {
    this.reduced = value;
    if (value) this.particles.clear();
  }
  reset() {
    this.stopInput();
    this.audio.stop();
    this.damage.reset();
    this.viewport?.clearPieces();
    this.particles.clear();
    this.extra.clear();
    this.wasDamaged = false;
    this.pendingClean = false;
    this.callbacks.coverage(0);
    this.canvas.style.transform = '';
  }
  private tick = (now: number) => {
    if (!this.running) return;
    if (!document.hidden) {
      const dt = Math.min(
        0.05,
        this.lastFrame ? (now - this.lastFrame) / 1000 : 0,
      );
      if (this.activePointer !== null && this.tool === 'wash' && this.pointer)
        this.wash(this.pointer, this.pointer);
      if (
        this.activePointer !== null &&
        this.tool === 'machinegun' &&
        this.pointer
      ) {
        // Keep the rate stable between frames while limiting catch-up after a stall.
        if (now - this.lastShot > 150) this.lastShot = now - 150;
        let fired = 0;
        while (now - this.lastShot >= 50 && fired++ < 3)
          this.fire(this.pointer, this.lastShot + 50);
      }
      if (
        this.activePointer !== null &&
        this.tool === 'chainsaw' &&
        this.pointer &&
        now - this.lastCut >= 50
      )
        this.cut(this.pointer, this.pointer, now);
      this.extra.update(
        this.tool,
        this.pointer,
        this.activePointer !== null,
        now,
        dt,
        this.reduced,
      );
      this.damage.render(context(this.canvas));
      this.particles.render(dt);
      this.extra.draw(
        context(this.effects),
        this.tool,
        this.pointer,
        this.activePointer !== null,
        now,
        this.reduced,
      );
      const age = now - this.lastHit;
      this.canvas.style.transform =
        !this.reduced && age < 180
          ? `translate(${Math.sin(age * 0.18) * 3 * (1 - age / 180)}px,${Math.cos(age * 0.21) * 2 * (1 - age / 180)}px)`
          : '';
      this.viewport?.render(
        this.pointer,
        this.tool,
        age,
        this.activePointer !== null,
        this.reduced,
      );
      if (now - this.lastProbe >= 1000) {
        let coverage = this.damage.coverage();
        if (
          this.pendingClean &&
          coverage < 0.001 &&
          !this.extra.hasBurningSpots()
        ) {
          this.damage.reset();
          coverage = 0;
          this.wasDamaged = false;
          this.pendingClean = false;
          this.audio.clean();
          this.callbacks.clean();
        }
        this.callbacks.coverage(coverage);
        this.lastProbe = now;
      }
    }
    this.lastFrame = now;
    this.frame = requestAnimationFrame(this.tick);
  };
  dispose() {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.pointerFollow.dispose();
    this.stopInput();
    this.audio.dispose();
    this.damage.dispose();
    this.particles.clear();
    this.extra.clear();
    this.viewport?.dispose();
  }
}
