import { OneShot } from './one-shot';
import { SampleLoop } from './sample-loop';
import startUrl from '../assets/audio/chainsaw-start.wav';
import loopUrl from '../assets/audio/chainsaw-loop.wav';
import stopUrl from '../assets/audio/chainsaw-stop.wav';

/** A press starts the motor; releasing it cancels the pending loop and winds down. */
export class ChainsawSounds {
  private startSound = new OneShot(startUrl, 0.4, 1);
  private loop = new SampleLoop(loopUrl, 0.25);
  private stopSound = new OneShot(stopUrl, 0.4, 1);
  private timer?: ReturnType<typeof setTimeout>;
  private active = false;

  prepare(audio: AudioContext) {
    void this.startSound.prepare(audio);
    void this.loop.prepare(audio);
    void this.stopSound.prepare(audio);
  }

  get unavailable() {
    return this.loop.unavailable;
  }

  start(audio: AudioContext) {
    if (this.active) return;
    this.active = true;
    this.stopSound.stop();
    this.startSound.play(audio);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.active) this.loop.start(audio);
    }, 700);
  }

  end(audio: AudioContext) {
    if (!this.active) return;
    this.stopMotor();
    this.stopSound.play(audio);
  }

  stopMotor() {
    this.active = false;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.startSound.stop();
    this.loop.stop();
  }

  stop() {
    this.stopMotor();
    this.stopSound.stop();
  }
}
