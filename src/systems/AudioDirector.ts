import { services } from '../core/services';

/**
 * Ambiance sonore synthétisée (WebAudio), sans aucun fichier : vent, grondement lointain du front,
 * rumeur de la foule, crépitement des incendies et détonations.
 *
 * Provisoire : ces sons servent à faire sentir la guerre en attendant de vrais enregistrements.
 * Le volume « musique » règle l'ambiance de fond, le volume « effets » les détonations et le feu.
 * Le contexte audio n'est créé qu'après un premier geste du joueur (règle des navigateurs mobiles).
 */
export class AudioDirector {
  private static shared: AudioDirector | null = null;

  static get instance(): AudioDirector {
    if (!AudioDirector.shared) AudioDirector.shared = new AudioDirector();
    return AudioDirector.shared;
  }

  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private bedGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private muffle: BiquadFilterNode | null = null;
  private mode: 'war' | 'interior' | 'off' = 'off';
  private crackleTimer = 0;
  private unlockBound = false;

  /** À appeler au démarrage du monde : attend le premier geste pour créer le son. */
  arm(): void {
    if (this.ctx || this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this.unlockBound = false;
      this.create();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  private create(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    const length = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    // Bruit « brun » léger (plus doux que le bruit blanc).
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5 + white * 0.15;
    }

    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 18000;
    this.muffle.connect(ctx.destination);
    this.bedGain = ctx.createGain();
    this.bedGain.connect(this.muffle);
    this.sfxGain = ctx.createGain();
    this.sfxGain.connect(this.muffle);

    this.windGain = this.loop(1, 'bandpass', 420, 0.6, this.bedGain);
    this.rumbleGain = this.loop(0.9, 'lowpass', 110, 0.7, this.bedGain);
    this.crowdGain = this.loop(1.05, 'bandpass', 950, 1.4, this.bedGain);
    this.windGain.gain.value = 0.05;
    this.rumbleGain.gain.value = 0.16;
    this.crowdGain.gain.value = 0;
    this.applyVolumes();
    this.applyMode();
  }

  private loop(rate: number, type: BiquadFilterType, freq: number, q: number, out: AudioNode): GainNode {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.playbackRate.value = rate;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    source.connect(filter).connect(gain).connect(out);
    source.start(0, Math.random() * 1.5);
    return gain;
  }

  applyVolumes(): void {
    if (!this.ctx || !this.bedGain || !this.sfxGain) return;
    const settings = services.settings;
    const t = this.ctx.currentTime;
    this.bedGain.gain.setTargetAtTime((settings.musicVolume / 10) * 0.9, t, 0.2);
    this.sfxGain.gain.setTargetAtTime((settings.sfxVolume / 10) * 0.9, t, 0.2);
  }

  setMode(mode: 'war' | 'interior' | 'off'): void {
    this.mode = mode;
    this.applyMode();
  }

  private applyMode(): void {
    if (!this.ctx || !this.muffle || !this.windGain) return;
    const t = this.ctx.currentTime;
    this.muffle.frequency.setTargetAtTime(this.mode === 'interior' ? 700 : 18000, t, 0.3);
    this.windGain.gain.setTargetAtTime(this.mode === 'war' ? 0.05 : this.mode === 'interior' ? 0.02 : 0, t, 0.4);
    this.rumbleGain?.gain.setTargetAtTime(this.mode === 'off' ? 0 : 0.16, t, 0.4);
    if (this.mode === 'off') this.crowdGain?.gain.setTargetAtTime(0, t, 0.3);
  }

  /** Rumeur de la foule : 0 (personne) à 1 (marché animé). */
  setCrowd(level: number): void {
    if (!this.ctx || !this.crowdGain || this.mode === 'off') return;
    this.crowdGain.gain.setTargetAtTime(Math.min(1, level) * 0.11, this.ctx.currentTime, 0.8);
  }

  suspend(paused: boolean): void {
    if (!this.ctx) return;
    if (paused) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  /**
   * Crépitement du feu : `proximity` de 0 (loin) à 1 (tout près). Appelé à chaque image.
   */
  updateFire(deltaMs: number, proximity: number): void {
    if (!this.ctx || proximity <= 0.02 || this.mode === 'off') return;
    this.crackleTimer -= deltaMs;
    if (this.crackleTimer > 0) return;
    this.crackleTimer = 40 + Math.random() * 160;
    this.burst(0.012 + Math.random() * 0.03, 'highpass', 1800 + Math.random() * 2000, proximity * (0.05 + Math.random() * 0.1), 0);
  }

  /** Détonation : `intensity` 0–1, `delayMs` (le son arrive après la lueur). */
  boom(intensity: number, delayMs: number): void {
    if (!this.ctx || !this.noise || !this.sfxGain || this.mode === 'off') return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayMs / 1000;
    const duration = 1.4 + intensity * 2.2;
    this.burst(duration, 'lowpass', 220 + intensity * 900, 0.25 + intensity * 0.9, delayMs);
    // Coup sourd (basse fréquence).
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, start);
    osc.frequency.exponentialRampToValueAtTime(32, start + 0.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25 + intensity * 0.6, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9 + intensity);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + 1.2 + intensity);
    // Débris qui retombent, pour les impacts proches.
    if (intensity > 0.7) {
      for (let i = 0; i < 6; i++) {
        this.burst(0.05, 'highpass', 2500, 0.08 * intensity, delayMs + 500 + Math.random() * 900);
      }
    }
  }

  private burst(duration: number, type: BiquadFilterType, freq: number, volume: number, delayMs: number): void {
    const ctx = this.ctx!;
    const start = ctx.currentTime + delayMs / 1000;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(this.sfxGain!);
    source.start(start, Math.random() * 1.5);
    source.stop(start + duration + 0.05);
  }
}
