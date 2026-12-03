/** A cancellable, locally bundled loop; pending decodes never outlive a press. */
export class SampleLoop {
  private data: Promise<ArrayBuffer | null>;
  private buffer?: Promise<AudioBuffer | null>;
  private voice?: {
    source: AudioBufferSourceNode;
    gain: GainNode;
    audio: AudioContext;
  };
  private generation = 0;
  private failed = false;
  private requested = false;

  constructor(
    url: string,
    private volume = 0.22,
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

  prepare(audio: AudioContext) {
    this.buffer ??= this.data
      .then((data) => (data ? audio.decodeAudioData(data) : null))
      .catch(() => {
        this.failed = true;
        return null;
      });
    return this.buffer;
  }

  get unavailable() {
    return this.failed;
  }

  start(audio: AudioContext) {
    if (this.requested || this.failed || audio.state === 'closed') return;
    this.requested = true;
    const generation = ++this.generation;
    void this.prepare(audio)
      .then((buffer) => {
        if (
          !buffer ||
          generation !== this.generation ||
          audio.state === 'closed'
        )
          return;
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        source.buffer = buffer;
        source.loop = true;
        const now = audio.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(this.volume, now + 0.035);
        source.connect(gain).connect(audio.destination);
        this.voice = { source, gain, audio };
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        source.start(now);
      })
      .catch(() => {
        this.failed = true;
        this.requested = false;
      });
  }

  stop() {
    this.requested = false;
    this.generation++;
    const voice = this.voice;
    this.voice = undefined;
    if (!voice || voice.audio.state === 'closed') return;
    const now = voice.audio.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, 0.015);
    voice.source.stop(now + 0.08);
  }
}
