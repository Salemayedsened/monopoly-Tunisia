export const LAUGHTER_AUDIO_FILES = [
  '/assets/aistudio/112085-wajh-rabbi_bb8d3726.mp3',
  '/assets/aistudio/190062-ai-meu-deus-hahaha_742665f4.mp3',
  '/assets/aistudio/331616-3aslema-jingle_aeab6f29.mp3',
  '/assets/aistudio/569085-kol-wa7ed-yched-blasta_c112f103.mp3',
  '/assets/aistudio/584599-7el-kteb-3la-rou7ek_1851b09c.mp3',
  '/assets/aistudio/685285-nesi-w-a7bebi-jemla_e3804674.mp3',
  '/assets/aistudio/867142-3andek-elazem_5ec382a0.mp3',
] as const;

export type SfxCategory = 'buy' | 'win' | 'loss' | 'jail' | 'surprise';

// Contextual mapping over ONLY the 7 user-provided Tunisian audio clips
const CATEGORY_INDICES: Record<SfxCategory, readonly number[]> = {
  buy: [5, 6, 2],      // 685285, 867142, 331616
  win: [5, 1, 2, 6],   // 685285, 190062, 331616, 867142
  loss: [4, 0],        // 584599, 112085
  jail: [3, 0],        // 569085, 112085
  surprise: [2, 1, 6], // 331616, 190062, 867142
};

export interface LaughterConfig {
  enabled: boolean;
  masterMuted: boolean;
  laughterMuted: boolean;
  volume: number;
}

class LaughterAudioController {
  private pool: HTMLAudioElement[] = [];
  private activeAudio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private lastIndex = -1;
  private lastCategoryPlayAt = 0;
  private shuffledBag: number[] = [];
  private timerId: number | null = null;
  private pendingUnlockPlay = false;

  private enabled = false;
  private masterMuted = false;
  private laughterMuted = false;
  private volume = 0.85;

  private ensurePoolLoaded() {
    if (typeof window === 'undefined' || this.pool.length > 0) return;
    this.pool = LAUGHTER_AUDIO_FILES.map((src) => {
      const audio = new Audio(src);
      audio.preload = 'auto';
      return audio;
    });
  }

  private getEffectiveVolume(): number {
    if (this.masterMuted || this.laughterMuted) return 0;
    return Math.max(0, Math.min(1, this.volume));
  }

  private clearTimer() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private stopCurrent() {
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    this.isPlaying = false;
  }

  private refillBag() {
    const indices = LAUGHTER_AUDIO_FILES.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (indices.length > 1 && indices[indices.length - 1] === this.lastIndex) {
      const swapIdx = Math.floor(Math.random() * (indices.length - 1));
      const lastPos = indices.length - 1;
      [indices[lastPos], indices[swapIdx]] = [indices[swapIdx], indices[lastPos]];
    }
    this.shuffledBag = indices;
  }

  private pickNextIndex(allowed?: readonly number[]): number {
    if (allowed && allowed.length > 0) {
      const filtered = allowed.filter((idx) => idx !== this.lastIndex);
      const pool = filtered.length > 0 ? filtered : allowed;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      this.lastIndex = chosen;
      return chosen;
    }

    if (this.shuffledBag.length === 0) {
      this.refillBag();
    }
    let candidate = this.shuffledBag.pop()!;
    if (candidate === this.lastIndex && LAUGHTER_AUDIO_FILES.length > 1) {
      const altPos = this.shuffledBag.findIndex((idx) => idx !== this.lastIndex);
      if (altPos >= 0) {
        const alt = this.shuffledBag[altPos];
        this.shuffledBag[altPos] = candidate;
        candidate = alt;
      } else {
        candidate = (candidate + 1) % LAUGHTER_AUDIO_FILES.length;
      }
    }
    this.lastIndex = candidate;
    return candidate;
  }

  private scheduleNext(initial = false) {
    this.clearTimer();
    if (!this.enabled || this.getEffectiveVolume() <= 0 || this.isPlaying) return;

    // Gentle, balanced non-annoying interval (18s - 38s; initial 7s - 13s)
    const minDelay = initial ? 7000 : 18000;
    const extraSpan = initial ? 6000 : 20000;
    const delayMs = Math.round(minDelay + Math.random() * extraSpan);

    this.timerId = window.setTimeout(() => {
      this.timerId = null;
      this.playNext();
    }, delayMs);
  }

  public unlock() {
    this.ensurePoolLoaded();
    if (this.pendingUnlockPlay && this.enabled && this.getEffectiveVolume() > 0 && !this.isPlaying) {
      this.pendingUnlockPlay = false;
      this.playNext();
    }
  }

  private playClip(idx: number, allowPendingRetry: boolean): boolean {
    if (typeof window === 'undefined') return false;
    if (this.isPlaying) return false;

    const effVol = this.getEffectiveVolume();
    if (effVol <= 0) return false;

    this.ensurePoolLoaded();
    if (this.pool.length === 0 || idx < 0 || idx >= this.pool.length) return false;

    this.clearTimer();
    const audio = this.pool[idx];

    this.isPlaying = true;
    this.activeAudio = audio;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not loaded yet
    }
    audio.volume = effVol;

    const handleFinished = () => {
      audio.onended = null;
      audio.onerror = null;
      if (this.activeAudio === audio) {
        this.activeAudio = null;
      }
      this.isPlaying = false;
      if (this.enabled) {
        this.scheduleNext(false);
      }
    };

    audio.onended = handleFinished;
    audio.onerror = handleFinished;

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        audio.onended = null;
        audio.onerror = null;
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
        this.isPlaying = false;
        if (allowPendingRetry) {
          this.pendingUnlockPlay = true;
        }
      });
    }
    return true;
  }

  public playNext(): boolean {
    if (!this.enabled || this.isPlaying) return false;
    const effVol = this.getEffectiveVolume();
    if (effVol <= 0) return false;
    const idx = this.pickNextIndex();
    return this.playClip(idx, true);
  }

  public playCategory(category: SfxCategory, minCooldownMs = 1100): boolean {
    if (typeof window === 'undefined') return false;
    if (this.isPlaying) return false;
    const now = Date.now();
    if (now - this.lastCategoryPlayAt < minCooldownMs) return false;

    const effVol = this.getEffectiveVolume();
    if (effVol <= 0) return false;

    const idx = this.pickNextIndex(CATEGORY_INDICES[category]);
    const started = this.playClip(idx, false);
    if (started) {
      this.lastCategoryPlayAt = now;
    }
    return started;
  }

  public updateConfig(next: LaughterConfig) {
    const prevEnabled = this.enabled;
    const prevEffective = this.getEffectiveVolume();

    this.enabled = next.enabled;
    this.masterMuted = next.masterMuted;
    this.laughterMuted = next.laughterMuted;
    this.volume = Math.max(0, Math.min(1, next.volume));

    const nextEffective = this.getEffectiveVolume();

    if (this.activeAudio) {
      this.activeAudio.volume = nextEffective;
    }

    if (nextEffective <= 0) {
      this.pendingUnlockPlay = false;
      this.clearTimer();
      this.stopCurrent();
      return;
    }

    if (!this.enabled) {
      this.pendingUnlockPlay = false;
      this.clearTimer();
      return;
    }

    this.ensurePoolLoaded();

    if ((!prevEnabled || prevEffective <= 0) && this.enabled && nextEffective > 0) {
      if (!this.isPlaying && this.timerId === null) {
        this.scheduleNext(true);
      }
    }
  }

  public dispose() {
    this.pendingUnlockPlay = false;
    this.clearTimer();
    this.stopCurrent();
  }
}

export const laughterPlayer = new LaughterAudioController();
