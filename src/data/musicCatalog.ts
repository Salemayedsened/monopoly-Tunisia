import { MusicTrack, RegionId } from '../types/game';

export const USER_BACKGROUND_MUSIC_URL =
  '/assets/aistudio/vaitsez-trap-latino-trap-beat-635218_80040bb4.mp3';

export const USER_MAIN_TRACK: MusicTrack = {
  id: 'user_main_bgm',
  title: 'Trap Latino Beat (Main Theme)',
  artist: 'Vaitsez',
  album: 'Monopoly Tunisia OST',
  durationMs: 180000,
  coverColorA: '#164E9F',
  coverColorB: '#C58B2A',
  region: 'urban',
  previewUrl: USER_BACKGROUND_MUSIC_URL,
  isFullTrack: true,
};

export const BUILTIN_TUNISIA_TRACKS: MusicTrack[] = [USER_MAIN_TRACK];

export const BUILTIN_PLAYLISTS: Array<{
  id: string;
  name: string;
  subtitle: string;
  region: RegionId;
  colorA: string;
  colorB: string;
  trackIds: string[];
}> = [];
