/** Continuous placeholder until the recorded electricity loop is supplied. */
export class ElectricHum {
  private voice?: {
    sources: OscillatorNode[];
    gain: GainNode;
    context: AudioContext;
  };

  start(context: AudioContext) {
    this.stop();
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.014, now + 0.04);
    gain.connect(context.destination);
    const sources = [92, 139].map((frequency, i) => {
      const source = context.createOscillator();
      source.type = i ? 'triangle' : 'sawtooth';
      source.frequency.value = frequency;
      source.connect(gain);
      source.onended = () => source.disconnect();
      source.start(now);
      return source;
    });
    this.voice = { sources, gain, context };
  }

  stop() {
    const voice = this.voice;
    this.voice = undefined;
    if (!voice || voice.context.state === 'closed') return;
    const now = voice.context.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, 0.01);
    voice.sources.forEach((source) => source.stop(now + 0.05));
    voice.sources.at(-1)!.onended = () => {
      voice.sources.at(-1)!.disconnect();
      voice.gain.disconnect();
    };
  }
}
