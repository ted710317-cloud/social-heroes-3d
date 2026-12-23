// Procedural 16-bit / synth WebAudio SFX + optional gentle adventure BGM + zh-TW TTS

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur, type = 'triangle', vol = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopBgm();
      this.stopSpeech();
    } else {
      this.ensureCtx();
      if (this.bgmEnabled) this.startBgm();
    }
    return this.muted;
  }

  startBgm() {
    if (this.muted || !this.bgmEnabled || this.bgmTimer) return;
    const melody = [392, 440, 493.88, 587.33, 523.25, 493.88, 440, 392, 329.63, 392, 440, 523.25, 493.88, 440, 392, 329.63];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const note = melody[this.bgmStep % melody.length];
      this.tone(note, 0.24, 'triangle', 0.022);
      if (this.bgmStep % 4 === 0) {
        this.tone(note * 0.5, 0.35, 'sine', 0.02);
      }
      this.bgmStep += 1;
    }, 340);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playCursor() {
    this.tone(660, 0.06, 'square', 0.045);
  }

  playSlash() {
    this.tone(460, 0.07, 'triangle', 0.08);
    this.tone(240, 0.09, 'sawtooth', 0.045, 0.025);
  }

  playPickup() {
    this.tone(880, 0.07, 'sine', 0.08);
    this.tone(1174, 0.12, 'sine', 0.08, 0.06);
  }

  playCodex() {
    this.tone(523.25, 0.09, 'triangle', 0.08);
    this.tone(659.25, 0.09, 'triangle', 0.08, 0.07);
    this.tone(783.99, 0.16, 'triangle', 0.09, 0.14);
  }

  playHit(isCrit = false) {
    if (isCrit) {
      this.tone(523.25, 0.08, 'triangle', 0.1);
      this.tone(783.99, 0.09, 'triangle', 0.1, 0.05);
      this.tone(1046.5, 0.18, 'square', 0.08, 0.1);
    } else {
      this.tone(360, 0.08, 'triangle', 0.09);
      this.tone(520, 0.12, 'sine', 0.08, 0.05);
    }
  }

  playHurt() {
    this.tone(195, 0.13, 'sawtooth', 0.09);
    this.tone(135, 0.18, 'sawtooth', 0.08, 0.09);
  }

  playWrong() {
    this.tone(220, 0.14, 'sawtooth', 0.08);
    this.tone(165, 0.22, 'sawtooth', 0.08, 0.12);
  }

  playShieldBreak() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.09, i * 0.07));
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.1, i * 0.1));
  }

  speak(text) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-TW';
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore speech synthesis errors on unsupported platforms
    }
  }

  stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const soundEngine = new SoundEngine();
