// Synthesised sound effects -- a port of the desktop game's sounds.py.
//
// Everything here is generated in the browser at unlock time; there are no
// asset files.  The palette deliberately avoids square-wave arcade blips:
// melodic hits are Karplus-Strong plucks, which land somewhere between a
// marimba and a music box, and the clicks are short filtered noise rather than
// tones.
//
// Three things do most of the work in making it feel good rather than merely
// audible:
//
// * **Space.** Every melodic hit is run through a short convolution reverb
//   built from decaying noise.  Dry synthesis sounds cheap; a 0.4 s tail does
//   not.  The desktop version FFT-convolves this by hand; here a ConvolverNode
//   in an OfflineAudioContext does the same job with the same impulse response.
// * **A pitched flip.** Cycling a mirror through its six angles walks up a
//   scale, so fiddling is pleasant in itself *and* your ear tells you which
//   angle you are on without reading the HUD.
// * **A rising bounce ladder.** Notes climb the scale as the beam works through
//   a level, so a long route builds instead of repeating.
//
// Notes come from a C major pentatonic scale, so no combination of bounces can
// land on a sour interval.
//
// The one place this is not sample-for-sample identical to the desktop is the
// noise source: numpy's generator and the one below produce different streams
// from the same seed.  Both are white noise, so the character is unchanged, and
// seeding at all is what keeps a given effect identical from run to run.

// C major pentatonic, C5 upwards -- the bounce ladder walks this.
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.00,
                    1046.50, 1174.66, 1318.51, 1567.98, 1760.00];

function mulberry32(seed) {
  let a = (seed >>> 0) + 0x9E3779B9;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(n, seed) {
  const rng = mulberry32(seed);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = rng() * 2 - 1;
  return out;
}

// numpy's convolve(v, ones(k)/k, mode="same"): the middle n samples of the full
// convolution, which starts at offset floor((k-1)/2).
function boxcarSame(v, k) {
  const n = v.length;
  const out = new Float64Array(n);
  const start = Math.floor((k - 1) / 2);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < k; j++) {
      const idx = i + start - j;
      if (idx >= 0 && idx < n) acc += v[idx];
    }
    out[i] = acc / k;
  }
  return out;
}

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.ready = false;
    this.building = null;
    this.muted = false;
  }

  get sr() { return this.ctx ? this.ctx.sampleRate : 44100; }

  // --- envelopes and voices -------------------------------------------------

  // Exponential fall with a short fade-in so nothing clicks on the attack.
  decay(n, tau, attack = 0.004) {
    const sr = this.sr;
    const env = new Float64Array(n);
    for (let i = 0; i < n; i++) env[i] = Math.exp(-(i / sr) / tau);
    const a = Math.max(1, Math.round(attack * sr));
    if (a < n) for (let i = 0; i < a; i++) env[i] *= a === 1 ? 1 : i / (a - 1);
    return env;
  }

  // Karplus-Strong: noise in a short delay line, low-passed as it recirculates.
  pluck(freq, dur, decayFactor = 0.994, seed = 0) {
    const sr = this.sr;
    const n = Math.round(dur * sr);
    const size = Math.max(2, Math.floor(sr / freq));
    const buf = boxcarSame(noise(size, seed), 3);   // soften the attack

    const out = new Float64Array(n);
    let idx = 0;
    for (let i = 0; i < n; i++) {
      out[i] = buf[idx];
      const nxt = (idx + 1) % size;
      buf[idx] = 0.5 * (buf[idx] + buf[nxt]) * decayFactor;
      idx = nxt;
    }
    const env = this.decay(n, dur * 0.45);
    for (let i = 0; i < n; i++) out[i] *= env[i];
    return out;
  }

  // A pluck with a quiet octave and twelfth on top -- brighter, more chime.
  bell(freq, dur, seed = 0) {
    const base = this.pluck(freq, dur, 0.9965, seed);
    const over = this.pluck(freq * 2, dur * 0.7, 0.992, seed + 101);
    const fifth = this.pluck(freq * 3, dur * 0.5, 0.989, seed + 202);
    const out = Float64Array.from(base);
    for (let i = 0; i < over.length && i < out.length; i++) out[i] += over[i] * 0.30;
    for (let i = 0; i < fifth.length && i < out.length; i++) out[i] += fifth[i] * 0.12;
    return out;
  }

  // Woodblock-ish: a noise burst with a little pitch in it.
  tick(freq = 880, dur = 0.05, noiseMix = 0.6, tau = 0.012) {
    const sr = this.sr;
    const n = Math.round(dur * sr);
    const hiss = boxcarSame(noise(n, 7), 4);
    const env = this.decay(n, tau, 0.001);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const body = Math.sin(2 * Math.PI * freq * (i / sr));
      out[i] = ((1 - noiseMix) * body + noiseMix * hiss[i]) * env[i];
    }
    return out;
  }

  // Soft triangle glide, used for the firing sound.
  swoop(f0, f1, dur = 0.20, wobble = 0) {
    const sr = this.sr;
    const n = Math.round(dur * sr);
    const out = new Float64Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let freq = f0 * Math.pow(f1 / f0, t / dur);
      if (wobble) freq *= 1 + wobble * Math.sin(2 * Math.PI * 11 * t);
      phase += (2 * Math.PI * freq) / sr;
      const frac = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
      out[i] = 2 * Math.abs(2 * frac - 1) - 1;
    }
    const env = this.decay(n, dur * 0.6, 0.012);
    for (let i = 0; i < n; i++) out[i] *= env[i];
    return out;
  }

  // A low sine thump, for physical weight under the firing sound.
  sub(freq = 64, dur = 0.30) {
    const sr = this.sr;
    const n = Math.round(dur * sr);
    const out = new Float64Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const drop = freq * Math.exp(-(i / sr) / 0.10) + freq * 0.5;
      phase += (2 * Math.PI * drop) / sr;
      out[i] = Math.sin(phase);
    }
    const env = this.decay(n, 0.09, 0.006);
    for (let i = 0; i < n; i++) out[i] *= env[i];
    return out;
  }

  thud(freq = 120, dur = 0.22) {
    const sr = this.sr;
    const n = Math.round(dur * sr);
    const grit = boxcarSame(noise(n, 3), 12);
    const env = this.decay(n, 0.06);
    const out = new Float64Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const drop = freq * Math.exp(-(i / sr) / 0.05);
      phase += (2 * Math.PI * drop) / sr;
      out[i] = (Math.sin(phase) * 0.85 + grit[i] * 0.15) * env[i];
    }
    return out;
  }

  // Lay clips onto one buffer at given offsets: [[offsetSeconds, samples], ...]
  sequence(parts) {
    const sr = this.sr;
    let length = 0;
    for (const [off, clip] of parts) {
      length = Math.max(length, Math.round(off * sr) + clip.length);
    }
    const buf = new Float64Array(length);
    for (const [off, clip] of parts) {
      const start = Math.round(off * sr);
      for (let i = 0; i < clip.length; i++) buf[start + i] += clip[i];
    }
    return buf;
  }

  // --- space ----------------------------------------------------------------

  // A plate-ish tail: decaying noise, gently low-passed.
  impulseResponse(seconds = 0.40, smooth = 6, seed = 99) {
    const sr = this.sr;
    const n = Math.round(seconds * sr);
    const smoothed = boxcarSame(noise(n, seed), smooth);
    const tail = new Float64Array(n);
    let peak = 0;
    for (let i = 0; i < n; i++) {
      tail[i] = smoothed[i] * Math.exp(-i / ((sr * seconds) / 4.5));
      peak = Math.max(peak, Math.abs(tail[i]));
    }
    if (peak) for (let i = 0; i < n; i++) tail[i] /= peak;
    return tail;
  }

  // Mix a reverb tail in behind a dry sound.  The wet path is rendered offline
  // through a ConvolverNode and peak-normalised before mixing, which is exactly
  // what the desktop version does with its hand-rolled FFT convolution.
  async space(signal, amount = 0.32) {
    const sr = this.sr;
    const ir = this._ir || (this._ir = this.impulseResponse());
    const total = signal.length + ir.length - 1;

    const off = new OfflineAudioContext(1, total, sr);
    const dry = off.createBuffer(1, signal.length, sr);
    dry.copyToChannel(Float32Array.from(signal), 0);
    const irBuf = off.createBuffer(1, ir.length, sr);
    irBuf.copyToChannel(Float32Array.from(ir), 0);

    const src = off.createBufferSource();
    src.buffer = dry;
    const conv = off.createConvolver();
    conv.normalize = false;          // the IR is already peak-normalised
    conv.buffer = irBuf;
    src.connect(conv);
    conv.connect(off.destination);
    src.start();

    const rendered = await off.startRendering();
    const wet = rendered.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < wet.length; i++) peak = Math.max(peak, Math.abs(wet[i]));
    if (!peak) peak = 1;

    const out = new Float64Array(total);
    for (let i = 0; i < total; i++) {
      const d = i < signal.length ? signal[i] : 0;
      out[i] = (1 - amount) * d + amount * (wet[i] / peak);
    }
    return out;
  }

  // --- construction ---------------------------------------------------------

  add(name, samples, gain = 0.5) {
    let peak = 0;
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    if (!peak) peak = 1;
    const buf = this.ctx.createBuffer(1, samples.length, this.sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < samples.length; i++) data[i] = (samples[i] / peak) * gain;
    this.buffers.set(name, buf);
  }

  // Called on the first user gesture; safe to call again (it is idempotent).
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { this.ctx = new Ctor(); } catch (e) { return null; }
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    if (!this.building) this.building = this.build().catch(() => { this.ready = false; });
    return this.building;
  }

  async build() {
    // Flipping a mirror: a tactile knock with a pitched body.  One per angle,
    // climbing, so cycling through the six sounds like a run up the scale.
    for (let i = 0; i < 6; i++) {
      const freq = PENTATONIC[i + 1];
      const samples = await this.space(this.sequence([
        [0.000, scale(this.tick(1150, 0.045, 0.55, 0.009), 0.9)],
        [0.004, scale(this.pluck(freq, 0.26, 0.988, 300 + i), 0.55)],
      ]), 0.20);
      this.add("flip" + i, samples, 0.36);
    }
    this.add("ui", this.tick(1500, 0.030, 0.75, 0.006), 0.22);

    this.add("fire", await this.space(this.sequence([
      [0.00, scale(this.sub(70, 0.32), 0.9)],
      [0.00, scale(this.swoop(240, 900, 0.18, 0.02), 0.55)],
      [0.05, scale(this.pluck(PENTATONIC[3], 0.30, 0.990, 11), 0.45)],
    ]), 0.22), 0.46);

    // One bell per scale degree; the beam climbs a rung with every bounce.
    for (let i = 0; i < PENTATONIC.length; i++) {
      this.add("bounce" + i,
               await this.space(this.bell(PENTATONIC[i], 0.30, 20 + i), 0.34), 0.22);
    }

    // One bell per orb, climbing, so collecting a run of them plays a phrase
    // of its own -- pitched above the bounce ladder to stay clear of it.
    for (let i = 0; i < 6; i++) {
      const freq = PENTATONIC[Math.min(i + 3, PENTATONIC.length - 1)];
      this.add("gem" + i,
               await this.space(this.bell(freq, 0.44, 40 + i), 0.34), 0.44);
    }

    // Solving: a stacked major-add9 rather than a plain run, with the top note
    // held long so the tail rings out under the "solved" banner.
    this.add("solve", await this.space(this.sequence([
      [0.00, this.bell(PENTATONIC[0], 0.85, 1)],
      [0.06, scale(this.bell(PENTATONIC[2], 0.85, 2), 0.85)],
      [0.12, scale(this.bell(PENTATONIC[3], 0.90, 3), 0.80)],
      [0.18, scale(this.bell(PENTATONIC[5], 1.20, 4), 0.95)],
      [0.20, scale(this.bell(PENTATONIC[8], 1.20, 5), 0.35)],
    ]), 0.42), 0.56);

    // Gentle "not that way" -- a falling major second, no buzzer.
    this.add("miss", await this.space(this.sequence([
      [0.00, this.pluck(PENTATONIC[2], 0.34, 0.988, 8)],
      [0.11, this.pluck(PENTATONIC[0], 0.46, 0.990, 9)],
    ]), 0.30), 0.34);

    this.add("absorb", await this.space(this.sequence([
      [0.00, this.thud(150, 0.24)],
      [0.02, scale(this.pluck(196, 0.30, 0.984, 12), 0.4)],
    ]), 0.24), 0.42);

    this.ready = true;
  }

  // --- playback -------------------------------------------------------------

  play(name) {
    if (this.muted || !this.ready || !this.ctx) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.ctx.destination);
    src.start();
  }

  // Walk up the scale as the beam turns, so a long run plays a phrase.
  bounce(step) { this.play("bounce" + (((step % 10) + 10) % 10)); }

  // Pitch tracks which of the six angles the mirror just landed on.
  flip(index) { this.play("flip" + (((index % 6) + 6) % 6)); }

  // Orbs climb their own ladder as the beam picks them up.
  gem(index) { this.play("gem" + Math.min(Math.max(index, 0), 5)); }
}

function scale(samples, factor) {
  const out = new Float64Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] * factor;
  return out;
}
