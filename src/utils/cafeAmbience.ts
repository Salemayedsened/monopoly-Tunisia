// Gentle Tunisian Café-only ambient Oud soundscape & mint tea pour SFX.
// Strictly isolated to TunisianCafeLoungeModal and stopped immediately on close.

class TunisianCafeAmbienceController {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private running = false;
  private volume = 0.25;
  private step = 0;

  // Hijaz Maqam frequencies (D4, Eb4, F#4, G4, A4, Bb4, C#5, D5)
  private readonly maqamNotes = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33];
  private readonly melodyPattern = [0, 2, 4, 3, 2, 1, 0, 4, 5, 4, 2, 1, 0, 7, 5, 4];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public start(volume = 0.25) {
    this.volume = Math.max(0, Math.min(0.8, volume));
    if (this.running) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.running = true;
    this.step = 0;

    const pluckNext = () => {
      if (!this.running) return;
      const c = this.ensureContext();
      if (!c || this.volume <= 0.01) return;
      try {
        const idx = this.melodyPattern[this.step % this.melodyPattern.length];
        const freq = this.maqamNotes[idx];
        this.step += 1;

        const now = c.currentTime;
        const osc = c.createOscillator();
        const sub = c.createOscillator();
        const gain = c.createGain();
        const filter = c.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        sub.type = 'sine';
        sub.frequency.setValueAtTime(freq * 0.5, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(420, now + 0.85);

        const peak = 0.08 * this.volume;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        osc.start(now);
        sub.start(now);
        osc.stop(now + 1.0);
        sub.stop(now + 1.0);
      } catch {
        // ignore audio errors
      }
    };

    pluckNext();
    this.timer = window.setInterval(pluckNext, 920);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(0.8, vol));
  }

  public playTeaPour() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [660, 740, 880, 990].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.001, now + i * 0.07);
        gain.gain.linearRampToValueAtTime(0.04, now + i * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.25);
      });
    } catch {
      // ignore
    }
  }

  public stop() {
    this.running = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const cafeAmbience = new TunisianCafeAmbienceController();
