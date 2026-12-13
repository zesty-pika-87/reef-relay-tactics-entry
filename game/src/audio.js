// Tiny WebAudio blips for Reef Relay — no audio files, everything synthesized.

let ctx = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = value;
}

export function soundEnabled() {
  return enabled;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (err) {
    // Audio is decoration; never let it break the game.
  }
}

export function playSelect() { tone(660, 0.08, "sine", 0.05); }
export function playMove() { tone(330, 0.16, "sine", 0.05, 520); }
export function playHit() { tone(180, 0.18, "square", 0.06, 90); }
export function playMiss() { tone(520, 0.14, "sine", 0.04, 300); }
export function playHeal() { tone(523, 0.22, "sine", 0.05, 784); }
export function playWin() { tone(523, 0.3, "triangle", 0.07); setTimeout(() => tone(784, 0.4, "triangle", 0.07), 160); }
export function playLose() { tone(392, 0.35, "triangle", 0.07, 196); }
