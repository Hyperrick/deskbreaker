import { ToyAudio } from '../audio/synth';
import { DamageSurfaces, type Point } from '../damage/surfaces';
import { Termites } from '../effects/termites';
import { Flames } from '../effects/flames';
import { FlameSprite } from '../effects/flame-sprite';
import { BurningSpots } from '../effects/burning-spots';
import { drawLightning } from '../effects/lightning';
import { t } from '../i18n';
import type { Tool } from '../tools/types';

/** The five additional toys share input timing, but keep damage and swarm state separate. */
export class ExtraTools {
  private termites = new Termites();
  private flameSprite = new FlameSprite();
  private flames = new Flames(this.flameSprite);
  private burning: BurningSpots;
  private lastPhasePoint: Point | null = null;
  private lastTermiteChew = -10000;
  private lastAction = 0;
  private stampIndex = 0;
  private stampTexts: string[] = [];
  private color = '#f25f67';
  constructor(
    private damage: DamageSurfaces,
    private audio: ToyAudio,
    private damaged: () => void,
  ) {
    this.burning = new BurningSpots(this.flameSprite, (point, radius) => {
      this.damage.burn(point, radius);
      this.damaged();
    });
  }
  setColor(color: string) {
    this.color = color;
  }
  setStampTexts(text: string[]) {
    this.stampTexts = text.map((entry) => entry.trim().toUpperCase()).filter(Boolean);
    this.stampIndex = 0;
  }
  down(tool: Tool, point: Point, now: number) {
    this.lastPhasePoint = null;
    this.lastAction = now - 1000;
    if (tool === 'stamp') {
      const words = [
        t('stamp.approved'),
        t('stamp.denied'),
        t('stamp.late'),
        t('stamp.lol'),
        t('stamp.urgent'),
        t('stamp.asap'),
        t('stamp.confidential'),
        t('stamp.final'),
        t('stamp.revised'),
        t('stamp.overdue'),
        t('stamp.forReview'),
        t('stamp.needsApproval'),
        t('stamp.notMyJob'),
        t('stamp.perMyEmail'),
        t('stamp.seeAttached'),
        t('stamp.noBudget'),
        t('stamp.outOfOffice'),
        t('stamp.replyAll'),
        t('stamp.nextMeeting'),
        t('stamp.circleBack'),
      ];
      const index = this.stampIndex++;
      this.damage.stamp(
        point,
        (this.stampTexts.length ? this.stampTexts[index % this.stampTexts.length] : words[index % words.length]),
        index % 2 === 1,
      );
      this.hitTermites(point, point, 42);
      this.audio.stamp();
      this.damaged();
    } else if (tool === 'termites') {
      const squished = this.hitTermites(point, point, 15, 1) > 0;
      if (!squished) this.termites.pour(point);
      if (!squished) this.audio.termite(false);
    } else if (tool === 'phaser') {
      this.audio.startPhase();
      this.act(tool, point, now);
    } else if (tool === 'flamethrower') {
      this.audio.startFlame();
      this.act(tool, point, now);
    } else {
      this.act(tool, point, now);
    }
  }
  private act(tool: Tool, point: Point, now: number) {
    if (tool === 'flamethrower') {
      this.burning.ignite(point);
      this.hitTermites(point, point, 35);
      this.audio.flame();
    } else if (tool === 'paint') {
      this.damage.paint(point, this.color);
      this.hitTermites(point, point, 30);
      this.audio.paint();
    } else if (tool === 'phaser') {
      const from = this.lastPhasePoint ?? point;
      this.damage.phaseStroke(from, point);
      this.hitTermites(from, point, 24);
      this.lastPhasePoint = { ...point };
    } else return;
    this.lastAction = now;
    this.damaged();
  }
  hitTermites(from: Point, to: Point, radius: number, limit = Infinity) {
    const hits = this.termites.hit(from, to, radius, limit);
    if (hits.length) {
      for (const hit of hits) this.damage.blood(hit);
      this.audio.termite(true);
      this.damaged();
    }
    return hits.length;
  }
  burnStroke(from: Point, to: Point) {
    this.burning.igniteStroke(from, to);
    this.hitTermites(from, to, 35);
    this.damaged();
  }
  update(
    tool: Tool,
    point: Point | null,
    active: boolean,
    now: number,
    dt: number,
    reduced: boolean,
  ) {
    this.flames.update(point, active && tool === 'flamethrower', dt, reduced);
    this.burning.update(dt);
    this.termites.update(dt, (p) => {
      this.lastTermiteChew = now;
      this.damage.chew(p);
      this.damaged();
    });
    const termitesAlive = this.termites.hasActive();
    this.audio.updateTermites(termitesAlive, now - this.lastTermiteChew < 900);
    if (!termitesAlive) this.lastTermiteChew = -10000;
    if (
      active &&
      point &&
      now - this.lastAction >= (tool === 'phaser' ? 35 : 110)
    )
      this.act(tool, point, now);
  }
  draw(
    c: CanvasRenderingContext2D,
    tool: Tool,
    point: Point | null,
    active: boolean,
    now: number,
    reduced: boolean,
  ) {
    this.termites.draw(c);
    this.burning.draw(c, reduced);
    this.flames.draw(c, point, active && tool === 'flamethrower', reduced);
    if (!active || !point) return;
    c.save();
    c.lineCap = 'round';
    if (tool === 'phaser') {
      drawLightning(c, point, now, reduced);
    } else if (tool === 'paint') {
      c.strokeStyle = this.color;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(point.x + 38, point.y + 32);
      c.lineTo(point.x, point.y);
      c.stroke();
    }
    c.restore();
  }
  wash(from: Point, to: Point) {
    this.termites.wash(from, to);
    this.burning.wash(from, to);
  }
  hasBurningSpots() {
    return this.burning.hasActive();
  }
  clear() {
    this.lastPhasePoint = null;
    this.termites.clear();
    this.lastTermiteChew = -10000;
    this.audio.updateTermites(false, false);
    this.flames.clear();
    this.burning.clear();
  }
}
