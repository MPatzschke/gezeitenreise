import { save } from '../services';

/** Selbst erzeugter Ton per WebAudio: ruhiger Unterwasser-Klangteppich und kurze Effekte. */
class Synth {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private started = false;

  /** Muss aus einer Nutzeraktion heraus aufgerufen werden (Browser-Regel). */
  unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    void this.ctx.resume();
    if (!this.started) {
      this.started = true;
      this.startMusic();
    }
    this.applyMusic();
  }

  applyMusic(): void {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        save.data.settings.music ? 0.06 : 0,
        this.ctx.currentTime,
        0.2,
      );
    }
  }

  private startMusic(): void {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 300;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    // Akkord a-Moll 9: A2, E3, C4, B4 - leicht verstimmt fuer Wärme
    [110, 164.8, 261.6, 493.9].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = f * (1 + (i - 1.5) * 0.002);
      const g = ctx.createGain();
      g.gain.value = i < 2 ? 0.5 : 0.18;
      o.connect(g).connect(filter);
      o.start();
    });
    filter.connect(out).connect(ctx.destination);
    this.musicGain = out;
  }

  sfx(
    kind:
      'pearl' | 'shell' | 'hurt' | 'stomp' | 'dash' | 'stroke' | 'win' | 'checkpoint' | 'powerup',
  ): void {
    if (!this.ctx || !save.data.settings.sfx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const tone = (
      freq: number,
      start: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      slideTo?: number,
    ) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0 + start);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + start + dur);
      g.gain.setValueAtTime(vol, t0 + start);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + start);
      o.stop(t0 + start + dur + 0.02);
    };
    switch (kind) {
      case 'pearl':
        tone(880, 0, 0.12, 'sine', 0.12);
        tone(1320, 0.06, 0.14, 'sine', 0.1);
        break;
      case 'shell':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.14));
        break;
      case 'hurt':
        tone(220, 0, 0.3, 'sawtooth', 0.12, 80);
        break;
      case 'stomp':
        tone(300, 0, 0.12, 'square', 0.1, 120);
        break;
      case 'dash':
        tone(200, 0, 0.18, 'sawtooth', 0.06, 600);
        break;
      case 'stroke':
        tone(380, 0, 0.1, 'sine', 0.05, 520);
        break;
      case 'checkpoint':
        tone(660, 0, 0.15, 'triangle', 0.12);
        tone(990, 0.12, 0.25, 'triangle', 0.12);
        break;
      case 'powerup':
        tone(440, 0, 0.1, 'triangle', 0.12, 880);
        tone(880, 0.1, 0.2, 'triangle', 0.1);
        break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.14));
        break;
    }
  }
}

export const synth = new Synth();
