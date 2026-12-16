import { RegionId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public sfxVolume = 0.85;

  private getCtx(): AudioContext | null {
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const scaled = Math.max(0.001, volume * this.sfxVolume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(scaled, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(540, 0.06, 'triangle', 0.08);
  }

  phoneClick() {
    this.playTone(760, 0.04, 'sine', 0.06, 0, 920);
  }

  dice() {
    for (let i = 0; i < 4; i++) {
      this.playTone(180 + Math.random() * 140, 0.055, 'square', 0.05, i * 0.07);
    }
  }

  step(region: RegionId = 'urban') {
    if (region === 'desert') {
      this.playTone(260, 0.075, 'triangle', 0.07, 0, 190);
    } else if (region === 'coast') {
      this.playTone(360, 0.06, 'sine', 0.08, 0, 460);
    } else {
      this.playTone(420, 0.06, 'sine', 0.09, 0, 520);
    }
  }

  coin() {
    this.playTone(880, 0.1, 'sine', 0.11, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.11, 0.08);
  }

  buy() {
    this.playTone(523.25, 0.1, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.12, 0.08);
    this.playTone(783.99, 0.2, 'triangle', 0.12, 0.16);
  }

  build() {
    this.playTone(392, 0.08, 'triangle', 0.11, 0);
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0.07);
  }

  card() {
    this.playTone(330, 0.08, 'sine', 0.09, 0, 620);
  }

  jail() {
    this.playTone(220, 0.16, 'sawtooth', 0.09, 0, 130);
    this.playTone(165, 0.25, 'sawtooth', 0.09, 0.14, 110);
  }

  lottery() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'triangle', 0.12, idx * 0.08);
    });
  }

  win() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    melody.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.14, idx * 0.11);
    });
  }

  victoryGoldenFanfare() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    fanfare.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.13, idx * 0.085);
      this.playTone(n * 0.5, 0.24, 'sine', 0.08, idx * 0.085);
    });
    // Golden celebration chimes
    [1567.98, 1975.53, 2093.0, 2637.02].forEach((n, idx) => {
      this.playTone(n, 0.36, 'sine', 0.085, 0.62 + idx * 0.11);
    });
  }

  celebrate() {
    this.playTone(587.33, 0.09, 'triangle', 0.11, 0);
    this.playTone(783.99, 0.09, 'triangle', 0.11, 0.08);
    this.playTone(987.77, 0.16, 'triangle', 0.12, 0.16);
  }

  grumble() {
    this.playTone(260, 0.12, 'sawtooth', 0.07, 0, 175);
    this.playTone(195, 0.18, 'sawtooth', 0.07, 0.11, 130);
  }

  diceBounce() {
    this.playTone(240 + Math.random() * 80, 0.045, 'triangle', 0.07, 0, 140);
  }

  carHorn() {
    this.playTone(440, 0.11, 'sawtooth', 0.065, 0);
    this.playTone(554.37, 0.16, 'sawtooth', 0.055, 0.13);
  }

  animalCall(region: RegionId) {
    if (region === 'coast') {
      // Seagull cry
      this.playTone(1450, 0.14, 'sine', 0.045, 0, 1850);
      this.playTone(1750, 0.18, 'sine', 0.04, 0.16, 1250);
    } else if (region === 'desert') {
      // Desert falcon / wind whistle
      this.playTone(1120, 0.22, 'triangle', 0.04, 0, 740);
    }
  }

  thunder() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 1.6;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 1.5);

    const gain = ctx.createGain();
    const vol = Math.max(0.001, 0.24 * this.sfxVolume);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.6);
  }

  oudFlourish() {
    // Traditional Tunisian Maqam harmonic pluck (C - Db - E - F - G - Ab)
    const notes = [261.63, 277.18, 329.63, 349.23, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.22, 'triangle', 0.1, i * 0.075);
    });
  }

  archPass() {
    this.playTone(587.33, 0.12, 'sine', 0.1, 0, 783.99);
    this.playTone(880, 0.2, 'triangle', 0.1, 0.08);
  }

  policeWhistle() {
    // Classic trilling traffic/police whistle
    this.playTone(2550, 0.14, 'sine', 0.085, 0, 2720);
    this.playTone(2680, 0.16, 'sine', 0.09, 0.11, 2480);
    this.playTone(2740, 0.18, 'sine', 0.08, 0.24, 2550);
  }

  jailDoorKeys() {
    // Brass keys clinking followed by heavy iron prison gate clang
    this.playTone(3200, 0.06, 'triangle', 0.065, 0, 4100);
    this.playTone(3650, 0.06, 'triangle', 0.06, 0.07, 2900);
    this.playTone(3950, 0.07, 'triangle', 0.055, 0.14, 4400);
    this.playTone(135, 0.22, 'sawtooth', 0.15, 0.22, 68);
    this.playTone(95, 0.34, 'square', 0.12, 0.24, 52);
  }

  desertWindGust() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 1.1);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(760, now + 0.55);
    filter.frequency.exponentialRampToValueAtTime(340, now + 1.05);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    const vol = Math.max(0.001, 0.14 * this.sfxVolume);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.1);
  }

  camelCall() {
    this.playTone(145, 0.22, 'sawtooth', 0.065, 0, 118);
    this.playTone(130, 0.26, 'triangle', 0.075, 0.22, 165);
  }

  tramBell() {
    this.playTone(1320, 0.11, 'triangle', 0.09, 0);
    this.playTone(1320, 0.18, 'triangle', 0.09, 0.14);
  }

  harborHorn() {
    this.playTone(146.83, 0.42, 'sawtooth', 0.09, 0, 142);
    this.playTone(185.0, 0.42, 'triangle', 0.06, 0, 180);
  }

  teaPour() {
    this.playTone(680, 0.12, 'sine', 0.055, 0, 980);
    this.playTone(840, 0.14, 'sine', 0.05, 0.1, 1140);
  }

  waterSplash() {
    this.playTone(460, 0.1, 'sine', 0.09, 0, 880);
    this.playTone(720, 0.14, 'triangle', 0.075, 0.06, 1120);
  }

  crateThud() {
    this.playTone(165, 0.1, 'triangle', 0.11, 0, 82);
  }

  welcomeTunisianFanfare() {
    // Warm Tunisian Oud Maqam Bayati + festive bendir pulse
    const maqam = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    maqam.forEach((f, idx) => {
      this.playTone(f, 0.28, 'triangle', 0.11, idx * 0.095);
    });
    this.playTone(110, 0.16, 'sine', 0.12, 0.02, 72);
    this.playTone(110, 0.16, 'sine', 0.1, 0.3, 72);
    this.playTone(130, 0.18, 'sine', 0.12, 0.56, 82);
  }

  mezouedWedding() {
    // Festive Tunisian wedding reed melody + darbuka celebratory rhythm
    const notes = [440, 493.88, 523.25, 587.33, 523.25, 659.25, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.14, 'sawtooth', 0.055, idx * 0.085);
      if (idx % 2 === 0) {
        this.playTone(118, 0.1, 'sine', 0.12, idx * 0.085, 76);
      }
    });
  }

  ramadanChime() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.34, 'sine', 0.1, idx * 0.11);
    });
  }

  kickGoal() {
    this.playTone(140, 0.09, 'sine', 0.15, 0, 70);
    this.playTone(587.33, 0.15, 'triangle', 0.12, 0.12);
    this.playTone(783.99, 0.16, 'triangle', 0.12, 0.22);
    this.playTone(1046.5, 0.26, 'triangle', 0.13, 0.32);
  }

  kickSave() {
    this.playTone(150, 0.1, 'sine', 0.14, 0, 75);
    this.playTone(220, 0.16, 'sawtooth', 0.07, 0.12, 155);
  }

  treasureDig() {
    this.playTone(190, 0.08, 'triangle', 0.1, 0, 120);
  }

  treasureFound() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.22, 'sine', 0.11, idx * 0.065);
    });
  }

  fishingCast() {
    this.playTone(520, 0.16, 'sine', 0.08, 0, 260);
    this.playTone(340, 0.12, 'triangle', 0.07, 0.14, 540);
  }

  fishingCatch() {
    this.playTone(587.33, 0.11, 'triangle', 0.11, 0);
    this.playTone(880, 0.18, 'sine', 0.11, 0.09);
  }

  engineRev() {
    this.playTone(95, 0.18, 'sawtooth', 0.06, 0, 155);
  }

  robotBeep() {
    this.playTone(740, 0.065, 'sine', 0.075, 0, 980);
    this.playTone(980, 0.08, 'triangle', 0.07, 0.07, 1180);
  }

  robotExpression(mood: 'warm' | 'laughing' | 'excitement' | 'surprise' | 'anger' | 'shouting' = 'warm') {
    if (mood === 'laughing' || mood === 'excitement') {
      this.playTone(620, 0.07, 'triangle', 0.075, 0, 880);
      this.playTone(840, 0.07, 'sine', 0.07, 0.06, 1160);
      this.playTone(1040, 0.11, 'triangle', 0.07, 0.13, 1380);
    } else if (mood === 'anger') {
      this.playTone(280, 0.13, 'sawtooth', 0.06, 0, 170);
      this.playTone(210, 0.18, 'sawtooth', 0.055, 0.11, 130);
    } else if (mood === 'surprise' || mood === 'shouting') {
      this.playTone(540, 0.08, 'triangle', 0.07, 0, 1120);
      this.playTone(920, 0.1, 'sine', 0.06, 0.08, 720);
    } else {
      this.playTone(580, 0.07, 'sine', 0.065, 0, 820);
      this.playTone(860, 0.09, 'triangle', 0.06, 0.07, 980);
    }
  }
}

export const sound = new SoundEngine();
