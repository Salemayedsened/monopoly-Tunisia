import type {
  AmbienceChannelId,
  AudioManifest,
  AudioRecordingMeta,
  VoiceEmotion,
  WorldSceneTheme,
} from '../types/game';
import { sound } from './sound';

let cachedManifest: AudioManifest = { voices: {}, ambience: {} };
const manifestListeners = new Set<(manifest: AudioManifest) => void>();

let activeAudioEl: HTMLAudioElement | null = null;
let audioCtx: AudioContext | null = null;
let analyserNode: AnalyserNode | null = null;
let freqData: Uint8Array<ArrayBuffer> | null = null;
let smoothedLevel = 0;
let activeSpeaking = false;
let speechSeq = 0;

export function getVoiceSlotId(squareOrSlot: number | string): string {
  if (typeof squareOrSlot === 'string') return squareOrSlot;
  const clamped = Math.max(0, Math.min(39, Math.floor(squareOrSlot)));
  return `square_${String(clamped).padStart(2, '0')}`;
}

export function getCachedAudioManifest(): AudioManifest {
  return cachedManifest;
}

export function setCachedAudioManifest(next: AudioManifest): void {
  cachedManifest = next;
  manifestListeners.forEach((cb) => cb(cachedManifest));
}

export function subscribeAudioManifest(cb: (manifest: AudioManifest) => void): () => void {
  manifestListeners.add(cb);
  cb(cachedManifest);
  return () => {
    manifestListeners.delete(cb);
  };
}

export async function fetchAudioManifest(): Promise<AudioManifest> {
  try {
    const res = await fetch('/api/audio/manifest', { cache: 'no-store' });
    if (!res.ok) return cachedManifest;
    const data = (await res.json()) as Partial<AudioManifest>;
    const normalized: AudioManifest = {
      voices: data.voices && typeof data.voices === 'object' ? data.voices : {},
      ambience: data.ambience && typeof data.ambience === 'object' ? data.ambience : {},
    };
    setCachedAudioManifest(normalized);
    return normalized;
  } catch {
    return cachedManifest;
  }
}

export function getAuthenticVoiceMeta(squareOrSlot: number | string): AudioRecordingMeta | null {
  return cachedManifest.voices[getVoiceSlotId(squareOrSlot)] ?? null;
}

export function hasAuthenticVoiceRecording(squareOrSlot: number | string): boolean {
  return Boolean(getAuthenticVoiceMeta(squareOrSlot));
}

export function getAuthenticAmbienceMeta(channel: AmbienceChannelId): AudioRecordingMeta | null {
  return cachedManifest.ambience[channel] ?? null;
}

function playThemeMechanicalCue(theme: WorldSceneTheme): void {
  if (theme === 'prison_arrest') {
    sound.policeWhistle();
  } else if (theme === 'station_hub') {
    sound.tramBell();
  } else if (theme === 'sfax_port') {
    sound.harborHorn();
  } else if (theme === 'medina_loto') {
    sound.card();
  }
}

export function stopNpcSpeech(): void {
  speechSeq += 1;
  activeSpeaking = false;
  smoothedLevel = 0;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl.src = '';
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  analyserNode = null;
}

/**
 * Real-time audio amplitude envelope (0..1) extracted directly from the recorded
 * Tunisian voice actor's audio waveform via Web Audio API AnalyserNode.
 * Drives synchronized 3D character jaw/mouth animation with zero AI/TTS audio.
 */
export function getActiveSpeechEnvelope(): number {
  if (!activeSpeaking || !analyserNode || !freqData) {
    smoothedLevel = smoothedLevel * 0.72;
    return smoothedLevel < 0.01 ? 0 : smoothedLevel;
  }
  analyserNode.getByteTimeDomainData(freqData);
  let sumSq = 0;
  for (let i = 0; i < freqData.length; i++) {
    const centered = (freqData[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / freqData.length);
  const boosted = Math.min(1, Math.max(0, (rms - 0.012) * 5.8));
  smoothedLevel = smoothedLevel * 0.45 + boosted * 0.55;
  return smoothedLevel;
}

/**
 * Plays ONLY authentic human Tunisian voice recordings for a square or named slot.
 * NEVER uses Text-to-Speech (speechSynthesis) or AI-generated speech.
 * If no human recording is present yet, silently shows subtitles only.
 */
export function playAuthenticNpcVoice(params: {
  squareId: number;
  fallbackSlotId?: string;
  theme: WorldSceneTheme;
  emotion?: VoiceEmotion;
  muted: boolean;
  volume?: number;
  playThemeCue?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onSubtitlesOnly?: () => void;
}): { hasRecording: boolean } {
  const {
    squareId,
    fallbackSlotId,
    theme,
    muted,
    volume = 0.92,
    playThemeCue = true,
    onStart,
    onEnd,
    onSubtitlesOnly,
  } = params;

  stopNpcSpeech();
  const seq = speechSeq;

  if (playThemeCue && !muted) {
    playThemeMechanicalCue(theme);
  }

  const recording =
    getAuthenticVoiceMeta(squareId) ||
    (fallbackSlotId ? getAuthenticVoiceMeta(fallbackSlotId) : null);
  if (!recording) {
    onSubtitlesOnly?.();
    onEnd?.();
    return { hasRecording: false };
  }

  if (muted || typeof window === 'undefined') {
    onEnd?.();
    return { hasRecording: true };
  }

  return playRecordingMeta(recording, seq, volume, onStart, onEnd);
}

export function playNamedVoiceSlot(params: {
  slotId: string;
  muted: boolean;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onSubtitlesOnly?: () => void;
}): { hasRecording: boolean } {
  const { slotId, muted, volume = 0.95, onStart, onEnd, onSubtitlesOnly } = params;
  stopNpcSpeech();
  const seq = speechSeq;
  const recording = getAuthenticVoiceMeta(slotId);
  if (!recording) {
    onSubtitlesOnly?.();
    onEnd?.();
    return { hasRecording: false };
  }
  if (muted || typeof window === 'undefined') {
    onEnd?.();
    return { hasRecording: true };
  }
  return playRecordingMeta(recording, seq, volume, onStart, onEnd);
}

function playRecordingMeta(
  recording: AudioRecordingMeta,
  seq: number,
  volume: number,
  onStart?: () => void,
  onEnd?: () => void
): { hasRecording: boolean } {
  try {
    const audio = new Audio(recording.url);
    audio.crossOrigin = 'anonymous';
    audio.volume = Math.max(0.05, Math.min(1, volume));
    activeAudioEl = audio;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (AudioCtx) {
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      try {
        const src = audioCtx.createMediaElementSource(audio);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.6;
        src.connect(analyser);
        analyser.connect(audioCtx.destination);
        analyserNode = analyser;
        freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        analyserNode = null;
      }
    }

    const finish = () => {
      if (seq !== speechSeq) return;
      activeSpeaking = false;
      smoothedLevel = 0;
      analyserNode = null;
      onEnd?.();
    };

    audio.onplay = () => {
      if (seq !== speechSeq) return;
      activeSpeaking = true;
      onStart?.();
    };
    audio.onended = finish;
    audio.onerror = finish;

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => finish());
    }
    return { hasRecording: true };
  } catch {
    onEnd?.();
    return { hasRecording: true };
  }
}
