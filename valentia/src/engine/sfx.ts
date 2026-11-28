/**
 * NES-like UI/combat blips + looping BGM via Web Audio (no asset files).
 * Pulse lead + pulse harmony + triangle bass + noise ≈ Gaiden's 2A03 feel.
 * Motifs are original approximations — not ROM dumps.
 * Failures are silent — browsers may block until a user gesture.
 */

type SfxKind =
  | "select"
  | "move"
  | "hit"
  | "crit"
  | "miss"
  | "combat"
  | "levelup"
  | "promote"
  | "ok"
  | "cancel"
  | "fanfare";
type BgmKind = "title" | "map" | "battle" | "dungeon" | "ending" | "none";

let ctx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmKind: BgmKind = "none";
let bgmStep = 0;

/** NES 2A03 pulse duty cycles: 12.5% / 25% / 50%. */
type DutyCycle = 0.125 | 0.25 | 0.5;
const dutyWaves = new Map<DutyCycle, PeriodicWave>();

function periodicDuty(ac: AudioContext, duty: DutyCycle): PeriodicWave {
  let wave = dutyWaves.get(duty);
  if (wave) return wave;
  const n = 48;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    imag[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
  }
  wave = ac.createPeriodicWave(real, imag, { disableNormalization: false });
  dutyWaves.set(duty, wave);
  return wave;
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  gain = 0.05,
  slideTo?: number,
) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function pulse(
  freq: number,
  dur: number,
  gain = 0.04,
  duty: DutyCycle = 0.25,
) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.setPeriodicWave(periodicDuty(ac, duty));
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/**
 * NES 2A03 noise channel: 15-bit LFSR (long) or 7-bit mode (short/metallic).
 * Clocked near the APU noise timer; not white Math.random noise.
 */
function lfsrNoise(
  len: number,
  mode: "long" | "short" = "long",
  timerPeriod = 8,
): Float32Array {
  const data = new Float32Array(len);
  let reg = 1; // nonzero seed
  let clock = 0;
  const period = Math.max(1, timerPeriod);
  for (let i = 0; i < len; i++) {
    if (clock-- <= 0) {
      clock = period;
      const bit0 = reg & 1;
      const tap = mode === "short" ? (reg >> 6) & 1 : (reg >> 1) & 1;
      const feedback = bit0 ^ tap;
      reg = (reg >> 1) | (feedback << 14);
      reg &= 0x7fff;
    }
    data[i] = reg & 1 ? 0.45 : -0.45;
  }
  return data;
}

function noiseBurst(
  dur: number,
  gain = 0.03,
  cutoff = 1200,
  mode: "long" | "short" = "long",
  timerPeriod = 8,
) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const noise = lfsrNoise(len, mode, timerPeriod);
  buf.getChannelData(0).set(noise);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = cutoff;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(t0);
  src.stop(t0 + dur);
}

const PLAY: Record<SfxKind, () => void> = {
  select: () => pulse(520, 0.05, 0.038, 0.125),
  move: () => tone(280, 0.04, "triangle", 0.035),
  hit: () => {
    tone(160, 0.08, "sawtooth", 0.05, 80);
    noiseBurst(0.06, 0.035, 900, "long", 6);
  },
  crit: () => {
    pulse(440, 0.06, 0.048, 0.5);
    pulse(660, 0.1, 0.04, 0.25);
    noiseBurst(0.05, 0.038, 2200, "short", 4);
    noiseBurst(0.09, 0.03, 1100, "long", 10);
  },
  miss: () => {
    tone(220, 0.05, "triangle", 0.03, 110);
    noiseBurst(0.04, 0.02, 600, "long", 14);
  },
  combat: () => {
    pulse(330, 0.06, 0.04, 0.125);
    setTimeout(() => pulse(440, 0.07, 0.038, 0.25), 45);
    setTimeout(() => noiseBurst(0.05, 0.02, 1400, "short", 5), 70);
  },
  levelup: () => {
    [262, 330, 392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => pulse(f, 0.1, 0.04 + i * 0.002), i * 75);
    });
    setTimeout(() => noiseBurst(0.06, 0.015, 1800, "short", 3), 480);
  },
  promote: () => {
    [330, 392, 494, 659, 784, 988].forEach((f, i) => {
      setTimeout(() => pulse(f, 0.11, 0.045), i * 85);
    });
    setTimeout(() => {
      pulse(1175, 0.18, 0.05);
      noiseBurst(0.08, 0.02, 2000, "short", 4);
    }, 540);
  },
  ok: () => pulse(600, 0.07, 0.038),
  cancel: () => tone(220, 0.06, "triangle", 0.035, 140),
  fanfare: () => {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => pulse(f, 0.12, 0.042), i * 90);
    });
  },
};

export function playSfx(kind: SfxKind) {
  try {
    PLAY[kind]();
  } catch {
    /* ignore */
  }
}

export function unlockAudio() {
  audio();
}

/**
 * Longer multi-channel phrase loops in Gaiden's mood (original motifs —
 * not ROM dumps). Pulse lead + pulse harmony + triangle bass + noise.
 */
const TITLE_PHRASE = [
  392, 392, 440, 494, 523, 494, 440, 392, 349, 392, 330, 294, 262, 294, 330, 349,
  392, 440, 494, 523, 587, 523, 494, 440, 392, 349, 330, 294, 262, 0, 262, 294,
];
const TITLE_HARM = [
  494, 494, 523, 587, 659, 587, 523, 494, 440, 494, 415, 370, 330, 370, 415, 440,
  494, 523, 587, 659, 740, 659, 587, 523, 494, 440, 415, 370, 330, 0, 330, 370,
];
const TITLE_BASS = [
  196, 196, 220, 247, 262, 247, 220, 196, 175, 196, 165, 147, 131, 147, 165, 175,
  196, 220, 247, 262, 294, 262, 247, 220, 196, 175, 165, 147, 131, 131, 131, 147,
];

const MAP_PHRASE = [
  392, 440, 494, 523, 587, 523, 494, 440, 392, 349, 330, 349, 392, 440, 392, 330,
  294, 330, 349, 392, 440, 494, 440, 392, 349, 392, 440, 494, 523, 494, 440, 392,
  330, 349, 392, 440, 494, 523, 587, 523, 494, 440, 392, 349, 330, 294, 262, 294,
];
const MAP_HARM = [
  523, 587, 659, 698, 784, 698, 659, 587, 523, 494, 440, 494, 523, 587, 523, 440,
  392, 440, 494, 523, 587, 659, 587, 523, 494, 523, 587, 659, 698, 659, 587, 523,
  440, 494, 523, 587, 659, 698, 784, 698, 659, 587, 523, 494, 440, 392, 330, 370,
];
const MAP_BASS = [
  196, 220, 247, 262, 294, 262, 247, 220, 196, 175, 165, 175, 196, 220, 196, 165,
  147, 165, 175, 196, 220, 247, 220, 196, 175, 196, 220, 247, 262, 247, 220, 196,
  165, 175, 196, 220, 247, 262, 294, 262, 247, 220, 196, 175, 165, 147, 131, 147,
];

/** Driving battle motif — syncopated pulses like FE2 map combat cues. */
const BATTLE_PHRASE = [
  392, 0, 392, 523, 494, 0, 440, 392, 330, 0, 349, 392, 440, 523, 0, 494,
  392, 330, 262, 0, 294, 330, 349, 392, 330, 0, 294, 262, 247, 262, 294, 330,
  392, 0, 440, 494, 523, 0, 587, 523, 494, 0, 440, 392, 349, 392, 440, 494,
  523, 0, 494, 440, 392, 330, 349, 0, 392, 440, 494, 523, 0, 659, 523, 392,
];
const BATTLE_HARM = [
  523, 0, 523, 659, 587, 0, 523, 494, 415, 0, 440, 494, 523, 659, 0, 587,
  523, 415, 330, 0, 370, 415, 440, 494, 415, 0, 370, 330, 311, 330, 370, 415,
  523, 0, 587, 659, 698, 0, 784, 698, 659, 0, 587, 523, 494, 523, 587, 659,
  698, 0, 659, 587, 523, 415, 440, 0, 523, 587, 659, 698, 0, 880, 698, 523,
];
const BATTLE_BASS = [
  98, 98, 98, 131, 123, 123, 110, 98, 82, 82, 87, 98, 110, 131, 131, 123,
  98, 82, 65, 65, 73, 82, 87, 98, 82, 82, 73, 65, 61, 65, 73, 82,
  98, 98, 110, 123, 131, 131, 147, 131, 123, 123, 110, 98, 87, 98, 110, 123,
  131, 131, 123, 110, 98, 82, 87, 87, 98, 110, 123, 131, 131, 165, 131, 98,
];

const DUNGEON_PHRASE = [
  196, 220, 233, 247, 262, 247, 233, 220, 196, 175, 165, 175, 196, 220, 196, 147,
  165, 175, 196, 220, 233, 220, 196, 175, 147, 165, 175, 196, 0, 147, 131, 147,
];
const DUNGEON_HARM = [
  247, 277, 294, 311, 330, 311, 294, 277, 247, 220, 208, 220, 247, 277, 247, 185,
  208, 220, 247, 277, 294, 277, 247, 220, 185, 208, 220, 247, 0, 185, 165, 185,
];
const DUNGEON_BASS = [
  98, 110, 116, 123, 131, 123, 116, 110, 98, 87, 82, 87, 98, 110, 98, 73,
  82, 87, 98, 110, 116, 110, 98, 87, 73, 82, 87, 98, 98, 73, 65, 73,
];

/** Soft post-victory hymn — major rising figures. */
const ENDING_PHRASE = [
  392, 440, 494, 523, 587, 659, 587, 523, 494, 523, 587, 659, 784, 659, 587, 523,
  440, 494, 523, 587, 659, 698, 659, 587, 523, 494, 440, 392, 349, 392, 440, 494,
];
const ENDING_HARM = [
  523, 587, 659, 698, 784, 880, 784, 698, 659, 698, 784, 880, 1046, 880, 784, 698,
  587, 659, 698, 784, 880, 932, 880, 784, 698, 659, 587, 523, 494, 523, 587, 659,
];
const ENDING_BASS = [
  196, 220, 247, 262, 294, 330, 294, 262, 247, 262, 294, 330, 392, 330, 294, 262,
  220, 247, 262, 294, 330, 349, 330, 294, 262, 247, 220, 196, 175, 196, 220, 247,
];

function tickBgm() {
  if (bgmKind === "none") return;
  const phrase =
    bgmKind === "title"
      ? TITLE_PHRASE
      : bgmKind === "map"
        ? MAP_PHRASE
        : bgmKind === "dungeon"
          ? DUNGEON_PHRASE
          : bgmKind === "ending"
            ? ENDING_PHRASE
            : BATTLE_PHRASE;
  const harm =
    bgmKind === "title"
      ? TITLE_HARM
      : bgmKind === "map"
        ? MAP_HARM
        : bgmKind === "dungeon"
          ? DUNGEON_HARM
          : bgmKind === "ending"
            ? ENDING_HARM
            : BATTLE_HARM;
  const bass =
    bgmKind === "title"
      ? TITLE_BASS
      : bgmKind === "map"
        ? MAP_BASS
        : bgmKind === "dungeon"
          ? DUNGEON_BASS
          : bgmKind === "ending"
            ? ENDING_BASS
            : BATTLE_BASS;
  const i = bgmStep % phrase.length;
  const freq = phrase[i]!;
  const harmFreq = harm[i % harm.length]!;
  const bassFreq = bass[i % bass.length]!;
  const gain =
    bgmKind === "battle"
      ? 0.024
      : bgmKind === "dungeon"
        ? 0.015
        : bgmKind === "ending"
          ? 0.022
          : bgmKind === "title"
            ? 0.019
            : 0.017;
  const dur =
    bgmKind === "battle"
      ? 0.09
      : bgmKind === "dungeon"
        ? 0.2
        : bgmKind === "ending"
          ? 0.18
          : bgmKind === "title"
            ? 0.14
            : 0.145;
  if (freq > 0) {
    pulse(freq, dur, gain, 0.125);
  }
  // Second pulse channel — Gaiden-ish harmony on even steps (25% duty)
  if (bgmStep % 2 === 0 && harmFreq > 0) {
    pulse(harmFreq, dur * 0.85, gain * 0.45, 0.25);
  }
  if (bgmStep % 2 === 0 && bassFreq > 0) {
    tone(bassFreq, dur + 0.04, "triangle", gain * 0.65);
  }
  if (bgmKind === "battle" && bgmStep % 4 === 3) {
    noiseBurst(0.035, 0.011, 2400, "short", 3);
  }
  if (bgmKind === "dungeon" && bgmStep % 8 === 0) {
    noiseBurst(0.12, 0.01, 280, "long", 18);
  }
  if (bgmKind === "ending" && bgmStep % 16 === 8) {
    noiseBurst(0.05, 0.008, 1800, "short", 5);
  }
  bgmStep += 1;
}

export function stopBgm() {
  if (bgmTimer != null) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  bgmKind = "none";
  bgmStep = 0;
}

export function startBgm(kind: Exclude<BgmKind, "none">) {
  unlockAudio();
  if (bgmKind === kind && bgmTimer != null) return;
  stopBgm();
  bgmKind = kind;
  bgmStep = 0;
  tickBgm();
  const ms =
    kind === "map"
      ? 195
      : kind === "dungeon"
        ? 280
        : kind === "ending"
          ? 240
          : kind === "title"
            ? 200
            : 125;
  bgmTimer = window.setInterval(tickBgm, ms);
}
