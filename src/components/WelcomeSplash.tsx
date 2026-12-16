import React, { useEffect, useState } from 'react';
import { Music2, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { WELCOME_GREETING } from '../data/tunisianSystems';
import type { Language } from '../types/game';
import { speakRobotText, stopNpcSpeech } from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface WelcomeSplashProps {
  open: boolean;
  language: Language;
  muted: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onEnterGame: () => void;
}

const SPLASH_UI: Record<
  Language,
  {
    subtitle: string;
    enterBtn: string;
    playGreeting: string;
    voiceActive: string;
    highlights: string[];
  }
> = {
  ar: {
    subtitle: 'المدن التونسية · قرطاج بوت التونسي · النافورة والعلم · اللعب الجماعي',
    enterBtn: 'ابدأ المغامرة التونسية',
    playGreeting: 'اسمع ترحيب قرطاج بوت',
    voiceActive: 'قرطاج بوت التونسي جاهز للترحيب والفدلكة',
    highlights: [
      'ساحة النافورة والبط والعلم التونسي',
      'حنبعل فوق الفيل الإفريقي المهيب',
      'روبوت تونسي مرح يتفاعل بالصوت',
      'دردشة صوتية جماعية أونلاين',
    ],
  },
  fr: {
    subtitle: 'Villes de Tunisie · Carthage-Bot Tunisien · Place Royale · Multijoueur',
    enterBtn: 'Entrer dans Monopoly Tunisia',
    playGreeting: 'Écouter Carthage-Bot',
    voiceActive: 'Carthage-Bot Tunisien prêt à animer la partie',
    highlights: [
      'Grande fontaine, canards & drapeau 🇹🇳',
      'Hannibal sur son éléphant africain',
      'Robot tunisien drôle & expressif',
      'Chat vocal en ligne entre amis',
    ],
  },
  en: {
    subtitle: 'Tunisian Cities · Playful Carthage-Bot · Plaza & Flag · Live Multiplayer',
    enterBtn: 'Enter Monopoly Tunisia',
    playGreeting: 'Hear Carthage-Bot Welcome',
    voiceActive: 'Playful Tunisian Carthage-Bot ready to host',
    highlights: [
      'Grand fountain, swimming ducks & 🇹🇳 flag',
      'Hannibal riding a giant African elephant',
      'Funny Tunisian companion robot',
      'Real-time multiplayer voice chat',
    ],
  },
};

export const WelcomeSplash: React.FC<WelcomeSplashProps> = ({
  open,
  language,
  muted,
  onChangeLanguage,
  onToggleMute,
  onEnterGame,
}) => {
  const ui = SPLASH_UI[language];
  const [speakingGreeting, setSpeakingGreeting] = useState(false);
  const [enteredOnce, setEnteredOnce] = useState(false);

  useEffect(() => {
    return () => {
      stopNpcSpeech();
    };
  }, []);

  if (!open) return null;

  const handlePlayWelcomeAudio = () => {
    if (!muted) {
      sound.welcomeTunisianFanfare();
    }
    speakRobotText({
      text: WELCOME_GREETING.text[language],
      lang: language,
      emotion: 'excitement',
      muted,
      volume: 0.95,
      onStart: () => setSpeakingGreeting(true),
      onEnd: () => setSpeakingGreeting(false),
    });
  };

  const handleEnter = () => {
    setEnteredOnce(true);
    if (!muted) {
      sound.welcomeTunisianFanfare();
    }
    speakRobotText({
      text: WELCOME_GREETING.text[language],
      lang: language,
      emotion: 'excitement',
      muted,
      volume: 0.95,
      onStart: () => setSpeakingGreeting(true),
      onEnd: () => setSpeakingGreeting(false),
    });
    window.setTimeout(() => {
      onEnterGame();
    }, 450);
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-[#0B1730] text-white flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, #C58B2A 0%, transparent 45%), radial-gradient(circle at 80% 80%, #164E9F 0%, transparent 50%)',
        }}
      />

      <div className="relative w-full max-w-2xl rounded-3xl bg-[#0F1F3D] border border-amber-400/35 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
            {(['ar', 'fr', 'en'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  language === lang
                    ? 'bg-[#C58B2A] text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'عربي' : lang === 'fr' ? 'FR' : 'EN'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle Sound"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900/90 border border-white/10 flex items-center justify-center text-amber-300 hover:bg-slate-800"
          >
            {muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#C8102E] via-[#991B1B] to-[#C58B2A] p-0.5 shadow-lg">
            <div className="w-full h-full rounded-[14px] bg-[#0B1730] flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="#C8102E" />
                <circle cx="32" cy="32" r="15" fill="#FFFFFF" />
                <path d="M35.5 20.5a11.5 11.5 0 1 0 0 23 9.2 9.2 0 1 1 0-23z" fill="#C8102E" />
                <polygon
                  points="38,26 39.6,30.2 44,30.2 40.5,32.8 41.8,37 38,34.4 34.2,37 35.5,32.8 32,30.2 36.4,30.2"
                  fill="#C8102E"
                />
              </svg>
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
              Monopoly Tunisia
            </h1>
            <p className="text-xs sm:text-sm font-medium text-amber-200">{ui.subtitle}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Music2 className="w-4 h-4" />
              {ui.voiceActive}
            </span>
            {speakingGreeting && (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Live
              </span>
            )}
          </div>

          <p dir="rtl" className="text-base sm:text-lg font-extrabold text-white leading-relaxed">
            “{WELCOME_GREETING.text.ar}”
          </p>
          {language !== 'ar' && (
            <p dir="ltr" className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {WELCOME_GREETING.text[language]}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handlePlayWelcomeAudio}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold text-amber-200 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4" />
              <span>{ui.playGreeting}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs text-slate-200 font-semibold border-t border-b border-white/10 py-3">
          {ui.highlights.map((item) => (
            <div key={item} className="px-1">
              {item}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleEnter}
          disabled={enteredOnce}
          className="w-full min-h-[54px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#C8102E] to-[#C58B2A] hover:brightness-110 active:scale-[0.99] transition-all text-white font-display font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-xl"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{ui.enterBtn}</span>
        </button>
      </div>
    </div>
  );
};
