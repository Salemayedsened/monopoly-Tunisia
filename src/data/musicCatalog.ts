import { MusicTrack, RegionId } from '../types/game';

export const BUILTIN_TUNISIA_TRACKS: MusicTrack[] = [
  {
    id: 'tn_carthage',
    title: 'Carthage Dawn (Oud & Lyre)',
    artist: 'Hannibal Ensemble',
    album: 'Mediterranean Epics',
    durationMs: 185000,
    coverColorA: '#991B1B',
    coverColorB: '#D97706',
    region: 'historic',
  },
  {
    id: 'tn_sahara',
    title: 'Douz Golden Dunes',
    artist: 'Tozeur Desert Caravan',
    album: 'Sahara Winds',
    durationMs: 210000,
    coverColorA: '#B45309',
    coverColorB: '#F59E0B',
    region: 'desert',
  },
  {
    id: 'tn_sidi',
    title: 'Sidi Bou Said Jasmine Breeze',
    artist: 'Blue Door Acoustic',
    album: 'Tunis Coastline',
    durationMs: 196000,
    coverColorA: '#164E9F',
    coverColorB: '#0EA5E9',
    region: 'coast',
  },
  {
    id: 'tn_medina',
    title: 'Avenue Habib Bourguiba Nights',
    artist: 'Tunis Café Lo-Fi',
    album: 'Capital Midnight',
    durationMs: 174000,
    coverColorA: '#1E293B',
    coverColorB: '#0F766E',
    region: 'urban',
  },
  {
    id: 'tn_djerba',
    title: 'Djerba Houmt Souk Sunset',
    artist: 'Island Malouf Trio',
    album: 'Golden Shores',
    durationMs: 204000,
    coverColorA: '#0F766E',
    coverColorB: '#EAB308',
    region: 'coast',
  },
  {
    id: 'tn_kairouan',
    title: 'Kairouan Lantern Echoes',
    artist: 'Medina Oud Quartet',
    album: 'Heritage Sessions',
    durationMs: 188000,
    coverColorA: '#7C2D12',
    coverColorB: '#C58B2A',
    region: 'historic',
  },
];

export const BUILTIN_PLAYLISTS: Array<{
  id: string;
  name: string;
  subtitle: string;
  region: RegionId;
  colorA: string;
  colorB: string;
  trackIds: string[];
}> = [
  {
    id: 'pl_sahara',
    name: 'Sahara Winds · الصحراء',
    subtitle: 'Douz, Tataouine & Tozeur',
    region: 'desert',
    colorA: '#B45309',
    colorB: '#F59E0B',
    trackIds: ['tn_sahara', 'tn_kairouan'],
  },
  {
    id: 'pl_coast',
    name: 'Hammamet & Djerba · الساحل',
    subtitle: 'Mediterranean Sunset Vibes',
    region: 'coast',
    colorA: '#164E9F',
    colorB: '#0EA5E9',
    trackIds: ['tn_sidi', 'tn_djerba'],
  },
  {
    id: 'pl_carthage',
    name: 'Carthage Warriors · قرطاج',
    subtitle: 'Hannibal & Kairouan',
    region: 'historic',
    colorA: '#991B1B',
    colorB: '#D97706',
    trackIds: ['tn_carthage', 'tn_kairouan'],
  },
  {
    id: 'pl_tunis',
    name: 'Tunis Night Café · تونس ليلاً',
    subtitle: 'Urban Beats & Lo-Fi',
    region: 'urban',
    colorA: '#1E293B',
    colorB: '#10B981',
    trackIds: ['tn_medina', 'tn_sidi'],
  },
];
