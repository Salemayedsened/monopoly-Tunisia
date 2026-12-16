export const LAUGHTER_AUDIO_FILES = [
  '/assets/aistudio/112085-wajh-rabbi_bb8d3726.mp3',
  '/assets/aistudio/190062-ai-meu-deus-hahaha_742665f4.mp3',
  '/assets/aistudio/331616-3aslema-jingle_aeab6f29.mp3',
  '/assets/aistudio/569085-kol-wa7ed-yched-blasta_c112f103.mp3',
  '/assets/aistudio/584599-7el-kteb-3la-rou7ek_1851b09c.mp3',
  '/assets/aistudio/685285-nesi-w-a7bebi-jemla_e3804674.mp3',
  '/assets/aistudio/867142-3andek-elazem_5ec382a0.mp3',
] as const;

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
    // Since we pop from the end, ensure the first popped element !== lastIndex
    if (indices.length > 1 && indices[indices.length - 1] === this.lastIndex) {
      const swapIdx = Math.floor(Math.random() * (indices.length - 1));
      const lastPos = indices.length - 1;
      [indices[lastPos], indices[swapIdx]] = [indices[swapIdx], indices[lastPos]];
    }
    this.shuffledBag = indices;
  }

  private pickNextIndex(): number {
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

    const minDelay = initial ? 4500 : 9000;
    const extraSpan = initial ? 5500 : 17000;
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

  public playNext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.enabled || this.isPlaying) return false;

    const effVol = this.getEffectiveVolume();
    if (effVol <= 0) return false;

    this.ensurePoolLoaded();
    if (this.pool.length === 0) return false;

    this.clearTimer();
    const idx = this.pickNextIndex();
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
      this.scheduleNext(false);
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
        this.pendingUnlockPlay = true;
      });
    }
    return true;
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

    if (!this.enabled || nextEffective <= 0) {
      this.pendingUnlockPlay = false;
      this.clearTimer();
      this.stopCurrent();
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
