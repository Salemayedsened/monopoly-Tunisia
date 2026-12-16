import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Car,
  CheckCircle2,
  Coffee,
  Compass,
  Coins,
  Flame,
  Gem,
  HelpCircle,
  MapPin,
  Shovel,
  ShoppingBag,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  INTERACTIVE_CHARACTERS,
  pickCharacterLine,
  SOUK_GOODS,
  TUNISIAN_DIALECTS,
  TUNISIAN_TRIVIA_QUESTIONS,
} from '../data/tunisianSystems';
import type {
  ActivityProgressStats,
  CoopMissionState,
  Language,
  TunisianActivityId,
} from '../types/game';
import { sound } from '../utils/sound';

export interface ActivityRewardPayload {
  activityId: TunisianActivityId;
  tndEarned: number;
  coinsEarned: number;
  diamondsEarned?: number;
  summary: string;
  goalsScored?: number;
  fishCaught?: number;
  treasuresFound?: number;
  triviaCorrect?: number;
  camelScore?: number;
  driveScore?: number;
}

interface TunisianActivitiesModalProps {
  open: boolean;
  language: Language;
  muted: boolean;
  sfxVolume: number;
  inMatch: boolean;
  playerName: string;
  stats: ActivityProgressStats;
  coopMission?: CoopMissionState;
  initialActivity?: TunisianActivityId;
  onClose: () => void;
  onClaimReward: (payload: ActivityRewardPayload) => void;
}

const HUB_UI: Record<
  Language,
  {
    title: string;
    subtitle: string;
    tabs: Record<TunisianActivityId, string>;
    collectPrize: string;
    playAgain: string;
    score: string;
    timeLeft: string;
    inMatchNote: string;
    menuNote: string;
    coopHeading: string;
    dialectsTitle: string;
  }
> = {
  ar: {
    title: 'أنشطة ومغامرات تونس التفاعلية',
    subtitle: 'اربح الدينارات التونسية والعملات خارج رمي النرد وعش أجواء كل مدينة',
    tabs: {
      camel: 'ركوب الجمل',
      drive: 'قيادة السيارة',
      souk: 'السوق والبيع',
      fishing: 'صيد السمك',
      cafe: 'القهوة والمطعم',
      football: 'ضربات الجزاء',
      trivia: 'مسابقة تونس',
      treasure: 'كنز قرطاج',
      mancala: 'المنقلة التونسية',
    },
    collectPrize: 'استلام المكافأة',
    playAgain: 'لعب مجدداً',
    score: 'النقاط',
    timeLeft: 'الوقت',
    inMatchNote: 'الأرباح تُضاف مباشرة لرصيدك في المباراة!',
    menuNote: 'تحوّل الأرباح إلى عملات وجواهر في رصيدك الدائم!',
    coopHeading: 'مهمة الأصدقاء المشتركة',
    dialectsTitle: 'لهجات المدن التونسية',
  },
  fr: {
    title: 'Activités & Aventures Tunisiennes',
    subtitle: 'Gagnez des dinars et pièces en dehors des dés à travers toute la Tunisie',
    tabs: {
      camel: 'Dromadaire',
      drive: 'Conduite Taxi',
      souk: 'Souk & Négoce',
      fishing: 'Pêche Bizerte',
      cafe: 'Café Tunisien',
      football: 'Tirs au But',
      trivia: 'Quiz Tunisie',
      treasure: 'Trésor Carthage',
      mancala: 'Mancala Tunisien',
    },
    collectPrize: 'Récupérer la prime',
    playAgain: 'Rejouer',
    score: 'Score',
    timeLeft: 'Temps',
    inMatchNote: 'Les gains s’ajoutent directement à votre partie !',
    menuNote: 'Les gains créditent vos pièces et diamants permanents !',
    coopHeading: 'Mission d’Équipe en Ligne',
    dialectsTitle: 'Accents des Villes',
  },
  en: {
    title: 'Interactive Tunisia Activities Hub',
    subtitle: 'Play adventures outside dice rolls to earn Dinars, Coins & Diamonds',
    tabs: {
      camel: 'Camel Ride',
      drive: 'City Drive',
      souk: 'Souk Market',
      fishing: 'Sea Fishing',
      cafe: 'Tunisian Café',
      football: 'Penalty Kick',
      trivia: 'Tunisia Quiz',
      treasure: 'Treasure Hunt',
      mancala: 'Tunisian Mancala',
    },
    collectPrize: 'Claim Reward',
    playAgain: 'Play Again',
    score: 'Score',
    timeLeft: 'Time',
    inMatchNote: 'Earned TND credits directly to your active match balance!',
    menuNote: 'Earned coins & diamonds save directly to your permanent profile!',
    coopHeading: 'Shared Friends Co-op Mission',
    dialectsTitle: 'Tunisian City Dialects',
  },
};

export const TunisianActivitiesModal: React.FC<TunisianActivitiesModalProps> = ({
  open,
  language,
  muted,
  sfxVolume,
  inMatch,
  playerName,
  stats,
  coopMission,
  initialActivity = 'camel',
  onClose,
  onClaimReward,
}) => {
  const ui = HUB_UI[language];
  const [activeTab, setActiveTab] = useState<TunisianActivityId>(initialActivity);
  const [claimedBanner, setClaimedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialActivity);
      setClaimedBanner(null);
    }
  }, [open, initialActivity]);

  const handleReward = useCallback(
    (payload: ActivityRewardPayload) => {
      sound.coin();
      onClaimReward(payload);
      setClaimedBanner(
        `${payload.summary} · +${payload.tndEarned} TND · +${payload.coinsEarned} Coins`
      );
    },
    [onClaimReward]
  );

  if (!open) return null;

  const TAB_ICONS: Record<TunisianActivityId, React.ReactNode> = {
    camel: <Compass className="w-3.5 h-3.5" />,
    drive: <Car className="w-3.5 h-3.5" />,
    souk: <ShoppingBag className="w-3.5 h-3.5" />,
    fishing: <Anchor className="w-3.5 h-3.5" />,
    cafe: <Coffee className="w-3.5 h-3.5" />,
    football: <Trophy className="w-3.5 h-3.5" />,
    trivia: <HelpCircle className="w-3.5 h-3.5" />,
    treasure: <Shovel className="w-3.5 h-3.5" />,
    mancala: <Flame className="w-3.5 h-3.5" />,
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[93vh] bg-[#FFFDF9] rounded-3xl border-2 border-[#C58B2A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
              {ui.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-amber-200 truncate">
              {playerName} · {inMatch ? ui.inMatchNote : ui.menuNote}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shared Online Co-op Mission Progress + Lifetime Stats Strip */}
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-bold text-slate-700 tabular-nums">
            <span>{ui.score}: {stats.totalActivityDinars} TND</span>
            <span aria-hidden="true">·</span>
            <span>{ui.tabs.football}: {stats.footballGoals}</span>
            <span aria-hidden="true">·</span>
            <span>{ui.tabs.fishing}: {stats.fishCaught}</span>
            <span aria-hidden="true">·</span>
            <span>{ui.tabs.treasure}: {stats.treasuresFound}</span>
          </div>
          {coopMission && (
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#164E9F] tabular-nums">
              <Sparkles className="w-3.5 h-3.5 text-[#C58B2A] shrink-0" />
              <span>
                {coopMission.title[language]} ({Math.min(coopMission.progress, coopMission.target)}/{coopMission.target})
              </span>
            </div>
          )}
        </div>

        {/* Activity Selector Tabs */}
        <div className="px-3 sm:px-5 py-2.5 bg-white border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(Object.keys(ui.tabs) as TunisianActivityId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                sound.click();
                setClaimedBanner(null);
                setActiveTab(id);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === id
                  ? 'bg-[#164E9F] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {TAB_ICONS[id]}
              <span>{ui.tabs[id]}</span>
            </button>
          ))}
        </div>

        {claimedBanner && (
          <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-extrabold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{claimedBanner}</span>
          </div>
        )}

        {/* Active Activity Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {activeTab === 'camel' && (
            <CamelRideActivity
              language={language}
              muted={muted}
              sfxVolume={sfxVolume}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'drive' && (
            <CityDriveActivity
              language={language}
              muted={muted}
              sfxVolume={sfxVolume}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'souk' && (
            <SoukMarketActivity
              language={language}
              muted={muted}
              sfxVolume={sfxVolume}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'fishing' && (
            <SeaFishingActivity
              language={language}
              muted={muted}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'cafe' && (
            <TunisianCafeActivity
              language={language}
              muted={muted}
              sfxVolume={sfxVolume}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'football' && (
            <PenaltyShootoutActivity
              language={language}
              muted={muted}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'trivia' && (
            <TunisiaTriviaActivity
              language={language}
              muted={muted}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'treasure' && (
            <TreasureHuntActivity
              language={language}
              muted={muted}
              onFinish={handleReward}
            />
          )}
          {activeTab === 'mancala' && (
            <MancalaActivity
              language={language}
              muted={muted}
              onFinish={handleReward}
            />
          )}

          {/* Tunisian Regional Dialects Quick Showcase */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>{ui.dialectsTitle}</span>
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {Object.values(TUNISIAN_DIALECTS).map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1 text-start"
                >
                  <div className="font-extrabold text-slate-900">
                    {d.cityName[language]} · <span className="text-[#164E9F]">{d.dialectName[language]}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                    “{d.sampleLine[language]}”
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- 1. SAHARA CAMEL EXPEDITION (Canvas) ---------- */
const CamelRideActivity: React.FC<{
  language: Language;
  muted: boolean;
  sfxVolume: number;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, sfxVolume, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [done, setDone] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [guideLine, setGuideLine] = useState(() => pickCharacterLine('desert'));

  const stateRef = useRef({
    camelY: 130,
    camelVy: 0,
    obstacles: [] as Array<{ x: number; w: number; h: number }>,
    items: [] as Array<{ x: number; y: number; kind: 'water' | 'date'; got: boolean }>,
    score: 0,
    frame: 0,
  });

  const guide = INTERACTIVE_CHARACTERS.desert;

  const jumpCamel = useCallback(() => {
    if (!running) return;
    if (stateRef.current.camelY >= 126) {
      stateRef.current.camelVy = -9.6;
      if (!muted) sound.step('desert');
    }
  }, [muted, running]);

  const startRun = () => {
    setGuideLine(pickCharacterLine('desert'));
    if (!muted) sound.camelCall();
    stateRef.current = {
      camelY: 130,
      camelVy: 0,
      obstacles: [{ x: 460, w: 22, h: 24 }],
      items: [{ x: 320, y: 88, kind: 'water', got: false }],
      score: 0,
      frame: 0,
    };
    setScore(0);
    setTimeLeft(20);
    setDone(false);
    setClaimed(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setTimeLeft((sec) => {
        if (sec <= 1) {
          setRunning(false);
          setDone(true);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jumpCamel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [jumpCamel, running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const render = () => {
      const s = stateRef.current;
      if (running) {
        s.frame += 1;
        s.camelVy += 0.48;
        s.camelY = Math.min(130, s.camelY + s.camelVy);
        if (s.camelY >= 130) s.camelVy = 0;

        if (s.frame % 95 === 0) {
          s.obstacles.push({ x: 540, w: 20 + Math.random() * 14, h: 22 + Math.random() * 12 });
        }
        if (s.frame % 60 === 0) {
          s.items.push({
            x: 540,
            y: 66 + Math.random() * 54,
            kind: Math.random() > 0.45 ? 'date' : 'water',
            got: false,
          });
        }

        s.obstacles.forEach((ob) => {
          ob.x -= 4.2;
          if (ob.x < 105 && ob.x + ob.w > 72 && s.camelY + 26 > 158 - ob.h) {
            ob.x = -100;
            s.score = Math.max(0, s.score - 5);
            if (!muted) sound.grumble();
          }
        });
        s.obstacles = s.obstacles.filter((o) => o.x > -40);

        s.items.forEach((it) => {
          it.x -= 4.2;
          if (!it.got && Math.abs(it.x - 86) < 26 && Math.abs(it.y - (s.camelY + 12)) < 26) {
            it.got = true;
            s.score += it.kind === 'date' ? 20 : 15;
            if (!muted) sound.coin();
          }
        });
        s.items = s.items.filter((it) => !it.got && it.x > -20);
        setScore(s.score);
      }

      // Draw Sahara Sunset Background & Sand Dunes
      const grad = ctx.createLinearGradient(0, 0, 0, 190);
      grad.addColorStop(0, '#F59E0B');
      grad.addColorStop(0.65, '#FDE68A');
      grad.addColorStop(1, '#D97706');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 520, 190);

      // Sun
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(430, 44, 24, 0, Math.PI * 2);
      ctx.fill();

      // Sand floor
      ctx.fillStyle = '#B45309';
      ctx.fillRect(0, 158, 520, 32);

      // Obstacles (Desert Rocks)
      ctx.fillStyle = '#78350F';
      s.obstacles.forEach((ob) => {
        ctx.fillRect(ob.x, 158 - ob.h, ob.w, ob.h);
      });

      // Collectibles
      s.items.forEach((it) => {
        ctx.fillStyle = it.kind === 'water' ? '#0EA5E9' : '#92400E';
        ctx.beginPath();
        ctx.arc(it.x, it.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.kind === 'water' ? '💧' : '🌴', it.x, it.y + 4);
      });

      // Stylized Camel + Rider
      const cy = s.camelY;
      ctx.fillStyle = '#C27838';
      ctx.fillRect(68, cy, 34, 18); // Camel body
      ctx.beginPath();
      ctx.arc(85, cy, 10, Math.PI, 0); // Hump
      ctx.fill();
      ctx.fillRect(98, cy - 12, 8, 18); // Neck
      ctx.fillRect(98, cy - 15, 14, 8); // Head
      // Rider Chechia
      ctx.fillStyle = '#164E9F';
      ctx.fillRect(79, cy - 16, 10, 11);
      ctx.fillStyle = '#C8102E';
      ctx.fillRect(80, cy - 21, 8, 5);
      // Legs
      ctx.fillStyle = '#9A5B25';
      const legSwing = running ? Math.sin(s.frame * 0.35) * 4 : 0;
      ctx.fillRect(71 + legSwing, cy + 17, 5, 12);
      ctx.fillRect(92 - legSwing, cy + 17, 5, 12);

      if (running) {
        raf = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [muted, running]);

  const tndGain = Math.max(30, Math.min(220, Math.round(score * 1.1)));
  const coinsGain = Math.max(15, Math.round(score * 0.6));

  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-extrabold text-amber-900">
            {guide.name[language]} · {guide.role[language]}
          </p>
          <p className="text-xs sm:text-sm font-bold text-slate-800">“{guideLine[language]}”</p>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-amber-100">
        <canvas
          ref={canvasRef}
          width={520}
          height={190}
          onClick={jumpCamel}
          className="w-full max-w-full h-auto block cursor-pointer touch-manipulation"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums">
          <span>{language === 'ar' ? 'النقاط' : 'Score'}: {score}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'ar' ? 'الوقت' : 'Time'}: {timeLeft}s</span>
        </div>

        <div className="flex items-center gap-2">
          {!running && (
            <button
              type="button"
              onClick={startRun}
              className="min-h-[44px] px-4 rounded-xl bg-[#164E9F] text-white text-xs sm:text-sm font-extrabold"
            >
              {done ? (language === 'ar' ? 'ركوب مجدداً' : 'Ride Again') : (language === 'ar' ? 'ابدأ الرحلة' : 'Start Camel Ride')}
            </button>
          )}
          {running && (
            <button
              type="button"
              onClick={jumpCamel}
              className="min-h-[48px] px-6 rounded-xl bg-[#C8102E] text-white text-sm font-extrabold active:scale-95"
            >
              {language === 'ar' ? 'اقفز فوق الصخور' : language === 'fr' ? 'Sauter' : 'Jump'}
            </button>
          )}
          {done && !claimed && (
            <button
              type="button"
              onClick={() => {
                setClaimed(true);
                onFinish({
                  activityId: 'camel',
                  tndEarned: tndGain,
                  coinsEarned: coinsGain,
                  summary: language === 'ar' ? 'رحلة الجمل في الصحراء' : 'Sahara Camel Ride',
                  camelScore: score,
                });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
            >
              +{tndGain} TND · +{coinsGain} Coins
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- 2. TUNISIAN HIGHWAY TAXI / CAR DRIVE (Canvas) ---------- */
const CityDriveActivity: React.FC<{
  language: Language;
  muted: boolean;
  sfxVolume: number;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, sfxVolume, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [done, setDone] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const stateRef = useRef({
    lane: 1 as 0 | 1 | 2,
    traffic: [] as Array<{ lane: 0 | 1 | 2; y: number; kind: 'cone' | 'coin' }>,
    score: 0,
    tick: 0,
  });

  stateRef.current.lane = lane;

  const cop = INTERACTIVE_CHARACTERS.police;

  const startDrive = () => {
    if (!muted) sound.engineRev();
    stateRef.current = { lane: 1, traffic: [], score: 0, tick: 0 };
    setLane(1);
    setScore(0);
    setTimeLeft(20);
    setDone(false);
    setClaimed(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const tmr = window.setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          setDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(tmr);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft') setLane((l) => (l > 0 ? ((l - 1) as 0 | 1 | 2) : 0));
      if (e.code === 'ArrowRight') setLane((l) => (l < 2 ? ((l + 1) as 0 | 1 | 2) : 2));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const laneXs = [150, 260, 370];

    const loop = () => {
      const s = stateRef.current;
      if (running) {
        s.tick += 1;
        if (s.tick % 32 === 0) {
          s.traffic.push({
            lane: Math.floor(Math.random() * 3) as 0 | 1 | 2,
            y: -20,
            kind: Math.random() > 0.45 ? 'coin' : 'cone',
          });
        }

        s.traffic.forEach((item) => {
          item.y += 4.3;
          if (item.y > 128 && item.y < 168 && item.lane === s.lane) {
            item.y = 999;
            if (item.kind === 'coin') {
              s.score += 20;
              if (!muted) sound.coin();
            } else {
              s.score = Math.max(0, s.score - 10);
              if (!muted) sound.carHorn();
            }
          }
        });
        s.traffic = s.traffic.filter((it) => it.y < 210);
        setScore(s.score);
      }

      // Draw Coastal Highway Tunis -> Sousse -> Sfax
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(0, 0, 520, 190);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(0, 0, 88, 190);
      ctx.fillRect(432, 0, 88, 190);

      // Asphalt Road
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(92, 0, 336, 190);

      // Lane Dashed Lines
      ctx.fillStyle = '#F8FAFC';
      for (let y = (s.tick * 5) % 36 - 36; y < 190; y += 36) {
        ctx.fillRect(204, y, 5, 18);
        ctx.fillRect(312, y, 5, 18);
      }

      // Traffic Items
      s.traffic.forEach((it) => {
        const x = laneXs[it.lane];
        if (it.kind === 'coin') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(x, it.y, 11, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#EA580C';
          ctx.fillRect(x - 11, it.y - 10, 22, 20);
        }
      });

      // Yellow Tunisian Taxi
      const carX = laneXs[s.lane];
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(carX - 18, 132, 36, 46);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(carX - 14, 140, 28, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(carX - 8, 157, 16, 6);

      if (running) raf = requestAnimationFrame(loop);
    };

    loop();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [muted, running]);

  const tndGain = Math.max(30, Math.min(220, score));
  const coinsGain = Math.max(15, Math.round(score * 0.55));

  return (
    <div className="space-y-3">
      <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-extrabold text-sky-900">
          {cop.name[language]}: “{cop.phrases[2][language]}”
        </span>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200">
        <canvas ref={canvasRef} width={520} height={190} className="w-full h-auto block" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums">
          <span>{language === 'ar' ? 'النقاط' : 'Score'}: {score}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'ar' ? 'الوقت' : 'Time'}: {timeLeft}s</span>
        </div>

        <div className="flex items-center gap-2">
          {running ? (
            <>
              <button
                type="button"
                onClick={() => setLane((l) => (l > 0 ? ((l - 1) as 0 | 1 | 2) : 0))}
                className="min-h-[48px] px-5 rounded-xl bg-slate-900 text-white font-extrabold text-sm"
              >
                {language === 'ar' ? 'يسار ◀' : '◀ Left'}
              </button>
              <button
                type="button"
                onClick={() => setLane((l) => (l < 2 ? ((l + 1) as 0 | 1 | 2) : 2))}
                className="min-h-[48px] px-5 rounded-xl bg-slate-900 text-white font-extrabold text-sm"
              >
                {language === 'ar' ? '▶ يمين' : 'Right ▶'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={startDrive}
              className="min-h-[44px] px-4 rounded-xl bg-[#164E9F] text-white text-xs sm:text-sm font-extrabold"
            >
              {done ? (language === 'ar' ? 'قيادة جديدة' : 'Drive Again') : (language === 'ar' ? 'شغّل السيارة' : 'Start Drive')}
            </button>
          )}
          {done && !claimed && (
            <button
              type="button"
              onClick={() => {
                setClaimed(true);
                onFinish({
                  activityId: 'drive',
                  tndEarned: tndGain,
                  coinsEarned: coinsGain,
                  summary: language === 'ar' ? 'رحلة بالسيارة بين المدن' : 'Tunisia Road Trip',
                  driveScore: score,
                });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
            >
              +{tndGain} TND · +{coinsGain} Coins
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- 3. SOUK BUY & SELL TRADING ---------- */
const SoukMarketActivity: React.FC<{
  language: Language;
  muted: boolean;
  sfxVolume: number;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, sfxVolume, onFinish }) => {
  const CITIES = useMemo(
    () => [
      { id: 'tunis', name: { ar: 'سوق العطارين · تونس', fr: 'Souk Tunis', en: 'Tunis Medina' }, mult: 1.0 },
      { id: 'sfax', name: { ar: 'سوق باب الديوان · صفاقس', fr: 'Souk Sfax', en: 'Sfax Souk' }, mult: 1.25 },
      { id: 'gafsa', name: { ar: 'سوق قفصة', fr: 'Souk Gafsa', en: 'Gafsa Souk' }, mult: 0.85 },
      { id: 'djerba', name: { ar: 'حومة السوق · جربة', fr: 'Houmt Souk Djerba', en: 'Djerba Souk' }, mult: 1.35 },
    ],
    []
  );

  const [cityIdx, setCityIdx] = useState(0);
  const [bagCash, setBagCash] = useState(140);
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [discountActive, setDiscountActive] = useState(false);
  const [turnsLeft, setTurnsLeft] = useState(5);
  const [claimed, setClaimed] = useState(false);
  const [merchantLine, setMerchantLine] = useState(() => pickCharacterLine('merchant'));

  const merchant = INTERACTIVE_CHARACTERS.merchant;

  const prices = useMemo(() => {
    const city = CITIES[cityIdx];
    const map: Record<string, number> = {};
    SOUK_GOODS.forEach((g, idx) => {
      const wave = 0.82 + ((cityIdx * 3 + idx) % 4) * 0.14;
      const raw = Math.round(g.basePrice * city.mult * wave * (discountActive ? 0.85 : 1));
      map[g.id] = Math.max(8, raw);
    });
    return map;
  }, [CITIES, cityIdx, discountActive]);

  const buyGood = (id: string) => {
    if (turnsLeft <= 0) return;
    const p = prices[id];
    if (bagCash < p) return;
    if (!muted) sound.buy();
    setBagCash((c) => c - p);
    setInventory((inv) => ({ ...inv, [id]: (inv[id] || 0) + 1 }));
    setDiscountActive(false);
  };

  const sellGood = (id: string) => {
    const qty = inventory[id] || 0;
    if (qty <= 0) return;
    if (!muted) sound.coin();
    setBagCash((c) => c + prices[id]);
    setInventory((inv) => ({ ...inv, [id]: qty - 1 }));
  };

  const travelNext = () => {
    if (turnsLeft <= 0) return;
    sound.click();
    setCityIdx((i) => (i + 1) % CITIES.length);
    setTurnsLeft((t) => t - 1);
    setDiscountActive(false);
    setMerchantLine(pickCharacterLine('merchant'));
  };

  const profit = Math.max(25, bagCash - 100);

  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-amber-900">
            {merchant.name[language]} · {CITIES[cityIdx].name[language]}
          </p>
          <p className="text-xs sm:text-sm font-bold text-slate-800">“{merchantLine[language]}”</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={discountActive || turnsLeft <= 0}
            onClick={() => {
              sound.click();
              setDiscountActive(true);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-extrabold"
          >
            {language === 'ar' ? 'ساوم -15%' : 'Bargain -15%'}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums">
        <span>{language === 'ar' ? 'محفظة السوق' : 'Souk Purse'}: {bagCash} TND</span>
        <span>{language === 'ar' ? 'التنقلات المتبقية' : 'Travels Left'}: {turnsLeft}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {SOUK_GOODS.map((g) => {
          const owned = inventory[g.id] || 0;
          const p = prices[g.id];
          return (
            <div
              key={g.id}
              className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{g.name[language]}</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {p} TND · {language === 'ar' ? 'معك' : 'Bag'}: {owned}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={bagCash < p || turnsLeft <= 0}
                  onClick={() => buyGood(g.id)}
                  className="min-h-[38px] px-3 rounded-lg bg-[#164E9F] disabled:opacity-40 text-white text-xs font-bold"
                >
                  {language === 'ar' ? 'شراء' : 'Buy'}
                </button>
                <button
                  type="button"
                  disabled={owned <= 0}
                  onClick={() => sellGood(g.id)}
                  className="min-h-[38px] px-3 rounded-lg bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
                >
                  {language === 'ar' ? 'بيع' : 'Sell'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={turnsLeft <= 0}
          onClick={travelNext}
          className="min-h-[44px] px-4 rounded-xl bg-slate-900 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold"
        >
          {language === 'ar' ? 'سافر لسوق آخر' : 'Travel to Next City Market'}
        </button>

        {!claimed && (
          <button
            type="button"
            onClick={() => {
              setClaimed(true);
              onFinish({
                activityId: 'souk',
                tndEarned: profit,
                coinsEarned: Math.max(20, Math.round(profit * 0.5)),
                summary: language === 'ar' ? 'تجارة السوق التونسي' : 'Souk Trading Profit',
              });
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
          >
            {language === 'ar' ? 'أغلق الحساب واستلم' : 'Cash Out'} +{profit} TND
          </button>
        )}
      </div>
    </div>
  );
};

/* ---------- 4. BIZERTE & MAHDIA FISHING HARBOR ---------- */
const SeaFishingActivity: React.FC<{
  language: Language;
  muted: boolean;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, onFinish }) => {
  const FISH_TYPES = useMemo(
    () => [
      { id: 'dorade', name: { ar: 'حوت وراطة', fr: 'Dorade Royale', en: 'Sea Bream' }, val: 25, emoji: '🐟' },
      { id: 'rouget', name: { ar: 'تريليا بنزرت', fr: 'Rouget', en: 'Red Mullet' }, val: 35, emoji: '🐠' },
      { id: 'tuna', name: { ar: 'تن المهدية', fr: 'Thon Rouge', en: 'Mediterranean Tuna' }, val: 55, emoji: '🐡' },
      { id: 'octopus', name: { ar: 'قرنيط قرقنة', fr: 'Poulpe Kerkennah', en: 'Kerkennah Octopus' }, val: 70, emoji: '🐙' },
    ],
    []
  );

  const [castsLeft, setCastsLeft] = useState(6);
  const [cursor, setCursor] = useState(50);
  const [catchTotal, setCatchTotal] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [lastMsg, setLastMsg] = useState('');
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (castsLeft <= 0) return;
    const tmr = window.setInterval(() => {
      setCursor((c) => {
        const next = (c + 6) % 100;
        return next;
      });
    }, 55);
    return () => window.clearInterval(tmr);
  }, [castsLeft]);

  const castNet = () => {
    if (castsLeft <= 0) return;
    if (!muted) sound.fishingCast();
    setCastsLeft((n) => n - 1);
    const accuracy = Math.abs(cursor - 50);
    if (accuracy <= 22) {
      const fish =
        accuracy <= 7
          ? FISH_TYPES[3]
          : accuracy <= 13
          ? FISH_TYPES[2]
          : FISH_TYPES[Math.floor(Math.random() * 2)];
      if (!muted) sound.fishingCatch();
      setCatchTotal((t) => t + fish.val);
      setCaughtCount((c) => c + 1);
      setLastMsg(`${fish.emoji} ${fish.name[language]} (+${fish.val} TND)`);
    } else {
      setLastMsg(language === 'ar' ? 'الموجة هربت بالحوتة! حاول في الوسط' : 'Missed! Aim near the center wave.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#0369A1] text-white space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold tabular-nums">
          <span>{language === 'ar' ? 'الرميات المتبقية' : 'Casts Left'}: {castsLeft}</span>
          <span>{language === 'ar' ? 'صيد الميناء' : 'Catch Value'}: {catchTotal} TND</span>
        </div>

        {/* Timing Meter */}
        <div className="relative h-9 rounded-xl bg-slate-900/70 border border-white/20 overflow-hidden">
          <div className="absolute inset-y-0 left-[30%] right-[30%] bg-emerald-500/35 border-x border-emerald-300" />
          <div
            className="absolute top-1 bottom-1 w-3 rounded-md bg-amber-400 shadow"
            style={{ left: `calc(${cursor}% - 6px)` }}
          />
        </div>

        {lastMsg && <p className="text-xs sm:text-sm font-bold text-amber-200">{lastMsg}</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={castsLeft <= 0}
          onClick={castNet}
          className="min-h-[48px] px-5 rounded-xl bg-[#164E9F] disabled:opacity-40 text-white text-sm font-extrabold"
        >
          {language === 'ar' ? 'ارمي الصنارة الآن' : 'Cast Fishing Line'}
        </button>

        {!claimed && catchTotal > 0 && (
          <button
            type="button"
            onClick={() => {
              setClaimed(true);
              onFinish({
                activityId: 'fishing',
                tndEarned: catchTotal,
                coinsEarned: Math.max(20, caughtCount * 15),
                summary: language === 'ar' ? 'بيع الأسماك الطازجة' : 'Harbor Fish Sale',
                fishCaught: caughtCount,
              });
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
          >
            {language === 'ar' ? 'بيع في الميناء' : 'Sell Catch'} (+{catchTotal} TND)
          </button>
        )}
      </div>
    </div>
  );
};

/* ---------- 5. TUNISIAN CAFE & CUISINE COUNTER ---------- */
const TunisianCafeActivity: React.FC<{
  language: Language;
  muted: boolean;
  sfxVolume: number;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, sfxVolume, onFinish }) => {
  const MENU = useMemo(
    () => [
      { id: 'coffee', label: { ar: 'قهوة عربي', fr: 'Café Arabe', en: 'Arabic Coffee' }, icon: '☕' },
      { id: 'capucin', label: { ar: 'كابوسان', fr: 'Capucin', en: 'Capucin' }, icon: '🥛' },
      { id: 'tea', label: { ar: 'تاي بالنعناع', fr: 'Thé Menthe', en: 'Mint Tea' }, icon: '🍵' },
      { id: 'brik', label: { ar: 'بريك بالتن', fr: 'Brik au Thon', en: 'Tuna Brik' }, icon: '🥟' },
    ],
    []
  );

  const [orderIdx, setOrderIdx] = useState(0);
  const [served, setServed] = useState(0);
  const [targetId, setTargetId] = useState('capucin');
  const [claimed, setClaimed] = useState(false);

  const chef = INTERACTIVE_CHARACTERS.cafe;

  const serveItem = (id: string) => {
    if (orderIdx >= 6) return;
    if (id === targetId) {
      if (!muted) sound.teaPour();
      setServed((s) => s + 1);
    } else if (!muted) {
      sound.grumble();
    }
    const next = orderIdx + 1;
    setOrderIdx(next);
    setTargetId(MENU[Math.floor(Math.random() * MENU.length)].id);
  };

  const tndGain = Math.max(25, served * 28);

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-sky-900">{chef.name[language]}</p>
          <p className="text-sm font-bold text-slate-900">“{chef.phrases[0][language]}”</p>
        </div>
      </div>

      {orderIdx < 6 ? (
        <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 tabular-nums">
            <span>{language === 'ar' ? 'طلب رقم' : 'Order'} {orderIdx + 1}/6</span>
            <span>{language === 'ar' ? 'ناجح' : 'Served'}: {served}</span>
          </div>
          <p className="text-base sm:text-lg font-extrabold">
            {language === 'ar' ? 'الزبون يطلب:' : 'Customer wants:'}{' '}
            <span className="text-amber-300">
              {MENU.find((m) => m.id === targetId)?.icon} {MENU.find((m) => m.id === targetId)?.label[language]}
            </span>
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MENU.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => serveItem(m.id)}
                className="min-h-[54px] p-2.5 rounded-xl bg-slate-800 hover:bg-[#164E9F] border border-white/15 text-xs sm:text-sm font-extrabold flex flex-col items-center justify-center gap-1"
              >
                <span className="text-lg">{m.icon}</span>
                <span>{m.label[language]}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-extrabold text-emerald-900">
            {language === 'ar' ? `أكملت خدمة ${served}/6 طلبات بنجاح!` : `Served ${served}/6 orders!`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOrderIdx(0);
                setServed(0);
                setClaimed(false);
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 text-xs font-bold"
            >
              {language === 'ar' ? 'إعادة' : 'Again'}
            </button>
            {!claimed && (
              <button
                type="button"
                onClick={() => {
                  setClaimed(true);
                  onFinish({
                    activityId: 'cafe',
                    tndEarned: tndGain,
                    coinsEarned: Math.max(20, served * 12),
                    summary: language === 'ar' ? 'إكرامية القهوة التونسية' : 'Tunisian Café Shift',
                  });
                }}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
              >
                +{tndGain} TND
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- 6. TUNISIAN PENALTY SHOOTOUT CHALLENGE ---------- */
const PenaltyShootoutActivity: React.FC<{
  language: Language;
  muted: boolean;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, onFinish }) => {
  const [kicksTaken, setKicksTaken] = useState(0);
  const [goals, setGoals] = useState(0);
  const [keeperZone, setKeeperZone] = useState<number | null>(null);
  const [shotZone, setShotZone] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [claimed, setClaimed] = useState(false);

  const shoot = (zone: number) => {
    if (kicksTaken >= 5) return;
    const dive = Math.floor(Math.random() * 6);
    setShotZone(zone);
    setKeeperZone(dive);
    setKicksTaken((k) => k + 1);
    if (dive !== zone) {
      if (!muted) sound.kickGoal();
      setGoals((g) => g + 1);
      setFeedback(language === 'ar' ? 'هدف رائع في الشباك!' : language === 'fr' ? 'BUUUUT !' : 'GOOOAL!');
    } else {
      if (!muted) sound.kickSave();
      setFeedback(language === 'ar' ? 'الحارس صدّ الكرة!' : language === 'fr' ? 'Arrêt du gardien !' : 'Keeper saved it!');
    }
  };

  const tndGain = Math.max(30, goals * 45);
  const coinsGain = Math.max(20, goals * 18);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
        <span>{language === 'ar' ? 'الضربات' : 'Kicks'}: {kicksTaken}/5</span>
        <span>{language === 'ar' ? 'الأهداف' : 'Goals'}: {goals}</span>
      </div>

      {/* Football Goal Grid (6 target zones) */}
      <div className="p-4 rounded-2xl bg-emerald-800 border-4 border-white shadow-inner space-y-2">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 5].map((z) => {
            const isShot = shotZone === z;
            const isKeeper = keeperZone === z;
            return (
              <button
                key={z}
                type="button"
                disabled={kicksTaken >= 5}
                onClick={() => shoot(z)}
                className={`min-h-[60px] rounded-xl border border-white/30 text-sm font-extrabold flex items-center justify-center transition-transform active:scale-95 ${
                  isShot && !isKeeper
                    ? 'bg-amber-400 text-slate-950'
                    : isKeeper
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-900/60 hover:bg-emerald-700 text-white'
                }`}
              >
                {isShot && isKeeper ? '🧤⚽' : isShot ? '⚽' : isKeeper ? '🧤' : (language === 'ar' ? 'سجّل هنا' : 'Shoot')}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && <p className="text-sm font-extrabold text-[#164E9F]">{feedback}</p>}

      {kicksTaken >= 5 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setKicksTaken(0);
              setGoals(0);
              setShotZone(null);
              setKeeperZone(null);
              setFeedback('');
              setClaimed(false);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-slate-200 text-slate-900 text-xs font-extrabold"
          >
            {language === 'ar' ? 'سلسلة جديدة' : 'New Shootout'}
          </button>
          {!claimed && (
            <button
              type="button"
              onClick={() => {
                setClaimed(true);
                onFinish({
                  activityId: 'football',
                  tndEarned: tndGain,
                  coinsEarned: coinsGain,
                  diamondsEarned: goals >= 4 ? 1 : 0,
                  summary: language === 'ar' ? `تحدي ضربات الجزاء (${goals}/5)` : `Penalty Challenge (${goals}/5)`,
                  goalsScored: goals,
                });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
            >
              +{tndGain} TND · +{coinsGain} Coins
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- 7. TUNISIAN CULTURE & CITIES QUIZ ---------- */
const TunisiaTriviaActivity: React.FC<{
  language: Language;
  muted: boolean;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, onFinish }) => {
  const [questions] = useState(() =>
    [...TUNISIAN_TRIVIA_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 5)
  );
  const [qIdx, setQIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [claimed, setClaimed] = useState(false);

  const curr = questions[qIdx];
  const finished = qIdx >= questions.length;

  const choose = (optIdx: number) => {
    if (picked !== null || finished) return;
    setPicked(optIdx);
    if (optIdx === curr.correctIndex) {
      if (!muted) sound.coin();
      setCorrect((c) => c + 1);
    } else if (!muted) {
      sound.grumble();
    }
    window.setTimeout(() => {
      setPicked(null);
      setQIdx((i) => i + 1);
    }, 700);
  };

  const tndGain = Math.max(25, correct * 40);

  return (
    <div className="space-y-4">
      {!finished ? (
        <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 tabular-nums">
            <span>{curr.city[language]}</span>
            <span>{qIdx + 1}/{questions.length} · ✓ {correct}</span>
          </div>
          <p className="text-sm sm:text-base font-extrabold leading-relaxed">{curr.question[language]}</p>
          <div className="space-y-2">
            {curr.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={picked !== null}
                onClick={() => choose(idx)}
                className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-start text-xs sm:text-sm font-bold transition-colors ${
                  picked === null
                    ? 'bg-slate-800 hover:bg-[#164E9F] border-white/15'
                    : idx === curr.correctIndex
                    ? 'bg-emerald-600 border-emerald-400'
                    : picked === idx
                    ? 'bg-rose-600 border-rose-400'
                    : 'bg-slate-800/50 border-white/10'
                }`}
              >
                {opt[language]}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-extrabold text-emerald-900">
            {language === 'ar'
              ? `أجبت عن ${correct}/5 أسئلة بنجاح!`
              : `Quiz Score: ${correct}/5 correct!`}
          </p>
          {!claimed && (
            <button
              type="button"
              onClick={() => {
                setClaimed(true);
                onFinish({
                  activityId: 'trivia',
                  tndEarned: tndGain,
                  coinsEarned: Math.max(20, correct * 15),
                  summary: language === 'ar' ? `مسابقة تونس (${correct}/5)` : `Tunisia Trivia (${correct}/5)`,
                  triviaCorrect: correct,
                });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
            >
              +{tndGain} TND
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- 8. CARTHAGE & SAHARA HIDDEN TREASURE HUNT ---------- */
const TreasureHuntActivity: React.FC<{
  language: Language;
  muted: boolean;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, onFinish }) => {
  const [chests, setChests] = useState<number[]>(() => {
    const set = new Set<number>();
    while (set.size < 3) set.add(Math.floor(Math.random() * 16));
    return Array.from(set);
  });
  const [dug, setDug] = useState<number[]>([]);
  const [shovels, setShovels] = useState(7);
  const [claimed, setClaimed] = useState(false);

  const foundCount = dug.filter((cell) => chests.includes(cell)).length;
  const finished = shovels <= 0 || foundCount === chests.length;

  const digTile = (idx: number) => {
    if (finished || dug.includes(idx)) return;
    const isHit = chests.includes(idx);
    if (!muted) {
      if (isHit) sound.treasureFound();
      else sound.treasureDig();
    }
    setDug((prev) => [...prev, idx]);
    setShovels((s) => s - 1);
  };

  const resetHunt = () => {
    const set = new Set<number>();
    while (set.size < 3) set.add(Math.floor(Math.random() * 16));
    setChests(Array.from(set));
    setDug([]);
    setShovels(7);
    setClaimed(false);
  };

  const closestHint = (idx: number) => {
    const r1 = Math.floor(idx / 4);
    const c1 = idx % 4;
    let minD = 99;
    chests.forEach((ch) => {
      if (dug.includes(ch)) return;
      const d = Math.abs(r1 - Math.floor(ch / 4)) + Math.abs(c1 - (ch % 4));
      if (d < minD) minD = d;
    });
    if (minD <= 1) return language === 'ar' ? 'سخون!' : 'Hot!';
    if (minD === 2) return language === 'ar' ? 'دافئ' : 'Warm';
    return '·';
  };

  const tndGain = Math.max(25, foundCount * 65);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
        <span>{language === 'ar' ? 'المعاول المتبقية' : 'Shovels Left'}: {shovels}</span>
        <span>{language === 'ar' ? 'الكنوز المكتشفة' : 'Chests Found'}: {foundCount}/3</span>
      </div>

      <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
        {Array.from({ length: 16 }, (_, idx) => {
          const isDug = dug.includes(idx);
          const hasChest = chests.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={isDug || finished}
              onClick={() => digTile(idx)}
              className={`min-h-[58px] rounded-xl border text-xs font-extrabold flex flex-col items-center justify-center transition-all ${
                !isDug
                  ? 'bg-amber-200 hover:bg-amber-300 border-amber-400 text-amber-900'
                  : hasChest
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-slate-200 border-slate-300 text-slate-600'
              }`}
            >
              {!isDug ? (
                <Shovel className="w-4 h-4" />
              ) : hasChest ? (
                <>
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span>+65</span>
                </>
              ) : (
                <span>{closestHint(idx)}</span>
              )}
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetHunt}
            className="min-h-[44px] px-4 rounded-xl bg-slate-200 text-slate-900 text-xs font-extrabold"
          >
            {language === 'ar' ? 'خريطة جديدة' : 'New Dig Site'}
          </button>
          {!claimed && (
            <button
              type="button"
              onClick={() => {
                setClaimed(true);
                onFinish({
                  activityId: 'treasure',
                  tndEarned: tndGain,
                  coinsEarned: Math.max(20, foundCount * 22),
                  diamondsEarned: foundCount === 3 ? 1 : 0,
                  summary: language === 'ar' ? `كنوز قرطاج (${foundCount}/3)` : `Carthage Treasure (${foundCount}/3)`,
                  treasuresFound: foundCount,
                });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold"
            >
              +{tndGain} TND
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- 9. TRADITIONAL TUNISIAN MANCALA (المنقلة التونسية) ---------- */
function sowMancalaMove(
  board: number[],
  pitIdx: number,
  side: 'player' | 'ai'
): { nextBoard: number[]; nextTurn: 'player' | 'ai'; extraTurn: boolean; captured: number; gameOver: boolean } {
  const next = [...board];
  let seeds = next[pitIdx];
  next[pitIdx] = 0;

  const ownStore = side === 'player' ? 6 : 13;
  const oppStore = side === 'player' ? 13 : 6;
  let pos = pitIdx;

  while (seeds > 0) {
    pos = (pos + 1) % 14;
    if (pos === oppStore) continue;
    next[pos] += 1;
    seeds -= 1;
  }

  const extraTurn = pos === ownStore;
  let captured = 0;

  if (!extraTurn && next[pos] === 1) {
    const isOwnPit = side === 'player' ? pos >= 0 && pos <= 5 : pos >= 7 && pos <= 12;
    const oppPit = 12 - pos;
    if (isOwnPit && next[oppPit] > 0) {
      captured = next[oppPit] + next[pos];
      next[ownStore] += captured;
      next[pos] = 0;
      next[oppPit] = 0;
    }
  }

  const playerEmpty = next.slice(0, 6).every((s) => s === 0);
  const aiEmpty = next.slice(7, 13).every((s) => s === 0);
  let gameOver = false;

  if (playerEmpty || aiEmpty) {
    gameOver = true;
    for (let i = 0; i <= 5; i += 1) {
      next[6] += next[i];
      next[i] = 0;
    }
    for (let i = 7; i <= 12; i += 1) {
      next[13] += next[i];
      next[i] = 0;
    }
  }

  const nextTurn: 'player' | 'ai' = extraTurn ? side : side === 'player' ? 'ai' : 'player';
  return { nextBoard: next, nextTurn, extraTurn, captured, gameOver };
}

const INITIAL_MANCALA = () => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];

const MancalaActivity: React.FC<{
  language: Language;
  muted: boolean;
  onFinish: (payload: ActivityRewardPayload) => void;
}> = ({ language, muted, onFinish }) => {
  const [board, setBoard] = useState<number[]>(INITIAL_MANCALA);
  const [turn, setTurn] = useState<'player' | 'ai'>('player');
  const [gameOver, setGameOver] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>(
    language === 'ar'
      ? 'دورك! اختر حفرة من الصف السفلي'
      : language === 'fr'
      ? 'À vous ! Choisissez un trou de votre rangée'
      : 'Your turn! Pick a pit from the bottom row'
  );

  const playerScore = board[6];
  const aiScore = board[13];

  const handlePlayerMove = (pitIdx: number) => {
    if (gameOver || turn !== 'player' || board[pitIdx] <= 0) return;
    if (!muted) sound.click();
    const res = sowMancalaMove(board, pitIdx, 'player');
    setBoard(res.nextBoard);
    if (res.captured > 0 && !muted) sound.coin();
    if (res.gameOver) {
      setGameOver(true);
      const won = res.nextBoard[6] >= res.nextBoard[13];
      setStatusMsg(
        won
          ? language === 'ar'
            ? `فزت بالمنقلة (${res.nextBoard[6]} - ${res.nextBoard[13]})!`
            : `You won Mancala (${res.nextBoard[6]} - ${res.nextBoard[13]})!`
          : language === 'ar'
          ? `انتهت اللعبة (${res.nextBoard[6]} - ${res.nextBoard[13]})`
          : `Match finished (${res.nextBoard[6]} - ${res.nextBoard[13]})`
      );
      return;
    }
    setTurn(res.nextTurn);
    if (res.extraTurn) {
      setStatusMsg(
        language === 'ar'
          ? 'حصلت على رمية إضافية!'
          : language === 'fr'
          ? 'Rejouez ! Dernière graine dans votre grenier !'
          : 'Extra turn! Last seed landed in your store!'
      );
    } else {
      setStatusMsg(
        language === 'ar'
          ? 'دور منافس المقهى التونسي...'
          : language === 'fr'
          ? 'Tour de l’adversaire tunisien...'
          : 'Café challenger is thinking...'
      );
    }
  };

  useEffect(() => {
    if (gameOver || turn !== 'ai') return;
    const timer = window.setTimeout(() => {
      const validPits = [7, 8, 9, 10, 11, 12].filter((idx) => board[idx] > 0);
      if (validPits.length === 0) return;
      // Pick best move: prioritize extra turn or capture
      let chosen = validPits[0];
      let bestScore = -1;
      for (const idx of validPits) {
        const sim = sowMancalaMove(board, idx, 'ai');
        const gain = (sim.extraTurn ? 8 : 0) + sim.captured * 3 + (sim.nextBoard[13] - board[13]);
        if (gain > bestScore) {
          bestScore = gain;
          chosen = idx;
        }
      }
      const res = sowMancalaMove(board, chosen, 'ai');
      if (!muted) sound.click();
      setBoard(res.nextBoard);
      if (res.gameOver) {
        setGameOver(true);
        const won = res.nextBoard[6] >= res.nextBoard[13];
        setStatusMsg(
          won
            ? language === 'ar'
              ? `فزت بالمنقلة (${res.nextBoard[6]} - ${res.nextBoard[13]})!`
              : `You won Mancala (${res.nextBoard[6]} - ${res.nextBoard[13]})!`
            : language === 'ar'
            ? `انتهت اللعبة (${res.nextBoard[6]} - ${res.nextBoard[13]})`
            : `Match finished (${res.nextBoard[6]} - ${res.nextBoard[13]})`
        );
        return;
      }
      setTurn(res.nextTurn);
      if (res.nextTurn === 'player') {
        setStatusMsg(
          language === 'ar'
            ? 'دورك الآن!'
            : language === 'fr'
            ? 'À vous de jouer !'
            : 'Your turn!'
        );
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [board, gameOver, language, muted, turn]);

  const resetMancala = () => {
    setBoard(INITIAL_MANCALA());
    setTurn('player');
    setGameOver(false);
    setClaimed(false);
    setStatusMsg(
      language === 'ar'
        ? 'دورك! اختر حفرة من الصف السفلي'
        : language === 'fr'
        ? 'À vous ! Choisissez un trou de votre rangée'
        : 'Your turn! Pick a pit from the bottom row'
    );
  };

  const didWin = playerScore >= aiScore;
  const tndGain = gameOver ? (didWin ? 140 : 45) : Math.max(30, playerScore * 4);
  const coinsGain = gameOver ? (didWin ? 85 : 30) : 25;

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-amber-950 text-amber-50 border border-amber-700/60 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-amber-300">
            {language === 'ar'
              ? 'المنقلة التونسية الأصيلة'
              : language === 'fr'
              ? 'Mancala Traditionnel Tunisien'
              : 'Traditional Tunisian Mancala'}
          </p>
          <p className="text-xs sm:text-sm font-bold">{statusMsg}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-extrabold tabular-nums">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-700/80 text-white">
            {language === 'ar' ? 'أنت' : 'You'}: {playerScore}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-rose-700/80 text-white">
            {language === 'ar' ? 'المنافس' : 'AI'}: {aiScore}
          </span>
        </div>
      </div>

      {/* Carved Olive-Wood Mancala Board */}
      <div className="p-3 sm:p-4 rounded-3xl bg-gradient-to-b from-[#78350F] to-[#451A03] border-4 border-[#B45309] shadow-xl">
        <div className="grid grid-cols-8 gap-1.5 sm:gap-2 items-stretch">
          {/* Opponent Store (index 13) */}
          <div className="row-span-2 rounded-2xl bg-[#271104] border border-amber-500/30 flex flex-col items-center justify-center p-2 text-amber-200">
            <span className="text-[10px] font-bold uppercase opacity-75">AI</span>
            <span className="text-xl sm:text-2xl font-black tabular-nums">{aiScore}</span>
          </div>

          {/* Top Row: Opponent pits 12 -> 7 */}
          {[12, 11, 10, 9, 8, 7].map((pitIdx) => (
            <div
              key={pitIdx}
              className="min-h-[60px] rounded-2xl bg-[#291306] border border-amber-700/40 flex flex-col items-center justify-center text-amber-100"
            >
              <span className="text-base sm:text-lg font-black tabular-nums">{board[pitIdx]}</span>
              <div className="flex flex-wrap justify-center gap-0.5 max-w-[36px] mt-0.5">
                {Array.from({ length: Math.min(board[pitIdx], 6) }).map((_, si) => (
                  <span key={si} className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                ))}
              </div>
            </div>
          ))}

          {/* Player Store (index 6) */}
          <div className="row-span-2 rounded-2xl bg-[#1C2A1A] border border-emerald-400/40 flex flex-col items-center justify-center p-2 text-emerald-200">
            <span className="text-[10px] font-bold uppercase opacity-80">
              {language === 'ar' ? 'لك' : 'You'}
            </span>
            <span className="text-xl sm:text-2xl font-black tabular-nums">{playerScore}</span>
          </div>

          {/* Bottom Row: Player pits 0 -> 5 */}
          {[0, 1, 2, 3, 4, 5].map((pitIdx) => {
            const clickable = !gameOver && turn === 'player' && board[pitIdx] > 0;
            return (
              <button
                key={pitIdx}
                type="button"
                disabled={!clickable}
                onClick={() => handlePlayerMove(pitIdx)}
                className={`min-h-[64px] rounded-2xl border flex flex-col items-center justify-center transition-all ${
                  clickable
                    ? 'bg-[#3F1D0B] hover:bg-[#5C2B10] border-amber-400 text-amber-100 active:scale-95 cursor-pointer shadow'
                    : 'bg-[#291306] border-amber-800/40 text-amber-300/50 cursor-default'
                }`}
              >
                <span className="text-base sm:text-lg font-black tabular-nums">{board[pitIdx]}</span>
                <div className="flex flex-wrap justify-center gap-0.5 max-w-[36px] mt-0.5">
                  {Array.from({ length: Math.min(board[pitIdx], 6) }).map((_, si) => (
                    <span key={si} className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={resetMancala}
          className="min-h-[44px] px-4 rounded-xl bg-slate-200 text-slate-900 text-xs font-extrabold"
        >
          {language === 'ar' ? 'مباراة منقلة جديدة' : 'New Mancala Game'}
        </button>

        {gameOver && !claimed && (
          <button
            type="button"
            onClick={() => {
              setClaimed(true);
              onFinish({
                activityId: 'mancala',
                tndEarned: tndGain,
                coinsEarned: coinsGain,
                diamondsEarned: didWin ? 1 : 0,
                summary:
                  language === 'ar'
                    ? `المنقلة التونسية (${playerScore}-${aiScore})`
                    : `Tunisian Mancala (${playerScore}-${aiScore})`,
              });
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
          >
            <Gem className="w-4 h-4 text-sky-200" />
            <span>
              +{tndGain} TND · +{coinsGain} Coins{didWin ? ' · +1 💎' : ''}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
