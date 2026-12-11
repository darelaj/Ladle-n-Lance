/** Procedural retro SFX and chiptune music via Web Audio API. */

export type SfxName =
  | 'step'
  | 'hit'
  | 'shove'
  | 'fall'
  | 'splash'
  | 'blast'
  | 'steam'
  | 'shot'
  | 'slip'
  | 'reflect'
  | 'coin'
  | 'click'
  | 'turn'
  | 'win'
  | 'lose';

export type MusicTrack = 'calm' | 'combat';

const MUTE_KEY = 'ladle-n-lance-muted';
const LOOKAHEAD_MS = 100;
const SCHEDULE_AHEAD_S = 0.22;

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readMuted();
let activeTrack: MusicTrack | null = null;
let desiredTrack: MusicTrack | null = null;
let stepIndex = 0;
let nextNoteTime = 0;
let schedulerId: number | null = null;
let unlocked = false;

function readMuted(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMuted(value: boolean) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // Ignore storage errors (private mode, quota, etc.)
  }
}

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);
    noiseBuffer = createNoiseBuffer(ctx);
    bindUnlock();
  }
  return ctx;
}

function createNoiseBuffer(c: AudioContext): AudioBuffer {
  const length = Math.floor(c.sampleRate * 0.5);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function bindUnlock() {
  if (unlocked || typeof window === 'undefined') return;
  const resume = () => {
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        unlocked = true;
        if (desiredTrack && !muted && !document.hidden) startScheduler(desiredTrack);
      });
    } else {
      unlocked = true;
    }
  };
  for (const ev of ['pointerdown', 'keydown', 'click'] as const) {
    window.addEventListener(ev, resume, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stopScheduler();
    } else if (desiredTrack && !muted && ctx.state === 'running') {
      startScheduler(desiredTrack);
    }
  });
}

function ready(): AudioContext | null {
  if (muted) return null;
  const c = ensureContext();
  if (!c || c.state !== 'running') return null;
  return c;
}

function tone(
  c: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  when = c.currentTime,
  delay = 0,
) {
  if (!masterGain) return;
  const t0 = when + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noise(
  c: AudioContext,
  duration: number,
  filterFreqStart: number,
  filterFreqEnd: number,
  gainPeak: number,
  filterType: BiquadFilterType = 'bandpass',
  when = c.currentTime,
) {
  if (!masterGain || !noiseBuffer) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreqStart, when);
  if (filterFreqEnd !== filterFreqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreqEnd), when + duration);
  }
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(gainPeak, when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(when);
  src.stop(when + duration + 0.02);
}

export function playSfx(name: SfxName) {
  const c = ready();
  if (!c) return;
  const now = c.currentTime;
  switch (name) {
    case 'step': {
      const pitch = 150 + Math.random() * 45;
      tone(c, pitch, pitch * 0.65, 0.055, 'triangle', 0.12, now);
      noise(c, 0.035, 900, 450, 0.05, 'lowpass', now);
      break;
    }
    case 'hit':
      tone(c, 180, 52, 0.14, 'square', 0.18, now);
      noise(c, 0.11, 1400, 260, 0.22, 'lowpass', now);
      break;
    case 'shove':
      noise(c, 0.16, 400, 1200, 0.16, 'bandpass', now);
      tone(c, 140, 75, 0.12, 'triangle', 0.18, now);
      break;
    case 'fall':
      tone(c, 540, 95, 0.34, 'triangle', 0.16, now);
      tone(c, 95, 48, 0.12, 'square', 0.14, now, 0.28);
      break;
    case 'splash':
      noise(c, 0.28, 2200, 420, 0.2, 'bandpass', now);
      tone(c, 320, 180, 0.14, 'sine', 0.08, now);
      break;
    case 'blast':
      tone(c, 130, 36, 0.28, 'sawtooth', 0.2, now);
      noise(c, 0.26, 1200, 180, 0.24, 'lowpass', now);
      break;
    case 'steam':
      noise(c, 0.32, 3400, 1400, 0.18, 'highpass', now);
      break;
    case 'shot':
      tone(c, 260, 580, 0.13, 'triangle', 0.12, now);
      break;
    case 'slip':
      tone(c, 340, 680, 0.09, 'sine', 0.13, now);
      tone(c, 680, 220, 0.15, 'sine', 0.13, now, 0.09);
      break;
    case 'reflect':
      tone(c, 920, 1380, 0.08, 'triangle', 0.16, now);
      tone(c, 1380, 1120, 0.14, 'sine', 0.12, now, 0.06);
      break;
    case 'coin':
      tone(c, 987.77, 987.77, 0.08, 'square', 0.1, now);
      tone(c, 1318.51, 1318.51, 0.22, 'square', 0.1, now, 0.07);
      break;
    case 'click':
      tone(c, 520, 390, 0.04, 'triangle', 0.09, now);
      break;
    case 'turn':
      tone(c, 330, 330, 0.08, 'triangle', 0.11, now);
      tone(c, 440, 440, 0.13, 'triangle', 0.11, now, 0.07);
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, f, 0.16, 'triangle', 0.14, now, i * 0.09));
      break;
    case 'lose':
      [392.0, 349.23, 293.66].forEach((f, i) => tone(c, f, f * 0.96, 0.24, 'sawtooth', 0.09, now, i * 0.16));
      break;
  }
}

// MIDI note -> frequency in Hz (0 = rest)
const hz = (midi: number) => (midi <= 0 ? 0 : 440 * Math.pow(2, (midi - 69) / 12));

type Pattern = { stepSec: number; lead: number[]; bass: number[] };

// Quirky cozy kitchen/tavern loop (C major / A minor, 108 BPM eighth notes)
const CALM_PATTERN: Pattern = {
  stepSec: 60 / 108 / 2,
  lead: [
    72, 0, 76, 79, 76, 0, 74, 72,
    69, 0, 72, 74, 76, 0, 0, 0,
    77, 0, 76, 74, 72, 0, 74, 76,
    74, 0, 71, 67, 72, 0, 0, 0,
  ],
  bass: [
    48, 0, 55, 0, 48, 0, 55, 0,
    45, 0, 52, 0, 45, 0, 52, 0,
    41, 0, 48, 0, 43, 0, 50, 0,
    43, 0, 47, 0, 48, 0, 0, 0,
  ],
};

// Brisk tactical combat loop (D Dorian, 132 BPM eighth notes)
const COMBAT_PATTERN: Pattern = {
  stepSec: 60 / 132 / 2,
  lead: [
    62, 0, 65, 69, 67, 65, 62, 0,
    60, 0, 64, 67, 65, 64, 60, 0,
    62, 65, 69, 0, 72, 71, 69, 67,
    65, 0, 64, 62, 62, 0, 0, 0,
  ],
  bass: [
    38, 38, 45, 0, 38, 38, 45, 0,
    36, 36, 43, 0, 36, 36, 43, 0,
    38, 38, 45, 0, 41, 41, 48, 0,
    43, 0, 40, 0, 38, 0, 45, 0,
  ],
};

function scheduleStep(c: AudioContext, pat: Pattern, idx: number, when: number) {
  const leadMidi = pat.lead[idx % pat.lead.length];
  const bassMidi = pat.bass[idx % pat.bass.length];
  if (leadMidi > 0) {
    const f = hz(leadMidi);
    tone(c, f, f, pat.stepSec * 0.85, 'triangle', 0.055, when);
  }
  if (bassMidi > 0) {
    const f = hz(bassMidi);
    tone(c, f, f, pat.stepSec * 0.9, 'sine', 0.065, when);
  }
}

function stopScheduler() {
  if (schedulerId !== null) {
    window.clearInterval(schedulerId);
    schedulerId = null;
  }
  activeTrack = null;
}

function startScheduler(track: MusicTrack) {
  const c = ready();
  if (!c) return;
  if (activeTrack === track && schedulerId !== null) return;
  stopScheduler();
  activeTrack = track;
  stepIndex = 0;
  nextNoteTime = c.currentTime + 0.05;
  const pat = track === 'calm' ? CALM_PATTERN : COMBAT_PATTERN;
  schedulerId = window.setInterval(() => {
    const nowCtx = ready();
    if (!nowCtx) {
      stopScheduler();
      return;
    }
    while (nextNoteTime < nowCtx.currentTime + SCHEDULE_AHEAD_S) {
      scheduleStep(nowCtx, pat, stepIndex, nextNoteTime);
      nextNoteTime += pat.stepSec;
      stepIndex++;
    }
  }, LOOKAHEAD_MS);
}

export function playMusic(track: MusicTrack) {
  desiredTrack = track;
  ensureContext();
  if (!muted && ctx?.state === 'running') {
    startScheduler(track);
  }
}

export function stopMusic() {
  desiredTrack = null;
  stopScheduler();
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  writeMuted(muted);
  ensureContext();
  if (masterGain && ctx) {
    masterGain.gain.setValueAtTime(muted ? 0 : 1, ctx.currentTime);
  }
  if (muted) {
    stopScheduler();
  } else if (desiredTrack) {
    if (ctx?.state === 'suspended') {
      void ctx.resume().then(() => {
        if (desiredTrack && !muted) startScheduler(desiredTrack);
      });
    } else {
      startScheduler(desiredTrack);
    }
  }
  return muted;
}
