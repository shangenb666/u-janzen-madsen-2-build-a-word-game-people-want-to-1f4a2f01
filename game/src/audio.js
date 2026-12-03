// Wordfathom's sounds: small synthesised blips from the Web Audio API, no
// audio files. The context is created on the first user gesture, so the
// browser's autoplay rules are never in the way; M mutes everything.
let context = null;
let muted = false;

/** Create (or reuse) the audio context. Call from a user gesture. */
export function ensureAudio() {
  if (context === null) {
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
  }
  if (context && context.state === 'suspended') void context.resume();
  return context;
}

/** Mute or unmute. Returns the new muted state. */
export function setMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function isMuted() {
  return muted;
}

/** One short tone: a sine blip that slides from `fromHz` to `toHz`. */
function blip(fromHz, toHz, seconds, volume, when = 0) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(fromHz, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, toHz), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

/** A letter slides sideways. */
export function playMove() {
  blip(520, 620, 0.05, 0.05);
}

/** A letter lands in the well. */
export function playLock() {
  blip(240, 160, 0.08, 0.12);
}

/** A letter is banked or swapped out: a soft two-note swap. */
export function playBank() {
  blip(660, 520, 0.06, 0.08);
  blip(520, 660, 0.06, 0.08, 0.06);
}

/** A word clears: a little arpeggio, higher for longer words. */
export function playWord(length) {
  const base = 440;
  for (let i = 0; i < Math.min(length, 6); i += 1) {
    blip(base * Math.pow(1.25, i), base * Math.pow(1.25, i), 0.12, 0.12, i * 0.07);
  }
}

/** The level's target word is forged: a bright little fanfare. */
export function playTarget() {
  [523, 659, 784, 1047].forEach((hz, i) => blip(hz, hz, 0.16, 0.12, i * 0.09));
}

/** A new level begins. */
export function playLevel() {
  blip(392, 784, 0.25, 0.10);
}

/** The well fills up: a slow fall. */
export function playOver() {
  blip(330, 110, 0.7, 0.14);
}
