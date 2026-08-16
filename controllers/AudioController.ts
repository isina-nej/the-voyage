import { clamp } from "@/utils/math";

type Bus = "MASTER" | "AMBIENCE" | "OCEAN" | "SHIP" | "WILDLIFE" | "MUSIC";
type Environment = "open-ocean" | "storm" | "harbor";

function createNoiseBuffer(ctx: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

/**
 * Single audio bus graph (MASTER -> category buses -> destination), gated behind an explicit
 * start() call from the Enter Voyage gesture (autoplay policy, section 12/56). No external
 * audio files exist yet, so each bus is seeded with a procedurally synthesized placeholder
 * (filtered noise / oscillators) rather than left silent — real recordings drop in later by
 * swapping these generators for BufferSource loads, same bus graph, same call sites.
 */
class AudioController {
  private ctx: AudioContext | null = null;
  private buses: Partial<Record<Bus, GainNode>> = {};
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private muted = false;
  private started = false;

  start() {
    if (this.started) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.8;
    master.connect(ctx.destination);
    this.buses.MASTER = master;

    (["AMBIENCE", "OCEAN", "SHIP", "WILDLIFE", "MUSIC"] as Bus[]).forEach((name) => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(master);
      this.buses[name] = gain;
    });

    this.startOceanBed(ctx);
    this.startWind(ctx);
    this.startEngine(ctx);
    this.startMusicPad(ctx);

    this.fadeBus("OCEAN", 0.55, 2.5);
    this.fadeBus("AMBIENCE", 0.32, 3);
    this.fadeBus("SHIP", 0.22, 2);
    this.fadeBus("MUSIC", 0.1, 4);

    this.started = true;
  }

  private fadeBus(name: Bus, target: number, duration: number) {
    const bus = this.buses[name];
    if (!bus || !this.ctx) return;
    const now = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(target, now + duration);
  }

  private startOceanBed(ctx: AudioContext) {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 6, true);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 650;
    src.connect(filter).connect(this.buses.OCEAN!);
    src.start();
  }

  private startWind(ctx: AudioContext) {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 5, false);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    filter.Q.value = 0.5;
    src.connect(filter).connect(this.buses.AMBIENCE!);
    src.start();
  }

  private startEngine(ctx: AudioContext) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 52;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    osc.connect(gain).connect(this.buses.SHIP!);
    osc.start();

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 3;
    lfo.connect(lfoGain).connect(osc.detune);
    lfo.start();

    this.engineOsc = osc;
    this.engineGain = gain;
  }

  private startMusicPad(ctx: AudioContext) {
    [220, 329.6].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      osc.connect(gain).connect(this.buses.MUSIC!);
      osc.start();
    });
  }

  /** Ship speed, normalized 0-1 — engine loudness/pitch tracks it each frame. */
  setEngineIntensity(speedFraction: number) {
    if (!this.ctx || !this.engineGain || !this.engineOsc) return;
    const t = clamp(speedFraction, 0, 1);
    const now = this.ctx.currentTime;
    this.engineGain.gain.linearRampToValueAtTime(0.12 + t * 0.35, now + 0.25);
    this.engineOsc.frequency.linearRampToValueAtTime(48 + t * 22, now + 0.25);
  }

  /** Generic environment crossfade hook — only 'open-ocean' is populated in this slice. */
  transitionTo(env: Environment) {
    if (env === "open-ocean") {
      this.fadeBus("OCEAN", 0.55, 2);
      this.fadeBus("AMBIENCE", 0.32, 2);
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.buses.MASTER) return;
    this.buses.MASTER.gain.linearRampToValueAtTime(muted ? 0 : 0.8, this.ctx.currentTime + 0.4);
  }
}

export const audioController = new AudioController();
