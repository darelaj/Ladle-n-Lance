/** Sound effects and music via Web Audio. Recordings come from assets/audio; effects without one are synthesised. */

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

export type MusicTrack = 'calm' | 'camp' | 'combat';

const MUTE_KEY = 'ladle-n-lance-muted';

const nameOf = (path: string) => path.split('/').pop()!.replace(/(_\d+)?\.\w+$/, '');

/** Recorded takes of each effect; one is picked at random every time. */
export const SAMPLES: Partial<Record<SfxName, string[]>> = {};
for (const [path, url] of Object.entries(import.meta.glob('../../assets/audio/sfx/*.ogg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)) {
  (SAMPLES[nameOf(path) as SfxName] ??= []).push(url);
}

export const MUSIC = Object.fromEntries(
  Object.entries(import.meta.glob('../../assets/audio/music/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([path, url]) => [nameOf(path), url]),
) as Record<MusicTrack, string>;

/** Loudness of the recordings, so they sit level with the synthesised effects. */
const SAMPLE_GAIN = 0.35;
const MUSIC_GAIN = 0.3;

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readMuted();
let desiredTrack: MusicTrack | null = null;
let player: HTMLAudioElement | null = null;
let playing: MusicTrack | null = null;
const buffers: Partial<Record<SfxName, AudioBuffer[]>> = {};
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
    loadSamples(ctx);
    bindUnlock();
  }
  return ctx;
}

/** Until a recording is decoded, or if it can't be, the effect stays synthesised. */
function loadSamples(c: AudioContext) {
  for (const [name, urls] of Object.entries(SAMPLES) as [SfxName, string[]][]) {
    for (const url of urls) {
      fetch(url).then((r) => r.arrayBuffer()).then((data) => c.decodeAudioData(data))
        .then((buffer) => (buffers[name] ??= []).push(buffer))
        .catch(() => undefined);
    }
  }
}

function playSample(c: AudioContext, name: SfxName): boolean {
  const takes = buffers[name];
  if (!takes || !masterGain) return false;
  const src = c.createBufferSource();
  src.buffer = takes[Math.floor(Math.random() * takes.length)];
  const gain = c.createGain();
  gain.gain.value = SAMPLE_GAIN;
  src.connect(gain).connect(masterGain);
  src.start();
  return true;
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
        if (desiredTrack && !muted && !document.hidden) startMusic(desiredTrack);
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
      pauseMusic();
    } else if (desiredTrack && !muted && ctx.state === 'running') {
      startMusic(desiredTrack);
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
  if (playSample(c, name)) return;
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

function pauseMusic() {
  player?.pause();
}

function startMusic(track: MusicTrack) {
  const c = ready();
  if (!c || !masterGain) return;
  if (!player) {
    player = new Audio();
    player.loop = true;
    const gain = c.createGain();
    gain.gain.value = MUSIC_GAIN;
    c.createMediaElementSource(player).connect(gain).connect(masterGain);
  }
  if (playing !== track) {
    playing = track;
    player.src = MUSIC[track];
  }
  void player.play().catch(() => undefined); // interrupted by a pause or another track
}

export function playMusic(track: MusicTrack) {
  desiredTrack = track;
  ensureContext();
  if (!muted && ctx?.state === 'running') {
    startMusic(track);
  }
}

export function stopMusic() {
  desiredTrack = null;
  pauseMusic();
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
    pauseMusic();
  } else if (desiredTrack) {
    if (ctx?.state === 'suspended') {
      void ctx.resume().then(() => {
        if (desiredTrack && !muted) startMusic(desiredTrack);
      });
    } else {
      startMusic(desiredTrack);
    }
  }
  return muted;
}
