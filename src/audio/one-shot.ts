/** Preloaded recorded impact, with bounded overlap and cancellable decoding. */
export class OneShot {
  private data: Promise<ArrayBuffer | null>;
  private buffer?: Promise<AudioBuffer | null>;
  private voices = new Map<AudioBufferSourceNode, GainNode>();
  private generation = 0;
  private failed = false;

  constructor(
    url: string,
    private volume = 0.65,
    private maxVoices = 8,
  ) {
    this.data = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('Sound unavailable');
        return response.arrayBuffer();
      })
      .catch(() => {
        this.failed = true;
        return null;
      });
  }

  prepare(context: AudioContext) {
    this.buffer ??= this.data
      .then((data) => (data ? context.decodeAudioData(data) : null))
      .catch(() => {
        this.failed = true;
        return null;
      });
    return this.buffer;
  }

  play(context: AudioContext) {
    if (this.failed || context.state === 'closed') return false;
    const generation = this.generation;
    const requested = performance.now();
    void this.prepare(context).then((buffer) => {
      if (
        !buffer ||
        generation !== this.generation ||
        context.state === 'closed' ||
        performance.now() - requested > 180
      )
        return;
      if (this.voices.size >= this.maxVoices) {
        const oldest = this.voices.keys().next().value!;
        this.voices.get(oldest)!.gain.value = 0;
        oldest.stop();
        this.voices.delete(oldest);
      }
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = this.volume;
      source.connect(gain).connect(context.destination);
      this.voices.set(source, gain);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        this.voices.delete(source);
      };
      source.start();
    });
    return true;
  }

  stop() {
    this.generation++;
    for (const [source, gain] of this.voices) {
      gain.gain.value = 0;
      source.stop();
    }
    this.voices.clear();
  }
}
