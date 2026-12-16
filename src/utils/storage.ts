import {
  ActivityProgressStats,
  GameState,
  GraphicsQuality,
  Language,
  NpcVoiceMode,
  PlayerProfile,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';

const SAVED_GAME_KEY = 'monopoly_tunisia_saved_game_v1';
const PROFILES_KEY = 'monopoly_tunisia_profiles_v1';
const SETTINGS_KEY = 'monopoly_tunisia_settings_v1';
const ACTIVITY_STATS_KEY = 'monopoly_tunisia_activity_stats_v1';

export interface AppSettings {
  language: Language;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  laughterVolume: number;
  laughterMuted: boolean;
  pushToTalk: boolean;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  npcVoiceMode: NpcVoiceMode;
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  muted: false,
  graphicsQuality: 'high',
  musicVolume: 0.55,
  ambientVolume: 0.65,
  sfxVolume: 0.85,
  voiceVolume: 0.9,
  laughterVolume: 0.85,
  laughterMuted: false,
  pushToTalk: false,
  weatherMode: 'auto',
  timeOfDayMode: 'night',
  npcVoiceMode: 'regional',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        language: parsed.language === 'fr' || parsed.language === 'ar' ? parsed.language : 'en',
        muted: Boolean(parsed.muted),
        graphicsQuality:
          parsed.graphicsQuality === 'medium' || parsed.graphicsQuality === 'battery'
            ? parsed.graphicsQuality
            : 'high',
        musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : DEFAULT_SETTINGS.musicVolume,
        ambientVolume: typeof parsed.ambientVolume === 'number' ? parsed.ambientVolume : DEFAULT_SETTINGS.ambientVolume,
        sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_SETTINGS.sfxVolume,
        voiceVolume: typeof parsed.voiceVolume === 'number' ? parsed.voiceVolume : DEFAULT_SETTINGS.voiceVolume,
        laughterVolume:
          typeof parsed.laughterVolume === 'number' ? parsed.laughterVolume : DEFAULT_SETTINGS.laughterVolume,
        laughterMuted: Boolean(parsed.laughterMuted),
        pushToTalk: Boolean(parsed.pushToTalk),
        weatherMode:
          parsed.weatherMode === 'clear' ||
          parsed.weatherMode === 'sandstorm' ||
          parsed.weatherMode === 'rain' ||
          parsed.weatherMode === 'fog'
            ? parsed.weatherMode
            : 'auto',
        timeOfDayMode:
          parsed.timeOfDayMode === 'day' ||
          parsed.timeOfDayMode === 'sunset' ||
          parsed.timeOfDayMode === 'night'
            ? parsed.timeOfDayMode
            : 'auto',
        npcVoiceMode: parsed.npcVoiceMode === 'match_ui' ? 'match_ui' : 'regional',
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length < 2) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(SAVED_GAME_KEY, JSON.stringify({ ...state, updatedAt: Date.now() }));
  } catch {
    // ignore
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVED_GAME_KEY);
  } catch {
    // ignore
  }
}

const DEFAULT_PROFILES: PlayerProfile[] = [
  {
    id: 'prof_amine',
    name: 'Amine',
    preferredToken: 'chechia',
    gamesPlayed: 3,
    wins: 2,
    highestNetWorth: 2850,
    propertiesBought: 18,
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: 'prof_yasmine',
    name: 'Yasmine',
    preferredToken: 'carthage',
    gamesPlayed: 2,
    wins: 1,
    highestNetWorth: 2420,
    propertiesBought: 14,
    createdAt: Date.now() - 86400000 * 2,
  },
];

export function loadProfiles(): PlayerProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
      return DEFAULT_PROFILES;
    }
    const parsed = JSON.parse(raw) as PlayerProfile[];
    return Array.isArray(parsed) ? parsed : DEFAULT_PROFILES;
  } catch {
    return DEFAULT_PROFILES;
  }
}

export function saveProfiles(profiles: PlayerProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // ignore
  }
}

const DEFAULT_ACTIVITY_STATS: ActivityProgressStats = {
  activitiesPlayed: 0,
  totalActivityDinars: 0,
  footballGoals: 0,
  fishCaught: 0,
  treasuresFound: 0,
  triviaCorrect: 0,
  bestCamelScore: 0,
  bestDriveScore: 0,
};

export function loadActivityStats(): ActivityProgressStats {
  try {
    const raw = localStorage.getItem(ACTIVITY_STATS_KEY);
    if (!raw) return DEFAULT_ACTIVITY_STATS;
    const parsed = JSON.parse(raw) as Partial<ActivityProgressStats>;
    return { ...DEFAULT_ACTIVITY_STATS, ...parsed };
  } catch {
    return DEFAULT_ACTIVITY_STATS;
  }
}

export function saveActivityStats(stats: ActivityProgressStats): void {
  try {
    localStorage.setItem(ACTIVITY_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}
