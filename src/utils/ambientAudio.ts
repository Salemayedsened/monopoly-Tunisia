import type { AmbienceChannelId, AudioManifest, RegionId, ResolvedWeather } from '../types/game';
import { getCachedAudioManifest, subscribeAudioManifest } from './npcVoice';

interface AmbientState {
  enabled: boolean;
  muted: boolean;
  region: RegionId;
  weather: ResolvedWeather;
  ambienceChannel?: AmbienceChannelId;
  ambientVolume: number;
  musicVolume: number;
  musicPlaying: boolean;
  externalSpotifyActive: boolean;
  musicRegion: RegionId;
}

const REGION_TO_DEFAULT_CHANNEL: Record<RegionId, AmbienceChannelId> = {
  desert: 'desert_wind',
  coast: 'sea_waves',
  historic: 'medina_markets',
  urban: 'tunis_streets',
};

const REGION_SCALES: Record<RegionId, number[]> = {
  desert: [220, 233.08, 277.18, 293.66, 329.63, 349.23, 415.3, 440],
  coast: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  historic: [196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  urban: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88],
};

class AmbientAudioController {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;

  private realAmbienceAudio: HTMLAudioElement | null = null;
  private activeAmbienceUrl: string | null = null;
  private manifest: AudioManifest = getCachedAudioManifest();

  private state: AmbientState = {
    enabled: false,
    muted: false,
    region: 'urban',
    weather: 'clear',
    ambienceChannel: 'tunis_streets',
    ambientVolume: 0.65,
    musicVolume: 0.55,
    musicPlaying: false,
    externalSpotifyActive: false,
    musicRegion: 'coast',
  };

  constructor() {
    if (typeof window !== 'undefined') {
      subscribeAudioManifest((next) => {
        this.manifest = next;
        this.syncRealAmbience();
      });
    }
  }

  private resolveTargetChannel(): AmbienceChannelId {
    if (this.state.weather === 'sandstorm') return 'desert_wind';
    if (this.state.ambienceChannel) return this.state.ambienceChannel;
    return REGION_TO_DEFAULT_CHANNEL[this.state.region] ?? 'tunis_streets';
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
    this.syncRealAmbience();
  }

  public updateState(patch: Partial<AmbientState>) {
    this.state = { ...this.state, ...patch };
    this.syncRealAmbience();
    this.syncMusicLoop();
  }

  /**
   * Plays ONLY real recorded environmental audio (Tunisian streets, markets,
   * cafés, traffic, sea waves, desert wind, harbor, or train station) when
   * an authentic recording exists. Never replaces missing recordings with
   * synthetic/robotic ambience.
   */
  private syncRealAmbience() {
    if (typeof window === 'undefined') return;
    const channel = this.resolveTargetChannel();
    const rec =
      this.manifest.ambience[channel] ||
      this.manifest.ambience[REGION_TO_DEFAULT_CHANNEL[this.state.region]];

    const shouldPlay =
      this.state.enabled &&
      !this.state.muted &&
      this.state.ambientVolume > 0.02 &&
      Boolean(rec?.url);

    if (!shouldPlay || !rec) {
      if (this.realAmbienceAudio) {
        try {
          this.realAmbienceAudio.pause();
        } catch {
          // ignore
        }
      }
      return;
    }

    if (!this.realAmbienceAudio) {
      this.realAmbienceAudio = new Audio();
      this.realAmbienceAudio.loop = true;
      this.realAmbienceAudio.crossOrigin = 'anonymous';
    }

    this.realAmbienceAudio.volume = Math.max(0.02, Math.min(1, this.state.ambientVolume * 0.72));

    if (this.activeAmbienceUrl !== rec.url) {
      this.activeAmbienceUrl = rec.url;
      this.realAmbienceAudio.src = rec.url;
      this.realAmbienceAudio.load();
    }

    if (this.realAmbienceAudio.paused) {
      this.realAmbienceAudio.play().catch(() => {
        // Browser autoplay policy until user interaction
      });
    }
  }

  private playSynthNote() {
    const ctx = this.ensureCtx();
    if (!ctx || this.state.muted || !this.state.musicPlaying || this.state.externalSpotifyActive) {
      return;
    }
    const scale = REGION_SCALES[this.state.musicRegion] ?? REGION_SCALES.coast;
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
    const note = scale[pattern[this.stepIdx % pattern.length] % scale.length];
    this.stepIdx++;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = this.state.musicRegion === 'urban' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(note, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.state.musicRegion === 'desert' ? 1400 : 1850, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.55);

    const vol = Math.max(0.001, 0.06 * this.state.musicVolume);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.65);

    if (this.stepIdx % 4 === 1) {
      const drum = ctx.createOscillator();
      const dGain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(128, now);
      drum.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      dGain.gain.setValueAtTime(0.001, now);
      dGain.gain.exponentialRampToValueAtTime(vol * 0.9, now + 0.01);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      drum.connect(dGain);
      dGain.connect(ctx.destination);
      drum.start(now);
      drum.stop(now + 0.18);
    }
  }

  private syncMusicLoop() {
    const shouldRun =
      this.state.enabled &&
      !this.state.muted &&
      this.state.musicPlaying &&
      !this.state.externalSpotifyActive;

    if (shouldRun && this.musicTimer === null) {
      this.ensureCtx();
      this.musicTimer = window.setInterval(() => this.playSynthNote(), 480);
    } else if (!shouldRun && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public dispose() {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    if (this.realAmbienceAudio) {
      try {
        this.realAmbienceAudio.pause();
        this.realAmbienceAudio.src = '';
      } catch {
        // ignore
      }
      this.realAmbienceAudio = null;
    }
    this.activeAmbienceUrl = null;
  }
}

export const ambientAudio = new AmbientAudioController();
