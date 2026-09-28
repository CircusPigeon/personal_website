// Synthesised sound effects (Web Audio, no files).
//
// Everything runs through a master gain and a soft feedback delay that gives
// the chimes a little air.  The context is created on the first user
// gesture, as browsers require.

let ctx = null, master = null, fx = null;
let muted = false;

try { muted = localStorage.getItem("ballpark.muted") === "1"; } catch (e) { /* private mode */ }

export const isMuted = () => muted;

export function setMuted(m) {
  muted = m;
  try { localStorage.setItem("ballpark.muted", m ? "1" : "0"); } catch (e) { /* ignore */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.02);
}

function init() {
  if (ctx) return ctx.state === "suspended" ? ctx.resume() : null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  // Echo send: short, filtered, a few repeats.
  fx = ctx.createGain();
  fx.gain.value = 0.22;
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.14;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3200;
  fx.connect(delay).connect(lp).connect(fb).connect(delay);
  lp.connect(master);
  return null;
}

// Call from any user gesture so later sounds are allowed to play.
export function unlock() { init(); }

function tone(freq, t, dur, { type = "sine", gain = 0.2, attack = 0.005, send = 0, glide = 0, detune = 0 } = {}) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + dur);
  if (detune) o.detune.value = detune;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  if (send) {
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(s).connect(fx);
  }
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(t, dur, { from = 600, to = 3000, gain = 0.12, q = 1.2 } = {}) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t);
  bp.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(t);
}

const now = () => (ctx ? ctx.currentTime + 0.005 : 0);

// C major pentatonic, two octaves: the "good" palette.
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

let lastTick = 0;
export const sfx = {
  // Slider notch; pitch follows the thumb along the track.
  tick(pos = 0.5) {
    if (!ctx || muted) return;
    const t = now();
    if (t - lastTick < 0.028) return;
    lastTick = t;
    tone(320 + 900 * Math.max(0, Math.min(1, pos)), t, 0.035, { type: "triangle", gain: 0.05 });
  },
  click() { init(); const t = now(); tone(880, t, 0.05, { type: "sine", gain: 0.08 }); tone(1320, t + 0.012, 0.04, { gain: 0.04 }); },
  hover() { const t = now(); tone(1600, t, 0.025, { gain: 0.02 }); },
  toggle(on) { init(); const t = now(); tone(on ? 660 : 520, t, 0.06, { type: "triangle", gain: 0.08 }); tone(on ? 990 : 390, t + 0.05, 0.07, { type: "triangle", gain: 0.07 }); },
  type() { const t = now(); tone(1900 + Math.random() * 300, t, 0.018, { type: "square", gain: 0.012 }); },
  submit() {
    init();
    const t = now();
    noise(t, 0.2, { from: 500, to: 2600, gain: 0.07 });
    tone(392, t, 0.09, { type: "triangle", gain: 0.09, glide: 1.5 });
  },
  count(i, n) {
    const t = now();
    tone(700 + 700 * (i / Math.max(1, n)), t, 0.03, { type: "square", gain: 0.018 });
  },
  // Score-dependent result: more notes, higher and brighter for better scores.
  result(score) {
    const t = now();
    if (score >= 100) return sfx.bullseye();
    if (score >= 40) {
      const n = score >= 85 ? 4 : score >= 65 ? 3 : 2;
      const base = score >= 85 ? 2 : 0;
      for (let i = 0; i < n; i++) {
        tone(PENTA[base + i * 2], t + i * 0.075, 0.32, { type: "triangle", gain: 0.13, send: 0.6 });
        tone(PENTA[base + i * 2] * 2, t + i * 0.075, 0.18, { type: "sine", gain: 0.03 });
      }
      return;
    }
    if (score >= 12) {
      tone(440, t, 0.18, { type: "triangle", gain: 0.11 });
      tone(415.3, t + 0.13, 0.26, { type: "triangle", gain: 0.1 });
      return;
    }
    sfx.wrong();
  },
  bullseye() {
    const t = now();
    [0, 2, 4, 5, 7, 9].forEach((k, i) => {
      tone(PENTA[k], t + i * 0.06, 0.45, { type: "triangle", gain: 0.12, send: 0.7 });
    });
    [2093, 2637, 3136].forEach((f, i) => tone(f, t + 0.36 + i * 0.04, 0.6, { type: "sine", gain: 0.035, send: 0.9 }));
  },
  right() {
    const t = now();
    tone(659.25, t, 0.16, { type: "triangle", gain: 0.13, send: 0.5 });
    tone(987.77, t + 0.08, 0.3, { type: "triangle", gain: 0.13, send: 0.6 });
  },
  wrong() {
    const t = now();
    tone(233, t, 0.22, { type: "sawtooth", gain: 0.07, glide: 0.8 });
    tone(175, t + 0.16, 0.34, { type: "sawtooth", gain: 0.07, glide: 0.7 });
    tone(117, t, 0.4, { type: "sine", gain: 0.12, glide: 0.7 });
  },
  streak(n) {
    const t = now();
    const f = PENTA[Math.min(PENTA.length - 1, 2 + (n % 8))];
    tone(f, t, 0.12, { type: "triangle", gain: 0.1, send: 0.5 });
    tone(f * 1.5, t + 0.07, 0.2, { type: "triangle", gain: 0.09, send: 0.6 });
  },
  lifeLost() {
    const t = now();
    tone(196, t, 0.3, { type: "square", gain: 0.05, glide: 0.5 });
    noise(t, 0.25, { from: 900, to: 200, gain: 0.08 });
  },
  gameOver() {
    const t = now();
    [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.16, 0.4, { type: "triangle", gain: 0.11, send: 0.4 }));
  },
  fanfare() {
    const t = now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.1, 0.5, { type: "triangle", gain: 0.12, send: 0.6 }));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, t + 0.5, 0.9, { type: "sine", gain: 0.06, send: 0.8 }));
  },
  whoosh() { const t = now(); noise(t, 0.28, { from: 2400, to: 400, gain: 0.05 }); },
};
