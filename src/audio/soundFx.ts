import type { PieceType } from '../engine/chessEngine';

class SoundEffects {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.14,
    delay: number = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect() {
    this.playTone(460, 0.07, 'triangle', 0.08, 0, 540);
  }

  // 1. صهيل اليونيكورن السحري (Unicorn Whinny + Sparkle)
  public playUnicornWhinny() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Expressive vibrato pitch sweep mimicking a cheerful pony/unicorn whinny
    const carrier = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(380, now);
    carrier.frequency.exponentialRampToValueAtTime(840, now + 0.11);
    carrier.frequency.exponentialRampToValueAtTime(620, now + 0.24);
    carrier.frequency.exponentialRampToValueAtTime(430, now + 0.4);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(20, now);
    lfoGain.gain.setValueAtTime(48, now);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(2.6, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.15, now + 0.03);
    env.gain.setValueAtTime(0.13, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);
    carrier.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    lfo.start(now);
    carrier.start(now);
    lfo.stop(now + 0.44);
    carrier.stop(now + 0.44);

    // Magical sparkle chimes trailing the whinny
    this.playTone(1046.5, 0.14, 'sine', 0.08, 0.18, 1174.66);
    this.playTone(1318.5, 0.18, 'sine', 0.07, 0.25, 1567.98);
  }

  // 2. خفق أجنحة الملكة (Queen Wing Flutter + Royal Shimmer)
  public playQueenFlutter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const buffer = this.getNoiseBuffer(ctx);

    // Three rapid soft wing beats
    const beatOffsets = [0, 0.095, 0.19];
    beatOffsets.forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650 + idx * 140, now + offset);
      filter.frequency.exponentialRampToValueAtTime(1450 + idx * 180, now + offset + 0.08);
      filter.Q.setValueAtTime(1.8, now + offset);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.16 - idx * 0.02, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      src.start(now + offset);
      src.stop(now + offset + 0.12);
    });

    // Subtle royal harp shimmer
    this.playTone(587.33, 0.2, 'sine', 0.06, 0.05);
    this.playTone(880, 0.24, 'sine', 0.06, 0.14);
  }

  // 3. خطوة القلعة الحجرية الثقيلة (Heavy Stone Rook Slide & Thud)
  public playRookRumble() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Filtered stone slide
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.2);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.24);

    // Solid fortress thud
    this.playTone(145, 0.18, 'triangle', 0.18, 0.04, 58);
    this.playTone(95, 0.14, 'sine', 0.15, 0.08, 48);
  }

  // 4. انزلاق الفيل المائل (Bishop Swift Diagonal Swoosh + Chime)
  public playBishopSwoosh() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.16);
    bp.Q.setValueAtTime(2.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.2);

    this.playTone(659.25, 0.16, 'triangle', 0.09, 0.07, 783.99);
  }

  // 5. قفزة البيدق الخفيفة (Pawn Cute Wooden Hop)
  public playPawnHop() {
    this.playTone(340, 0.065, 'triangle', 0.12, 0, 490);
    this.playTone(260, 0.075, 'sine', 0.1, 0.045, 190);
  }

  // 6. خطوة الملك الوقورة (King Noble Step & Chime)
  public playKingStep() {
    this.playTone(196, 0.14, 'triangle', 0.16, 0, 130);
    this.playTone(392, 0.18, 'sine', 0.09, 0.05);
    this.playTone(587.33, 0.22, 'sine', 0.07, 0.1);
  }

  public playPieceMove(type: PieceType) {
    switch (type) {
      case 'n':
        this.playUnicornWhinny();
        break;
      case 'q':
        this.playQueenFlutter();
        break;
      case 'r':
        this.playRookRumble();
        break;
      case 'b':
        this.playBishopSwoosh();
        break;
      case 'k':
        this.playKingStep();
        break;
      case 'p':
      default:
        this.playPawnHop();
        break;
    }
  }

  public playMove() {
    this.playPawnHop();
  }

  public playUnicornJump() {
    this.playUnicornWhinny();
  }

  public playCapture() {
    this.playTone(320, 0.12, 'triangle', 0.14, 0, 140);
    this.playTone(587.33, 0.15, 'sine', 0.1, 0.03, 880);
  }

  public playCastle() {
    this.playKingStep();
    this.playTone(145, 0.14, 'triangle', 0.14, 0.14, 65);
  }

  public playCheck() {
    this.playTone(659.25, 0.16, 'triangle', 0.13, 0);
    this.playTone(880, 0.24, 'sine', 0.13, 0.09);
  }

  public playHint() {
    this.playTone(783.99, 0.14, 'sine', 0.09, 0);
    this.playTone(1046.5, 0.22, 'sine', 0.09, 0.07);
  }

  public playReward() {
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.2, 'sine', 0.09, i * 0.055);
    });
  }

  public playTimerTick(urgent: boolean = false) {
    this.playTone(urgent ? 987.77 : 783.99, 0.08, 'sine', urgent ? 0.1 : 0.065, 0, urgent ? 1174.66 : 880);
  }

  public playTimeUp() {
    const notes = [659.25, 587.33, 523.25, 392];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.22, 'triangle', 0.11, i * 0.09);
    });
  }

  public playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.45, 'triangle', 0.12, i * 0.08);
    });
  }
}

export const soundFx = new SoundEffects();
