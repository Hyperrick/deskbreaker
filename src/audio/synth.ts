import { SampleLoop } from './sample-loop';
import { ElectricHum } from './electric-hum';
import { OneShot } from './one-shot';
import { TermiteSounds } from './termite-sounds';
import hammerUrl from '../assets/audio/hammer-hit-01.wav';
import { ChainsawSounds } from './chainsaw-sounds';
import glassCrack1 from '../assets/audio/glass-crack-01.wav';
import glassCrack2 from '../assets/audio/glass-crack-02.wav';
import glassCrack3 from '../assets/audio/glass-crack-03.wav';
import glassCrack4 from '../assets/audio/glass-crack-04.wav';
import glassShatter from '../assets/audio/glass-shatter-01.wav';
import washLoop from '../assets/audio/wash-scrub-loop.wav';
import phaserLoop from '../assets/audio/phaser-loop.wav';
import machinegunLoop from '../assets/audio/machinegun-loop.wav';
import flamethrowerStart from '../assets/audio/flamethrower-start.wav';
import flamethrowerLoop from '../assets/audio/flamethrower-loop.wav';
import paintShot from '../assets/audio/paint-shot-01.wav';
import stampHit from '../assets/audio/stamp-hit-01.wav';
import screenPieceFall from '../assets/audio/screen-piece-fall-01.wav';
import flamethrowerStop from '../assets/audio/flamethrower-stop-01.wav';

export class ToyAudio {
  private audio?: AudioContext;
  private muted = false;
  private noiseBuffer?: AudioBuffer;
  private voices = new Set<AudioScheduledSourceNode>();
  private chainsaw = new ChainsawSounds();
  private electric = new ElectricHum();
  private hammer = new OneShot(hammerUrl);
  private glassCracks = [
    glassCrack1,
    glassCrack2,
    glassCrack3,
    glassCrack4,
  ].map((url) => new OneShot(url, 0.28));
  private glassShatter = new OneShot(glassShatter, 0.55);
  private washing = new SampleLoop(washLoop, 0.27);
  private phaser = new SampleLoop(phaserLoop, 0.3);
  private machinegun = new SampleLoop(machinegunLoop, 0.32);
  private flamethrower = new SampleLoop(flamethrowerLoop, 0.25);
  private flameStart = new OneShot(flamethrowerStart, 0.38);
  private flameStop = new OneShot(flamethrowerStop, 0.4, 2);
  private paintShot = new OneShot(paintShot, 0.3, 3);
  private stampHit = new OneShot(stampHit, 0.65);
  private pieceFall = new OneShot(screenPieceFall, 0.55, 3);
  private termiteSounds = new TermiteSounds();
  private crackIndex = 0;
  unlock() {
    if (this.muted) return;
    this.audio ??= new AudioContext();
    void this.hammer.prepare(this.audio);
    for (const sample of [
      ...this.glassCracks,
      this.glassShatter,
      this.washing,
      this.phaser,
      this.machinegun,
      this.flamethrower,
      this.flameStart,
      this.flameStop,
      this.paintShot,
      this.stampHit,
      this.pieceFall,
    ])
      void sample.prepare(this.audio);
    this.chainsaw.prepare(this.audio);
    this.termiteSounds.prepare(this.audio);
    void this.audio.resume().catch(() => {});
  }
  setMuted(value: boolean) {
    this.muted = value;
    if (value) this.stop();
  }
  private tone(
    frequency: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ) {
    const a = this.audio;
    if (!a || this.muted || a.state !== 'running' || this.voices.size >= 24)
      return;
    const oscillator = a.createOscillator(),
      gain = a.createGain();
    const start = a.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(40, frequency * 0.42),
      start + duration,
    );
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(a.destination);
    this.voices.add(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      this.voices.delete(oscillator);
    };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }
  private noise(duration: number, volume: number, frequency: number) {
    const a = this.audio;
    if (!a || this.muted || a.state !== 'running' || this.voices.size >= 24)
      return;
    if (!this.noiseBuffer) {
      this.noiseBuffer = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = a.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = a.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    const gain = a.createGain();
    const now = a.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(a.destination);
    this.voices.add(source);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      this.voices.delete(source);
    };
    source.start(now);
    source.stop(now + duration);
  }
  impact(shatter: boolean) {
    if (this.muted) return;
    const recorded = this.audio && this.hammer.play(this.audio);
    if (!recorded) {
      this.tone(120 + Math.random() * 45, 0.13, 0.22, 'triangle');
      this.noise(0.07, 0.045, 750);
    }
    if (this.audio) {
      if (shatter) this.glassShatter.play(this.audio);
      else
        this.glassCracks[this.crackIndex++ % this.glassCracks.length].play(
          this.audio,
        );
    }
  }
  gunshot() {
    if (this.audio && !this.muted && !this.machinegun.unavailable) {
      this.machinegun.start(this.audio);
      return;
    }
    this.tone(100 + Math.random() * 25, 0.08, 0.11, 'triangle');
    this.noise(0.07, 0.08, 1400 + Math.random() * 350);
  }
  saw() {
    if (!this.chainsaw.unavailable) return;
    this.tone(85 + Math.random() * 15, 0.12, 0.045, 'sawtooth');
    this.noise(0.11, 0.035, 650 + Math.random() * 200);
  }
  startSaw() {
    if (this.audio && !this.muted) this.chainsaw.start(this.audio);
  }
  endSaw() {
    if (this.audio && !this.muted) this.chainsaw.end(this.audio);
  }
  wash() {
    if (this.audio && !this.muted && !this.washing.unavailable) {
      this.washing.start(this.audio);
      return;
    }
    const a = this.audio;
    if (!a || this.muted || a.state !== 'running' || this.voices.size >= 24)
      return;
    const oscillator = a.createOscillator(),
      gain = a.createGain();
    const now = a.currentTime;
    const pitch = 1050 + Math.random() * 250;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(pitch, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      pitch * 1.65,
      now + 0.045,
    );
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.17);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    oscillator.connect(gain).connect(a.destination);
    this.voices.add(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      this.voices.delete(oscillator);
    };
    oscillator.start(now);
    oscillator.stop(now + 0.19);
    this.noise(0.12, 0.012, 2400);
  }
  flame() {
    if (this.audio && !this.muted && !this.flamethrower.unavailable) {
      this.flamethrower.start(this.audio);
      return;
    }
    this.noise(0.13, 0.045, 450 + Math.random() * 250);
    this.tone(95, 0.12, 0.025, 'sawtooth');
  }
  paint() {
    if (this.muted) return;
    if (this.audio && this.paintShot.play(this.audio)) return;
    this.noise(0.09, 0.025, 950);
    this.tone(300 + Math.random() * 150, 0.08, 0.025, 'sine');
  }
  startPhase() {
    if (!this.audio || this.muted) return;
    if (this.phaser.unavailable) this.electric.start(this.audio);
    else this.phaser.start(this.audio);
  }
  startFlame() {
    this.flameStop.stop();
    if (this.audio && !this.muted) this.flameStart.play(this.audio);
  }
  endFlame() {
    if (this.audio && !this.muted) this.flameStop.play(this.audio);
  }
  screenPieceFell() {
    if (this.audio && !this.muted) this.pieceFall.play(this.audio);
  }
  toolHover() {
    if (this.muted) return;
    this.unlock();
    const audio = this.audio!;
    void audio
      .resume()
      .then(() => {
        if (this.muted || audio.state !== 'running') return;
        this.noise(0.018, 0.045, 2400);
        this.tone(180, 0.025, 0.025, 'triangle');
      })
      .catch(() => {});
  }
  stamp() {
    if (this.muted) return;
    if (this.audio && this.stampHit.play(this.audio)) return;
    this.tone(90, 0.12, 0.13, 'triangle');
    this.noise(0.08, 0.05, 500);
  }
  termite(squished: boolean) {
    if (this.muted) return;
    if (this.audio && this.termiteSounds.play(this.audio, squished)) return;
    this.tone(squished ? 380 : 720, 0.1, 0.03, 'triangle');
    this.noise(0.07, 0.018, squished ? 400 : 1800);
  }
  updateTermites(alive: boolean, chewing: boolean) {
    this.termiteSounds.update(
      this.audio,
      alive && !this.muted && document.hasFocus(),
      chewing,
    );
  }
  suspendTermites() {
    this.termiteSounds.stopAmbience();
  }
  clean() {
    [660, 830, 990, 1320].forEach((f, i) =>
      this.tone(f, 0.25, 0.035, 'sine', i * 0.08),
    );
  }
  stopHeld() {
    this.flameStart.stop();
    this.washing.stop();
    this.phaser.stop();
    this.chainsaw.stopMotor();
    this.machinegun.stop();
    this.flamethrower.stop();
    this.electric.stop();
    for (const voice of this.voices) {
      try {
        voice.stop();
      } catch {
        /* already ended */
      }
    }
  }
  stopTransient() {
    this.stopHeld();
    this.hammer.stop();
    this.glassCracks.forEach((sample) => sample.stop());
    this.glassShatter.stop();
    this.paintShot.stop();
    this.stampHit.stop();
    this.pieceFall.stop();
    this.termiteSounds.stopTransient();
  }
  stop() {
    this.stopTransient();
    this.chainsaw.stop();
    this.flameStop.stop();
    this.termiteSounds.stopAmbience();
  }
  dispose() {
    this.stop();
    void this.audio?.close();
  }
}
