import { USER_BACKGROUND_MUSIC_URL } from '../data/musicCatalog';

export interface BackgroundMusicConfig {
  playing: boolean;
  muted: boolean;
  volume: number;
}

class BackgroundMusicController {
  private audio: HTMLAudioElement | null = null;
  private playing = true;
  private muted = false;
  private volume = 0.55;
  private blockedByAutoplay = false;
  private startedOnce = false;
  private progressListeners = new Set<(currentSec: number, durationSec: number) => void>();

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio(USER_BACKGROUND_MUSIC_URL);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.getEffectiveVolume();
      el.ontimeupdate = () => {
        this.emitProgress();
      };
      el.onloadedmetadata = () => {
        this.emitProgress();
      };
      this.audio = el;
    }
    return this.audio;
  }

  private getEffectiveVolume(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.volume));
  }

  private emitProgress() {
    if (!this.audio) return;
    const cur = Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
    const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
    this.progressListeners.forEach((cb) => cb(cur, dur));
  }

  private attemptPlay() {
    const el = this.ensureAudio();
    if (!el || !this.playing || this.muted || this.volume <= 0.001) return;

    el.volume = this.getEffectiveVolume();
    if (!el.paused) {
      this.blockedByAutoplay = false;
      this.startedOnce = true;
      return;
    }

    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.blockedByAutoplay = false;
        this.startedOnce = true;
      }).catch(() => {
        this.blockedByAutoplay = true;
      });
    }
  }

  public initAndAutoStart() {
    this.ensureAudio();
    this.attemptPlay();
  }

  public unlock() {
    const el = this.ensureAudio();
    if (!el) return;
    if (this.playing && !this.muted && this.volume > 0.001 && (this.blockedByAutoplay || el.paused)) {
      this.attemptPlay();
    }
  }

  public updateConfig(next: BackgroundMusicConfig) {
    this.playing = next.playing;
    this.muted = next.muted;
    this.volume = Math.max(0, Math.min(1, next.volume));

    const el = this.ensureAudio();
    if (!el) return;

    const effective = this.getEffectiveVolume();
    el.volume = effective;

    if (!this.playing || effective <= 0.001) {
      if (!el.paused) {
        try {
          el.pause();
        } catch {
          // ignore
        }
      }
      return;
    }

    if (el.paused || !this.startedOnce) {
      this.attemptPlay();
    }
  }

  public stop() {
    this.playing = false;
    this.blockedByAutoplay = false;
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // ignore
      }
      this.emitProgress();
    }
  }

  public seek(seconds: number) {
    const el = this.ensureAudio();
    if (!el || !Number.isFinite(seconds)) return;
    const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : seconds;
    try {
      el.currentTime = Math.max(0, Math.min(seconds, max));
      this.emitProgress();
    } catch {
      // ignore before metadata loads
    }
  }

  public subscribeProgress(cb: (currentSec: number, durationSec: number) => void): () => void {
    this.progressListeners.add(cb);
    if (this.audio) {
      const cur = Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
      cb(cur, dur);
    }
    return () => {
      this.progressListeners.delete(cb);
    };
  }

  public dispose() {
    if (this.audio) {
      try {
        this.audio.pause();
      } catch {
        // ignore
      }
      this.audio.ontimeupdate = null;
      this.audio.onloadedmetadata = null;
      this.audio = null;
    }
    this.progressListeners.clear();
  }
}

export const backgroundMusic = new BackgroundMusicController();
