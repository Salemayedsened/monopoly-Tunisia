import type { Language, VoiceEmotion, WorldSceneTheme } from '../types/game';

/**
 * AI voice synthesis and automated speech commentary are completely disabled.
 * All audio in the game comes strictly from the user-supplied music and SFX files.
 */
export function stopNpcSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function getActiveSpeechEnvelope(): number {
  return 0;
}

export function speakRobotText(params: {
  text: string;
  lang?: Language;
  emotion?: VoiceEmotion;
  muted: boolean;
  volume?: number;
  minGapMs?: number;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  params.onEnd?.();
}

export function speakTunisianDialog(params: {
  text: string;
  lang?: Language;
  theme?: WorldSceneTheme;
  emotion?: VoiceEmotion;
  muted: boolean;
  volume?: number;
  playThemeCue?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  params.onEnd?.();
}
