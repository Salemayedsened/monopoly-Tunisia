import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Mic, Sparkles, Volume2 } from 'lucide-react';
import { INTERACTIVE_CHARACTERS, pickCharacterLine } from '../data/tunisianSystems';
import type { AudioManifest, Language, LocalizedText } from '../types/game';
import { playNamedVoiceSlot } from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface CompanionRobotHudProps {
  language: Language;
  muted: boolean;
  sfxVolume: number;
  message: LocalizedText;
  audioManifest: AudioManifest;
  onChangeMessage: (msg: LocalizedText) => void;
  onOpenActivities: () => void;
  onOpenVoiceStudio: (slotId: string) => void;
}

const LABELS: Record<
  Language,
  {
    botName: string;
    speakBtn: string;
    activitiesBtn: string;
    nextTip: string;
    recordVoice: string;
  }
> = {
  ar: {
    botName: 'قرطاج بوت · المرافق التونسي',
    speakBtn: 'اسمع التعليق',
    activitiesBtn: 'الأنشطة والمغامرات',
    nextTip: 'جملة أخرى',
    recordVoice: 'تسجيل صوته',
  },
  fr: {
    botName: 'Carthage-Bot · Compagnon',
    speakBtn: 'Écouter',
    activitiesBtn: 'Activités Tunisie',
    nextTip: 'Autre conseil',
    recordVoice: 'Voix',
  },
  en: {
    botName: 'Carthage-Bot · Companion',
    speakBtn: 'Hear Tip',
    activitiesBtn: 'Tunisia Activities',
    nextTip: 'New Tip',
    recordVoice: 'Voice',
  },
};

export const CompanionRobotHud: React.FC<CompanionRobotHudProps> = ({
  language,
  muted,
  sfxVolume,
  message,
  audioManifest,
  onChangeMessage,
  onOpenActivities,
  onOpenVoiceStudio,
}) => {
  const ui = LABELS[language];
  const [collapsed, setCollapsed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const robotDef = INTERACTIVE_CHARACTERS.robot;
  const hasRecordedVoice = Boolean(audioManifest.voices[robotDef.voiceSlot]);

  const handleSpeakOrNext = () => {
    if (!muted) sound.robotBeep();
    const next = pickCharacterLine('robot');
    onChangeMessage(next);
    if (hasRecordedVoice) {
      playNamedVoiceSlot({
        slotId: robotDef.voiceSlot,
        muted,
        volume: sfxVolume,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onSubtitlesOnly: () => setSpeaking(false),
      });
    }
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="px-3.5 py-2.5 bg-[#0F172A] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Animated Tunisian Chechia Robot SVG */}
          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 40 40" className="w-7 h-7" aria-hidden="true">
              {/* Chechia Hat */}
              <path d="M12 12 C12 7, 28 7, 28 12 Z" fill="#C8102E" />
              <line x1="25" y1="9" x2="29" y2="14" stroke="#FACC15" strokeWidth="1.5" />
              {/* Robot Head */}
              <rect x="9" y="12" width="22" height="19" rx="5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
              {/* Eyes */}
              <circle cx="15.5" cy="19" r="2.2" fill={speaking ? '#34D399' : '#38BDF8'} />
              <circle cx="24.5" cy="19" r="2.2" fill={speaking ? '#34D399' : '#38BDF8'} />
              {/* Animated Equalizer Mouth */}
              <rect
                x="14"
                y="24.5"
                width="12"
                height={speaking ? '3.5' : '2'}
                rx="1"
                fill={speaking ? '#FACC15' : '#94A3B8'}
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-300 truncate">{ui.botName}</p>
            <p className="text-[11px] text-slate-300 truncate">
              {robotDef.role[language]}
            </p>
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
              onClick={handleSpeakOrNext}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {hasRecordedVoice ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#164E9F]" />
              )}
              <span>{hasRecordedVoice ? ui.speakBtn : ui.nextTip}</span>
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

            <button
              type="button"
              onClick={() => {
                sound.click();
                onOpenVoiceStudio(robotDef.voiceSlot);
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>{ui.recordVoice}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
