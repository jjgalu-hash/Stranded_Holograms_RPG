class RPGAudioFX {
  constructor() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(this.ctx.destination);
  }

  // Call once on first click/keypress to unlock browser audio
  unlock() {
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  // Helper: white noise buffer for percussive/organic textures
  _noiseBuffer(duration = 1.0) {
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // 1. UI Beeps & Boops
  beep(freq = 660, duration = 0.08) {
    this.unlock();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + duration);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration);
  }

  boop(freq = 280, duration = 0.11) {
    this.unlock();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + duration);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration);
  }

  // 2. Tree Chopping (woody thud + sharp bark crack with slight pitch variance)
  treeChop() {
    this.unlock();
    const now = this.ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;

    // Woody body thud
    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(175 * jitter, now);
    body.frequency.exponentialRampToValueAtTime(55 * jitter, now + 0.09);
    bodyGain.gain.setValueAtTime(0.6, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    body.connect(bodyGain).connect(this.master);
    body.start(now);
    body.stop(now + 0.11);

    // Axe-bite crack (bandpass noise burst)
    const crack = this.ctx.createBufferSource();
    crack.buffer = this._noiseBuffer(0.08);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400 * jitter;
    filter.Q.value = 2.5;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.55, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    crack.connect(filter).connect(crackGain).connect(this.master);
    crack.start(now);
  }

  // 3. Tree Falling (creaking snap -> heavy ground impact -> leaf rustle)
  treeFall() {
    this.unlock();
    const now = this.ctx.currentTime;

    // Creaking timber snap (0.0s - 0.55s)
    const creak = this.ctx.createOscillator();
    const creakGain = this.ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(220, now);
    creak.frequency.linearRampToValueAtTime(95, now + 0.45);
    const creakFilter = this.ctx.createBiquadFilter();
    creakFilter.type = 'bandpass';
    creakFilter.frequency.value = 500;
    creakFilter.Q.value = 6;
    creakGain.gain.setValueAtTime(0.01, now);
    creakGain.gain.linearRampToValueAtTime(0.25, now + 0.2);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    creak.connect(creakFilter).connect(creakGain).connect(this.master);
    creak.start(now);
    creak.stop(now + 0.52);

    // Heavy thud (0.65s)
    const impactTime = now + 0.65;
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(110, impactTime);
    thud.frequency.exponentialRampToValueAtTime(28, impactTime + 0.35);
    thudGain.gain.setValueAtTime(0.85, impactTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.4);
    thud.connect(thudGain).connect(this.master);
    thud.start(impactTime);
    thud.stop(impactTime + 0.42);

    // Foliage crash & settle (0.62s - 1.5s)
    const leaves = this.ctx.createBufferSource();
    leaves.buffer = this._noiseBuffer(0.95);
    const leafFilter = this.ctx.createBiquadFilter();
    leafFilter.type = 'lowpass';
    leafFilter.frequency.setValueAtTime(2200, impactTime);
    leafFilter.frequency.exponentialRampToValueAtTime(350, impactTime + 0.85);
    const leafGain = this.ctx.createGain();
    leafGain.gain.setValueAtTime(0.45, impactTime);
    leafGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.9);
    leaves.connect(leafFilter).connect(leafGain).connect(this.master);
    leaves.start(impactTime - 0.03);
  }

  // 4. Birds Calling (dual-chirp woodland songbird)
  birdCall() {
    this.unlock();
    const now = this.ctx.currentTime;
    const base = 2400 + Math.random() * 900;

    [0, 0.16].forEach((offset, i) => {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.45 : 1.25), t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.12);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  // 5. Glitch Monsters Glitching (stepped frequency-hopping digital corruption)
  glitchMonster(duration = 0.42) {
    this.unlock();
    const now = this.ctx.currentTime;
    const steps = 9;
    const stepLen = duration / steps;

    for (let i = 0; i < steps; i++) {
      const t = now + i * stepLen;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'square' : 'sawtooth';
      const freq = 110 + Math.random() * 1900;
      osc.frequency.setValueAtTime(freq, t);

      // Stutter/drop some slices for broken-buffer texture
      const level = Math.random() > 0.25 ? 0.22 : 0.02;
      gain.gain.setValueAtTime(level, t);
      gain.gain.setValueAtTime(0.001, t + stepLen * 0.85);

      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + stepLen);
    }
  }

  // 6a. Quick Dopamine Hit (item pickup / mini-win)
  victoryChime() {
    this.unlock();
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  // 6b. Full Victory Fanfare (level-up / boss clear / quest complete)
  victoryFanfare() {
    this.unlock();
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.00, d: 0.12 }, // C5
      { f: 659.25, t: 0.11, d: 0.12 }, // E5
      { f: 783.99, t: 0.22, d: 0.12 }, // G5
      { f: 1046.5, t: 0.34, d: 0.55 }, // C6
      { f: 987.77, t: 0.46, d: 0.14 }, // B5 grace shimmer
      { f: 1174.66, t: 0.58, d: 0.80 } // D6/add9 sparkle
    ];

    melody.forEach(n => {
      const start = now + n.t;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(n.f, start);
      harm.frequency.setValueAtTime(n.f * 2, start); // octave shimmer

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.d);

      osc.connect(gain);
      harm.connect(gain);
      gain.connect(this.master);

      osc.start(start);
      harm.start(start);
      osc.stop(start + n.d + 0.02);
      harm.stop(start + n.d + 0.02);
    });
  }
}

// Usage:
// const sfx = new RPGAudioFX();
// sfx.treeChop(); sfx.treeFall(); sfx.glitchMonster(); sfx.victoryFanfare();