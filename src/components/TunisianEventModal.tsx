import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gem,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { INTERACTIVE_CHARACTERS } from '../data/tunisianSystems';
import type { Language, TunisianRandomEvent } from '../types/game';
import {
  getActiveSpeechEnvelope,
  hasAuthenticVoiceRecording,
  playNamedVoiceSlot,
  stopNpcSpeech,
} from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface TunisianEventModalProps {
  event: TunisianRandomEvent | null;
  language: Language;
  muted: boolean;
  onResolve: (payload: { tndDelta: number; coinsDelta: number; diamondsDelta: number }) => void;
}

const UI_COPY: Record<
  Language,
  {
    badge: string;
    recordedVoice: string;
    subtitlesOnly: string;
    playVoice: string;
    claimContinue: string;
    correctAnswer: string;
    wrongAnswer: string;
    tnd: string;
  }
> = {
  ar: {
    badge: 'حدث تونسي عشوائي',
    recordedVoice: 'صوت بشري مسجّل',
    subtitlesOnly: 'ترجمة نصية',
    playVoice: 'استمع للشخصية',
    claimContinue: 'متابعة اللعبة',
    correctAnswer: 'إجابة صحيحة! ربحت المكافأة الكاملة!',
    wrongAnswer: 'حاول مرة أخرى في التحدي الجاي!',
    tnd: 'د.ت',
  },
  fr: {
    badge: 'Événement Tunisien Aléatoire',
    recordedVoice: 'Voix humaine enregistrée',
    subtitlesOnly: 'Sous-titres uniquement',
    playVoice: 'Écouter le personnage',
    claimContinue: 'Continuer',
    correctAnswer: 'Bonne réponse ! Prime complète débloquée !',
    wrongAnswer: 'Raté cette fois, le prochain défi est pour toi !',
    tnd: 'TND',
  },
  en: {
    badge: 'Tunisian Random Event',
    recordedVoice: 'Recorded human voice',
    subtitlesOnly: 'Subtitles only',
    playVoice: 'Listen to Character',
    claimContinue: 'Continue',
    correctAnswer: 'Spot on! Full bonus unlocked!',
    wrongAnswer: 'Nice try — better luck on the next contest!',
    tnd: 'TND',
  },
};

export const TunisianEventModal: React.FC<TunisianEventModalProps> = ({
  event,
  language,
  muted,
  onResolve,
}) => {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setPickedIndex(null);
    setMouthOpen(0);
    setSpeaking(false);
    if (!event) return;

    if (!muted) {
      if (event.kind === 'wedding') sound.mezouedWedding();
      else if (event.kind === 'police_chase') sound.policeWhistle();
      else if (event.kind === 'ramadan_feast') sound.ramadanChime();
      else if (event.kind === 'character_comedy') sound.camelCall();
      else if (event.kind === 'player_contest') sound.robotBeep();
      else sound.oudFlourish();
    }

    playNamedVoiceSlot({
      slotId: event.voiceSlot,
      muted,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false);
        setMouthOpen(0);
      },
      onSubtitlesOnly: () => {
        setSpeaking(false);
        setMouthOpen(0);
      },
    });

    return () => {
      stopNpcSpeech();
      setSpeaking(false);
      setMouthOpen(0);
    };
  }, [event, muted]);

  useEffect(() => {
    if (!speaking) return;
    let raf = 0;
    const tick = () => {
      setMouthOpen(getActiveSpeechEnvelope());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking]);

  if (!event) return null;

  const ui = UI_COPY[language];
  const char = INTERACTIVE_CHARACTERS[event.characterId];
  const hasVoice = hasAuthenticVoiceRecording(event.voiceSlot);
  const contestSolved = event.isContest && pickedIndex !== null;
  const contestWon = event.isContest && pickedIndex === event.contestCorrectIndex;

  const effectiveTnd = event.isContest
    ? contestWon
      ? event.tndDelta
      : pickedIndex !== null
      ? 20
      : 0
    : event.tndDelta;
  const effectiveCoins = event.isContest
    ? contestWon
      ? event.coinsDelta
      : pickedIndex !== null
      ? 15
      : 0
    : event.coinsDelta;
  const effectiveDiamonds = event.isContest
    ? contestWon
      ? event.diamondsDelta ?? 1
      : 0
    : event.diamondsDelta ?? 0;

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FFFDF9] border-2 border-[#C58B2A] shadow-2xl overflow-hidden">
        {/* Header */}
        <div
          className="px-4 sm:px-5 py-3.5 text-white flex items-center justify-between gap-2"
          style={{ backgroundColor: char.accentColor }}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{ui.badge}</span>
            </p>
            <h3 className="font-display text-base sm:text-lg font-black truncate mt-0.5">
              {event.title[language]}
            </h3>
          </div>
          {!event.isContest && (
            <button
              type="button"
              onClick={() =>
                onResolve({
                  tndDelta: effectiveTnd,
                  coinsDelta: effectiveCoins,
                  diamondsDelta: effectiveDiamonds,
                })
              }
              aria-label={ui.claimContinue}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {/* Character Portrait + Audio-Synced Mouth */}
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF7F0] border border-amber-200/80">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shrink-0 relative"
              style={{ backgroundColor: char.accentColor }}
            >
              <span>{char.name[language].charAt(0)}</span>
              <span
                className="absolute bottom-1.5 w-3.5 rounded-full bg-amber-200 transition-all duration-75"
                style={{ height: `${Math.max(3, Math.round(3 + mouthOpen * 6))}px` }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                  {char.name[language]} ·{' '}
                  <span className="font-bold text-slate-500">{char.role[language]}</span>
                </p>
                {hasVoice && (
                  <button
                    type="button"
                    onClick={() =>
                      playNamedVoiceSlot({
                        slotId: event.voiceSlot,
                        muted,
                        onStart: () => setSpeaking(true),
                        onEnd: () => {
                          setSpeaking(false);
                          setMouthOpen(0);
                        },
                      })
                    }
                    className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>{ui.playVoice}</span>
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-[#0F172A] mt-1 leading-relaxed">
                “{event.characterLine[language]}”
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                {hasVoice ? ui.recordedVoice : ui.subtitlesOnly}
              </p>
            </div>
          </div>

          {/* Description */}
          <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
            {event.description[language]}
          </p>

          {/* Optional Mini Contest */}
          {event.isContest && event.contestPrompt && event.contestOptions && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs sm:text-sm font-black text-slate-900">
                {event.contestPrompt[language]}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {event.contestOptions.map((opt, idx) => {
                  const chosen = pickedIndex === idx;
                  const isCorrect = idx === event.contestCorrectIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={pickedIndex !== null}
                      onClick={() => {
                        setPickedIndex(idx);
                        if (isCorrect) sound.oudFlourish();
                        else sound.coin();
                      }}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-extrabold transition-colors ${
                        pickedIndex === null
                          ? 'bg-white border-slate-300 text-slate-900 hover:border-[#164E9F]'
                          : isCorrect
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                          : chosen
                          ? 'bg-rose-50 border-[#C8102E] text-[#C8102E]'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      {opt[language]}
                    </button>
                  );
                })}
              </div>
              {contestSolved && (
                <p
                  className={`text-xs font-extrabold ${
                    contestWon ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {contestWon ? ui.correctAnswer : ui.wrongAnswer}
                </p>
              )}
            </div>
          )}

          {/* Impact Summary */}
          {(!event.isContest || contestSolved) && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-900 text-white">
              <div className="flex items-center gap-3 text-xs sm:text-sm font-black tabular-nums">
                {effectiveTnd !== 0 && (
                  <span className={effectiveTnd > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {effectiveTnd > 0 ? `+${effectiveTnd}` : effectiveTnd} {ui.tnd}
                  </span>
                )}
                {effectiveCoins > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="w-3.5 h-3.5" />+{effectiveCoins}
                  </span>
                )}
                {effectiveDiamonds > 0 && (
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Gem className="w-3.5 h-3.5" />+{effectiveDiamonds}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onResolve({
                    tndDelta: effectiveTnd,
                    coinsDelta: effectiveCoins,
                    diamondsDelta: effectiveDiamonds,
                  })
                }
                className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{ui.claimContinue}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
