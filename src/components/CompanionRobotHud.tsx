import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Sparkles, Volume2 } from 'lucide-react';
import { INTERACTIVE_CHARACTERS, pickRobotQuip } from '../data/tunisianSystems';
import type { Language, LocalizedText } from '../types/game';
import { speakRobotText } from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface CompanionRobotHudProps {
  language: Language;
  muted: boolean;
  sfxVolume: number;
  message: LocalizedText;
  onChangeMessage: (msg: LocalizedText) => void;
  onOpenActivities: () => void;
}

const LABELS: Record<
  Language,
  {
    botName: string;
    jokeBtn: string;
    replayBtn: string;
    activitiesBtn: string;
  }
> = {
  ar: {
    botName: 'قرطاج بوت · الروبوت التونسي المرح',
    jokeBtn: 'فدلكة جديدة',
    replayBtn: 'اسمعو',
    activitiesBtn: 'الأنشطة والمغامرات',
  },
  fr: {
    botName: 'Carthage-Bot · Robot Tunisien',
    jokeBtn: 'Blague tunisienne',
    replayBtn: 'Écouter',
    activitiesBtn: 'Activités Tunisie',
  },
  en: {
    botName: 'Carthage-Bot · Tunisian Robot',
    jokeBtn: 'New Joke',
    replayBtn: 'Speak',
    activitiesBtn: 'Tunisia Activities',
  },
};

export const CompanionRobotHud: React.FC<CompanionRobotHudProps> = ({
  language,
  muted,
  sfxVolume,
  message,
  onChangeMessage,
  onOpenActivities,
}) => {
  const ui = LABELS[language];
  const [collapsed, setCollapsed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const robotDef = INTERACTIVE_CHARACTERS.robot;

  const handleJokeAndSpeak = () => {
    const next = pickRobotQuip({ event: Math.random() > 0.35 ? 'idle' : 'roll' });
    onChangeMessage(next);
    speakRobotText({
      text: next[language],
      lang: language,
      emotion: 'laughing',
      muted,
      volume: sfxVolume,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const handleReplayCurrent = () => {
    speakRobotText({
      text: message[language],
      lang: language,
      emotion: 'warm',
      muted,
      volume: sfxVolume,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="px-3.5 py-2.5 bg-[#0F172A] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 40 40" className="w-7 h-7" aria-hidden="true">
              <path d="M12 12 C12 7, 28 7, 28 12 Z" fill="#C8102E" />
              <line x1="25" y1="9" x2="29" y2="14" stroke="#FACC15" strokeWidth="1.5" />
              <rect x="9" y="12" width="22" height="19" rx="5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
              <circle cx="15.5" cy="19" r="2.2" fill={speaking ? '#34D399' : '#38BDF8'} />
              <circle cx="24.5" cy="19" r="2.2" fill={speaking ? '#34D399' : '#38BDF8'} />
              <rect
                x="14"
                y="24.5"
                width="12"
                height={speaking ? '4' : '2'}
                rx="1"
                fill={speaking ? '#FACC15' : '#94A3B8'}
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-300 truncate">{ui.botName}</p>
            <p className="text-[11px] text-slate-300 truncate">{robotDef.role[language]}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle Companion"
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="p-3.5 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">
            “{message[language]}”
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleJokeAndSpeak}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>{ui.jokeBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleReplayCurrent}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{ui.replayBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.click();
                onOpenActivities();
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#164E9F] hover:bg-[#1e5ec0] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>{ui.activitiesBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
