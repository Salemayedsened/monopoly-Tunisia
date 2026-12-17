import React, { useState } from 'react';
import { Bolt, CheckCircle2, Dices, RotateCcw, Swords, Trophy } from 'lucide-react';
import { Language } from '../../types/game';
import { sound } from '../../utils/sound';

export interface QuickChallengeGameProps {
  language: Language;
  playerName: string;
  onWin: (points: number, coins: number) => void;
}

interface BlitzQuestion {
  q: { en: string; fr: string; ar: string };
  opts: Array<{ en: string; fr: string; ar: string }>;
  correct: number;
}

const BLITZ_QUESTIONS: BlitzQuestion[] = [
  {
    q: {
      en: 'Which Tunisian coastal town is famous for white & blue houses?',
      fr: 'Quelle ville tunisienne est célèbre pour ses maisons blanches et bleues ?',
      ar: 'أي مدينة تونسية مشهورة باللونين الأبيض والأزرق؟',
    },
    opts: [
      { en: 'Sidi Bou Said', fr: 'Sidi Bou Saïd', ar: 'سيدي بوسعيد' },
      { en: 'Tozeur', fr: 'Tozeur', ar: 'توزر' },
      { en: 'Gafsa', fr: 'Gafsa', ar: 'قفصة' },
    ],
    correct: 0,
  },
  {
    q: {
      en: 'Which ancient amphitheater stands in El Jem?',
      fr: 'Quel monument célèbre se trouve à El Jem ?',
      ar: 'ما هو المعلم التاريخي الشهير في مدينة الجم؟',
    },
    opts: [
      { en: 'Zitouna Mosque', fr: 'Mosquée Zitouna', ar: 'جامع الزيتونة' },
      { en: 'Roman Amphitheater', fr: 'Amphithéâtre romain', ar: 'المسرح الروماني (قصر الجم)' },
      { en: 'Bardo Harbor', fr: 'Port du Bardo', ar: 'ميناء باردو' },
    ],
    correct: 1,
  },
  {
    q: {
      en: 'What sweet pastry is Kairouan famous for across Tunisia?',
      fr: 'Quelle pâtisserie célèbre vient de Kairouan ?',
      ar: 'ما هي الحلوى التقليدية التي تشتهر بها القيروان؟',
    },
    opts: [
      { en: 'Makroudh', fr: 'Makroudh', ar: 'المقروض' },
      { en: 'Bambalouni', fr: 'Bambalouni', ar: 'البمبلوني' },
      { en: 'Croissant', fr: 'Croissant', ar: 'كرواسان' },
    ],
    correct: 0,
  },
  {
    q: {
      en: 'What is Tunisia’s traditional island of palms & beaches?',
      fr: 'Quelle est la célèbre île tunisienne des palmiers ?',
      ar: 'ما هي الجزيرة التونسية المعروفة بجزيرة الأحلام؟',
    },
    opts: [
      { en: 'Tabarka', fr: 'Tabarka', ar: 'طبرقة' },
      { en: 'Djerba', fr: 'Djerba', ar: 'جربة' },
      { en: 'Kef', fr: 'Le Kef', ar: 'الكاف' },
    ],
    correct: 1,
  },
  {
    q: {
      en: 'Which spicy condiment is an icon of Tunisian cuisine?',
      fr: 'Quel condiment épicé est emblématique de la cuisine tunisienne ?',
      ar: 'ما هو المكون الحار الأشهر في المطبخ التونسي؟',
    },
    opts: [
      { en: 'Wasabi', fr: 'Wasabi', ar: 'واسابي' },
      { en: 'Harissa', fr: 'Harissa', ar: 'الهريسة' },
      { en: 'Mustard', fr: 'Moutarde', ar: 'خردل' },
    ],
    correct: 1,
  },
];

export const QuickChallengeGame: React.FC<QuickChallengeGameProps> = ({
  language,
  playerName,
  onWin,
}) => {
  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const [challengeKind, setChallengeKind] = useState<'duel' | 'blitz'>('duel');

  // Dice Duel state (Best of 3)
  const [round, setRound] = useState(1);
  const [myScore, setMyScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [myDice, setMyDice] = useState<[number, number] | null>(null);
  const [botDice, setBotDice] = useState<[number, number] | null>(null);
  const [duelDone, setDuelDone] = useState(false);

  // Trivia Blitz state
  const [qIdx, setQIdx] = useState(0);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzDone, setBlitzDone] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  const resetDuel = () => {
    sound.click();
    setRound(1);
    setMyScore(0);
    setBotScore(0);
    setMyDice(null);
    setBotDice(null);
    setDuelDone(false);
  };

  const rollDuelRound = () => {
    if (duelDone) return;
    sound.dice();
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const b1 = 1 + Math.floor(Math.random() * 6);
    const b2 = 1 + Math.floor(Math.random() * 6);
    setMyDice([d1, d2]);
    setBotDice([b1, b2]);

    const mySum = d1 + d2;
    const botSum = b1 + b2;
    const nextMy = mySum >= botSum ? myScore + 1 : myScore;
    const nextBot = botSum > mySum ? botScore + 1 : botScore;
    setMyScore(nextMy);
    setBotScore(nextBot);

    if (round >= 3 || nextMy === 2 || nextBot === 2) {
      setDuelDone(true);
      if (nextMy >= nextBot) {
        sound.win();
        onWin(80, 65);
      } else {
        sound.grumble();
      }
    } else {
      if (mySum >= botSum) sound.coin();
      setRound((r) => r + 1);
    }
  };

  const resetBlitz = () => {
    sound.click();
    setQIdx(0);
    setBlitzScore(0);
    setBlitzDone(false);
    setLastFeedback(null);
  };

  const answerBlitz = (optIdx: number) => {
    if (blitzDone) return;
    const q = BLITZ_QUESTIONS[qIdx];
    const isCorrect = optIdx === q.correct;
    const nextScore = isCorrect ? blitzScore + 1 : blitzScore;
    if (isCorrect) {
      sound.coin();
      setLastFeedback(isAr ? 'إجابة صحيحة! +25 نقطة' : 'Correct! +25 pts');
    } else {
      sound.grumble();
      setLastFeedback(isAr ? 'حاول في السؤال التالي!' : 'Nice try!');
    }
    setBlitzScore(nextScore);

    if (qIdx + 1 >= BLITZ_QUESTIONS.length) {
      setBlitzDone(true);
      if (nextScore >= 3) {
        sound.win();
        onWin(nextScore * 25, nextScore * 15);
      }
    } else {
      setQIdx((i) => i + 1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setChallengeKind('duel')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
            challengeKind === 'duel'
              ? 'bg-[#C8102E] text-white'
              : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>{isAr ? 'تحدي النرد السريع' : isFr ? 'Duel de Dés' : 'Quick Dice Duel'}</span>
        </button>
        <button
          type="button"
          onClick={() => setChallengeKind('blitz')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
            challengeKind === 'blitz'
              ? 'bg-[#164E9F] text-white'
              : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <Bolt className="w-4 h-4" />
          <span>{isAr ? 'تحدي ثقافة تونس' : isFr ? 'Quiz Tunisie' : 'Tunisia Blitz'}</span>
        </button>
      </div>

      {challengeKind === 'duel' ? (
        <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-lg font-extrabold text-amber-300">
                {isAr ? 'مبارزة النرد (الأفضل من 3)' : isFr ? 'Duel de Dés (3 manches)' : 'Best-of-3 Dice Duel'}
              </h4>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'اهزم فارس قرطاج واربح 65 عملة + 80 نقطة!'
                  : 'Beat Hannibal’s Twin Dice to earn +65 Coins & +80 pts!'}
              </p>
            </div>
            <button
              type="button"
              onClick={resetDuel}
              className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة' : 'Reset'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-center space-y-2">
              <p className="text-xs font-extrabold text-emerald-300 truncate">{playerName}</p>
              <p className="text-3xl font-black tabular-nums">{myScore}</p>
              <div className="flex items-center justify-center gap-2 text-lg font-black">
                <span className="w-10 h-10 rounded-xl bg-white text-slate-950 flex items-center justify-center tabular-nums">
                  {myDice ? myDice[0] : '🎲'}
                </span>
                <span className="w-10 h-10 rounded-xl bg-white text-slate-950 flex items-center justify-center tabular-nums">
                  {myDice ? myDice[1] : '🎲'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-center space-y-2">
              <p className="text-xs font-extrabold text-rose-300">
                {isAr ? 'حنبعل (AI)' : 'Hannibal (AI)'}
              </p>
              <p className="text-3xl font-black tabular-nums">{botScore}</p>
              <div className="flex items-center justify-center gap-2 text-lg font-black">
                <span className="w-10 h-10 rounded-xl bg-amber-300 text-slate-950 flex items-center justify-center tabular-nums">
                  {botDice ? botDice[0] : '🎲'}
                </span>
                <span className="w-10 h-10 rounded-xl bg-amber-300 text-slate-950 flex items-center justify-center tabular-nums">
                  {botDice ? botDice[1] : '🎲'}
                </span>
              </div>
            </div>
          </div>

          {duelDone ? (
            <div className="p-3.5 rounded-2xl bg-amber-400 text-slate-950 font-black text-center flex items-center justify-center gap-2">
              <Trophy className="w-5 h-5" />
              <span>
                {myScore >= botScore
                  ? isAr
                    ? 'مبروك! فزت بالمبارزة (+65🪙 +80 نقطة)'
                    : 'Victory! +65 Coins & +80 pts!'
                  : isAr
                  ? 'خسرت هذه الجولة — أعد المحاولة!'
                  : 'Close match! Rematch?'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={rollDuelRound}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg"
            >
              <Dices className="w-5 h-5" />
              <span>
                {isAr ? `ارمِ النرد — الجولة ${round}/3` : `Roll Duel Dice — Round ${round}/3`}
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                {isAr ? 'تحدي ثقافة وتراث تونس' : isFr ? 'Quiz Culture Tunisienne' : 'Tunisian Heritage Blitz'}
              </h4>
              <p className="text-xs text-slate-500 tabular-nums">
                {isAr ? `السؤال ${qIdx + 1}/${BLITZ_QUESTIONS.length}` : `Question ${qIdx + 1}/${BLITZ_QUESTIONS.length}`} · {blitzScore} ✓
              </p>
            </div>
            <button
              type="button"
              onClick={resetBlitz}
              className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة' : 'Restart'}</span>
            </button>
          </div>

          {lastFeedback && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900">
              {lastFeedback}
            </div>
          )}

          {blitzDone ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-base font-black text-emerald-950">
                {isAr
                  ? `أجبت على ${blitzScore} من ${BLITZ_QUESTIONS.length}!`
                  : `Scored ${blitzScore}/${BLITZ_QUESTIONS.length}!`}
              </p>
              <p className="text-xs font-bold text-emerald-800">
                {blitzScore >= 3
                  ? isAr
                    ? `ممتاز! ربحت +${blitzScore * 15} عملة و +${blitzScore * 25} نقطة`
                    : `Earned +${blitzScore * 15} Coins & +${blitzScore * 25} pts!`
                  : isAr
                  ? 'أجب على 3 أسئلة صحيحة على الأقل لربح الجائزة!'
                  : 'Score at least 3/5 to claim the prize!'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm sm:text-base font-extrabold text-slate-900">
                {BLITZ_QUESTIONS[qIdx].q[language]}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {BLITZ_QUESTIONS[qIdx].opts.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => answerBlitz(idx)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-[#164E9F] hover:text-white border border-slate-200 text-start text-xs sm:text-sm font-bold text-slate-800 transition-colors"
                  >
                    {opt[language]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
