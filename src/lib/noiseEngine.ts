import type { NoiseType } from '../types';

/**
 * Generates a seamless looping noise sample array in [-1, 1].
 * Pre-generating a 4-second buffer once uses ~0% CPU during playback
 * compared to per-sample JS ScriptProcessor callbacks.
 */
export function generateNoiseSamples(
  type: Exclude<NoiseType, 'off'>,
  sampleCount: number
): Float32Array {
  const output = new Float32Array(sampleCount);

  if (type === 'brown') {
    let lastOut = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      output[i] = Math.max(-1, Math.min(1, lastOut * 3.5));
    }
  } else {
    // Paul Kellet's Pink Noise filter
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      output[i] = Math.max(-1, Math.min(1, pink * 0.11));
    }
  }

  // Crossfade last 1024 samples into first 1024 for a click-free loop
  const fade = Math.min(1024, Math.floor(sampleCount / 4));
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const tailIdx = sampleCount - fade + i;
    output[i] = output[i] * t + output[tailIdx] * (1 - t);
  }

  return output;
}

class NoiseEngine {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private currentType: NoiseType = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  start(type: NoiseType): void {
    if (type === this.currentType) return;
    this.stop();
    if (type === 'off') return;

    const ctx = this.ensureContext();
    const durationSec = 4;
    const sampleCount = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    buffer.getChannelData(0).set(generateNoiseSamples(type, sampleCount));

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.15);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.source = source;
    this.gain = gain;
    this.currentType = type;
  }

  stop(): void {
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.source = null;
    }
    if (this.gain) {
      this.gain.disconnect();
      this.gain = null;
    }
    this.currentType = 'off';
  }

  playChime(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const freqs = [528, 792];
      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.45);
      }
    } catch {
      // AudioContext blocked or unavailable
    }
  }
}

export const noiseEngine = new NoiseEngine();
