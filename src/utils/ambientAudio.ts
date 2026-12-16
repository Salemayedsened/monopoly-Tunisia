import type { AmbienceChannelId, RegionId, ResolvedWeather } from '../types/game';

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

/**
 * Procedural Web Audio background music and ambient oscillators are removed
 * so the game uses exclusively the user-provided music track and SFX files.
 */
class AmbientAudioController {
  public unlock(): void {
    // No-op: procedural audio removed
  }

  public updateState(_patch: Partial<AmbientState>): void {
    // No-op: procedural audio removed
  }

  public dispose(): void {
    // No-op: procedural audio removed
  }
}

export const ambientAudio = new AmbientAudioController();
