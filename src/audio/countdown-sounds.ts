import { OneShot } from './one-shot';
import tickUrl from '../assets/audio/countdown-tick.wav';
import goUrl from '../assets/audio/countdown-go.wav';

/** Unlock on a user gesture, then play in step with the countdown labels. */
export class CountdownSounds {
  private audio?: AudioContext;
  private tick = new OneShot(tickUrl, 0.45, 1);
  private go = new OneShot(goUrl, 0.5, 1);

  unlock() {
    this.audio ??= new AudioContext();
    void this.tick.prepare(this.audio);
    void this.go.prepare(this.audio);
    void this.audio.resume().catch(() => {});
  }

  play(go: boolean, muted: boolean) {
    if (!muted && this.audio?.state === 'running')
      (go ? this.go : this.tick).play(this.audio);
  }

  stop() {
    this.tick.stop();
    this.go.stop();
  }

  dispose() {
    this.stop();
    void this.audio?.close();
  }
}
