import { OneShot } from './one-shot';
import { SampleLoop } from './sample-loop';
import releaseUrl from '../assets/audio/termites-release-01.wav';
import squishUrl from '../assets/audio/termite-squish-01.wav';
import crawlUrl from '../assets/audio/termites-crawl-loop.wav';
import chewUrl from '../assets/audio/termites-chew-loop.wav';

/** Ambience belongs to the swarm and continues when the player switches tools. */
export class TermiteSounds {
  private release = new OneShot(releaseUrl, 0.5, 3);
  private squish = new OneShot(squishUrl, 0.5, 3);
  private crawl = new SampleLoop(crawlUrl, 0.35);
  private chew = new SampleLoop(chewUrl, 0.26);
  private crawling = false;
  private chewing = false;

  prepare(context: AudioContext) {
    for (const sample of [this.release, this.squish, this.crawl, this.chew])
      void sample.prepare(context);
  }

  play(context: AudioContext, squished: boolean) {
    return (squished ? this.squish : this.release).play(context);
  }

  update(
    context: AudioContext | undefined,
    crawling: boolean,
    chewing: boolean,
  ) {
    crawling = Boolean(context && crawling);
    chewing = Boolean(context && crawling && chewing);
    if (crawling !== this.crawling) {
      this.crawling = crawling;
      if (crawling) this.crawl.start(context!);
      else this.crawl.stop();
    }
    if (chewing !== this.chewing) {
      this.chewing = chewing;
      if (chewing) this.chew.start(context!);
      else this.chew.stop();
    }
  }

  stopTransient() {
    this.release.stop();
    this.squish.stop();
  }

  stopAmbience() {
    this.update(undefined, false, false);
  }

  stop() {
    this.stopTransient();
    this.stopAmbience();
  }
}
