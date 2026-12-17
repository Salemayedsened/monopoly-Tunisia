import React from 'react';
import {
  BatteryCharging,
  CloudSun,
  Globe,
  Mic,
  Music2,
  Pause,
  Play,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GraphicsQuality,
  Language,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';

interface SettingsModalProps {
  open: boolean;
  language: Language;
  muted: boolean;
  musicPlaying?: boolean;
  musicVolume: number;
  voiceVolume: number;
  sfxVolume: number;
  sfxMuted?: boolean;
  pushToTalk: boolean;
  graphicsQuality: GraphicsQuality;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  comedicAnimationsEnabled?: boolean;
  onClose: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleMusic?: () => void;
  onChangeMusicVolume: (v: number) => void;
  onChangeVoiceVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  onToggleSfxMute?: () => void;
  onTogglePushToTalk: () => void;
  onOpenMicSetup: () => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onChangeWeatherMode: (w: WeatherMode) => void;
  onChangeTimeOfDayMode: (t: TimeOfDayMode) => void;
  onToggleComedicAnimations?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  language,
  muted,
  musicPlaying = true,
  musicVolume,
  voiceVolume,
  sfxVolume,
  sfxMuted = false,
  pushToTalk,
  graphicsQuality,
  weatherMode,
  timeOfDayMode,
  comedicAnimationsEnabled = true,
  onClose,
  onChangeLanguage,
  onToggleMute,
  onToggleMusic,
  onChangeMusicVolume,
  onChangeVoiceVolume,
  onChangeSfxVolume,
  onToggleSfxMute,
  onTogglePushToTalk,
  onOpenMicSetup,
  onChangeGraphicsQuality,
  onChangeWeatherMode,
  onChangeTimeOfDayMode,
  onToggleComedicAnimations,
}) => {
  if (!open) return null;

  const isAr = language === 'ar';
  const isFr = language === 'fr';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-base sm:text-lg font-extrabold">
              {isAr ? 'الإعدادات والصوتيات' : isFr ? 'Paramètres & Audio' : 'Settings & Audio Controls'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Language & Master Mute */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              <Globe className="w-4 h-4 text-[#164E9F] mx-1.5" />
              {(['en', 'fr', 'ar'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLanguage(lang)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold ${
                    language === lang ? 'bg-[#164E9F] text-white' : 'text-slate-600'
                  }`}
                >
                  {lang === 'en' ? 'EN' : lang === 'fr' ? 'FR' : 'عربي'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
                muted ? 'bg-[#C8102E] text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>
                {muted
                  ? isAr
                    ? 'كل الصوت مكتوم'
                    : isFr
                    ? 'Tout Muet'
                    : 'All Sound Muted'
                  : isAr
                  ? 'الصوت مفعّل'
                  : isFr
                  ? 'Audio Actif'
                  : 'Audio Active'}
              </span>
            </button>
          </div>

          {/* Music, Sound Effects & Voice Chat Controls */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
              {isAr
                ? 'التحكم في الموسيقى والمؤثرات الصوتية'
                : isFr
                ? 'Contrôle Musique & Effets Sonores'
                : 'Music & Sound Effects Volume'}
            </h4>

            {/* Main Background Music Control */}
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                  <Music2 className="w-4 h-4 text-[#164E9F]" />
                  <span>
                    {isAr ? 'موسيقى اللعبة' : isFr ? 'Musique du Jeu' : 'Game Music'}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-[#164E9F]">
                    {!musicPlaying || muted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                  </span>
                  {onToggleMusic && (
                    <button
                      type="button"
                      onClick={onToggleMusic}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
                        musicPlaying ? 'bg-[#164E9F] text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>
                        {musicPlaying
                          ? isAr
                            ? 'تعمل'
                            : isFr
                            ? 'Lecture'
                            : 'Playing'
                          : isAr
                          ? 'متوقفة'
                          : isFr
                          ? 'Pause'
                          : 'Paused'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                aria-label="Music Volume"
                className="w-full accent-[#164E9F] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Uploaded Sound Effects Control */}
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#C8102E]" />
                  <span>
                    {isAr
                      ? 'المؤثرات الصوتية للعب'
                      : isFr
                      ? 'Effets Sonores du Jeu'
                      : 'Sound Effects Volume'}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-[#164E9F]">
                    {sfxMuted || muted ? '0%' : `${Math.round(sfxVolume * 100)}%`}
                  </span>
                  {onToggleSfxMute && (
                    <button
                      type="button"
                      onClick={onToggleSfxMute}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
                        sfxMuted ? 'bg-[#C8102E] text-white' : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>
                        {sfxMuted
                          ? isAr
                            ? 'مكتوم'
                            : isFr
                            ? 'Muet'
                            : 'Muted'
                          : isAr
                          ? 'مفعّل'
                          : isFr
                          ? 'Actif'
                          : 'On'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sfxMuted ? 0 : Math.round(sfxVolume * 100)}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                aria-label="Sound Effects Volume"
                className="w-full accent-[#C58B2A] h-1.5 bg-amber-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Multiplayer Player Voice Chat Volume */}
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-800">
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-[#164E9F]" />
                  <span>
                    {isAr
                      ? 'صوت اللاعبين أونلاين (المايك)'
                      : isFr
                      ? 'Chat Vocal Multijoueur'
                      : 'Multiplayer Voice Chat'}
                  </span>
                </span>
                <span className="tabular-nums text-[#164E9F]">{Math.round(voiceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(voiceVolume * 100)}
                onChange={(e) => onChangeVoiceVolume(Number(e.target.value) / 100)}
                aria-label="Voice Chat Volume"
                className="w-full accent-[#164E9F] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Voice Chat & Push-to-Talk */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  {isAr ? 'وضع اضغط للتحدث (Push-to-Talk)' : isFr ? 'Mode Push-to-Talk' : 'Push-to-Talk Mode'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isAr
                    ? 'اضغط مطولاً على زر المسافة أو زر التحدث لإرسال الصوت'
                    : 'Hold Spacebar or Hold-to-Talk button to transmit voice'}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePushToTalk}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${
                  pushToTalk ? 'bg-[#164E9F] text-white' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                {pushToTalk ? (isAr ? 'مفعّل' : 'Enabled') : isAr ? 'مفتوح دائماً' : 'Always Open'}
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenMicSetup}
              className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-extrabold text-[#164E9F] inline-flex items-center justify-center gap-1.5"
            >
              <Mic className="w-4 h-4" />
              <span>{isAr ? 'فحص وإعداد الميكروفون' : isFr ? 'Tester le Microphone' : 'Test & Troubleshoot Microphone'}</span>
            </button>
          </div>

          {/* Graphics, Weather & Day/Night */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-white border border-slate-200 space-y-2">
              <p className="text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                <BatteryCharging className="w-4 h-4 text-emerald-700" />
                <span>{isAr ? 'جودة الرسوميات 3D' : isFr ? 'Qualité 3D' : '3D Graphics Quality'}</span>
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(['high', 'medium', 'battery'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeGraphicsQuality(q)}
                    className={`min-h-[34px] rounded-lg text-[11px] font-bold capitalize ${
                      graphicsQuality === q ? 'bg-[#164E9F] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white border border-slate-200 space-y-2">
              <p className="text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                <CloudSun className="w-4 h-4 text-amber-600" />
                <span>{isAr ? 'أجواء الطقس والوقت' : isFr ? 'Météo & Moment' : 'Weather & Day/Night'}</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={weatherMode}
                  onChange={(e) => onChangeWeatherMode(e.target.value as WeatherMode)}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-800"
                >
                  <option value="auto">Auto Weather</option>
                  <option value="clear">Clear Sun</option>
                  <option value="sandstorm">Sahara Wind</option>
                  <option value="rain">Rain</option>
                  <option value="fog">Coastal Fog</option>
                </select>
                <select
                  value={timeOfDayMode}
                  onChange={(e) => onChangeTimeOfDayMode(e.target.value as TimeOfDayMode)}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-800"
                >
                  <option value="auto">Auto Cycle</option>
                  <option value="day">Daylight</option>
                  <option value="sunset">Golden Sunset</option>
                  <option value="night">Tunisian Night</option>
                </select>
              </div>
            </div>
          </div>

          {onToggleComedicAnimations && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">
                  {isAr
                    ? 'الحركات الكوميدية وردود الفعل 3D'
                    : isFr
                    ? 'Animations Comiques 3D'
                    : 'Comedic 3D Animations & Reactions'}
                </p>
                <p className="text-[11px] text-slate-600">
                  {isAr
                    ? 'الضربة الخفيفة عند الخسارة، صدمة الإفلاس، ورقصات الفوز (لا تؤثر على سرعة اللعب)'
                    : isFr
                    ? 'Animations drôles de perte, faillite et danses tunisiennes'
                    : 'Playful head-tap on loss, bankruptcy shock, and Tunisian dances'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleComedicAnimations}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 ${
                  comedicAnimationsEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {comedicAnimationsEnabled
                  ? isAr
                    ? 'مفعّلة'
                    : isFr
                    ? 'Activé'
                    : 'Enabled'
                  : isAr
                  ? 'معطّلة'
                  : isFr
                  ? 'Désactivé'
                  : 'Off'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
