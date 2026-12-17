import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Copy,
  Crown,
  Gift,
  Plus,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { COUNTRY_OPTIONS, PLAYER_TITLES } from '../data/rewardsData';
import { TOKEN_META, TRANSLATIONS } from '../data/translations';
import {
  CountryCode,
  Language,
  PlayerProfile,
  PlayerProgression,
  PlayerTitleId,
  SocialStateResponse,
  TokenId,
} from '../types/game';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

interface ProfilesModalProps {
  open: boolean;
  profiles: PlayerProfile[];
  language: Language;
  progression?: PlayerProgression | null;
  socialState?: SocialStateResponse | null;
  onClose: () => void;
  onCreateProfile: (name: string, token: TokenId) => void;
  onDeleteProfile: (id: string) => void;
  onUpdateAccount?: (patch: {
    name?: string;
    token?: TokenId;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
  }) => Promise<void>;
  onAddFriend?: (query: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenSocialHub?: () => void;
}

const ALL_TOKENS: TokenId[] = ['carthage', 'chechia', 'fennec', 'falcon', 'nomad', 'artist'];

export const ProfilesModal: React.FC<ProfilesModalProps> = ({
  open,
  profiles,
  language,
  progression,
  socialState,
  onClose,
  onCreateProfile,
  onDeleteProfile,
  onUpdateAccount,
  onAddFriend,
  onOpenSocialHub,
}) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const isFr = language === 'fr';

  const [name, setName] = useState('');
  const [token, setToken] = useState<TokenId>('chechia');
  const [accountName, setAccountName] = useState(progression?.name || profiles[0]?.name || 'Hannibal');
  const [accountCountry, setAccountCountry] = useState<CountryCode>(progression?.country || 'TN');
  const [accountToken, setAccountToken] = useState<TokenId>(progression?.token || 'carthage');
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    if (progression) {
      setAccountName(progression.name);
      setAccountCountry(progression.country || 'TN');
      setAccountToken(progression.token || 'carthage');
    }
  }, [progression]);

  if (!open) return null;

  const handleAddLocalProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed, token);
    setName('');
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateAccount) return;
    setSavingAccount(true);
    await onUpdateAccount({
      name: accountName.trim() || 'Hannibal',
      token: accountToken,
      country: accountCountry,
    });
    sound.coin();
    setSavingAccount(false);
    setStatusMsg(isAr ? 'تم حفظ الحساب!' : isFr ? 'Compte enregistré !' : 'Account saved!');
    window.setTimeout(() => setStatusMsg(null), 2000);
  };

  const unlockedTitleSet = new Set<PlayerTitleId>(progression?.unlockedTitles || ['rookie']);
  const equippedTitle: PlayerTitleId = progression?.equippedTitle || 'rookie';
  const titleMeta = PLAYER_TITLES[equippedTitle] || PLAYER_TITLES.rookie;
  const countryFlag =
    COUNTRY_OPTIONS.find((c) => c.code === (progression?.country || accountCountry))?.flag || '🇹🇳';

  const wins = progression?.wins ?? 0;
  const losses = progression?.losses ?? Math.max(0, (progression?.gamesPlayed ?? 0) - wins);
  const gamesPlayed = progression?.gamesPlayed ?? 0;
  const winRate = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0;
  const unlockedAchCount = (progression?.achievements || []).filter((a) => Boolean(a.unlockedAt)).length;
  const totalAchCount = (progression?.achievements || []).length;
  const xpProgressPct = progression ? Math.min(100, Math.round((progression.xp % 200) / 2)) : 0;
  const pendingSocial =
    (socialState?.incomingGifts.filter((g) => !g.claimed).length || 0) +
    (socialState?.incomingChallenges.filter((c) => c.status === 'pending').length || 0);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden" />

        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#C58B2A]" />
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              {isAr ? 'حساب اللاعب والألقاب والإحصائيات' : isFr ? 'Compte Joueur, Titres & Profils' : 'Player Account, Titles & Stats'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {statusMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-extrabold text-emerald-800 text-center">
              {statusMsg}
            </div>
          )}

          {/* Persistent Online Player Account Card */}
          {progression && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-[#0F172A] to-[#1E3A8A] text-white space-y-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <TokenAvatar token={accountToken} size="lg" language={language} active />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-base">{countryFlag}</span>
                      <h4 className="font-display text-lg font-extrabold truncate">
                        {progression.name}
                      </h4>
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white"
                        style={{ backgroundColor: titleMeta.badgeColor }}
                      >
                        {titleMeta.name[language]}
                      </span>
                    </div>
                    <p className="text-xs text-blue-200 tabular-nums mt-0.5">
                      Lv.{progression.level} · {progression.xp} XP · {unlockedAchCount}/{totalAchCount}{' '}
                      {isAr ? 'إنجازات' : isFr ? 'Succès' : 'Achievements'}
                    </p>
                    <div className="mt-1.5 w-40 h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all"
                        style={{ width: `${xpProgressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {progression.friendCode && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(progression.friendCode || '').catch(() => {});
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-extrabold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{progression.friendCode}</span>
                    </button>
                  )}
                  {onOpenSocialHub && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSocialHub();
                      }}
                      className="min-h-[36px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>
                        {isAr ? 'الأصدقاء والهدايا' : 'Friends & Gifts'}
                        {pendingSocial > 0 ? ` (${pendingSocial})` : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Career Statistics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-2xl bg-white/10">
                  <span className="text-[10px] text-blue-200 block">
                    {isAr ? 'الانتصارات / الخسائر' : isFr ? 'Victoires / Défaites' : 'Wins / Losses'}
                  </span>
                  <span className="text-sm font-black tabular-nums">
                    {wins}W / {losses}L ({winRate}%)
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/10">
                  <span className="text-[10px] text-blue-200 block">
                    {isAr ? 'إجمالي الأموال المكتسبة' : isFr ? 'Argent Total Gagné' : 'Total Money Earned'}
                  </span>
                  <span className="text-sm font-black text-amber-300 tabular-nums">
                    {progression.totalMoneyEarned || 0} {t.tnd}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/10">
                  <span className="text-[10px] text-blue-200 block">
                    {isAr ? 'أعلى ثروة' : isFr ? 'Patrimoine Max' : 'Best Net Worth'}
                  </span>
                  <span className="text-sm font-black tabular-nums">
                    {progression.highestNetWorth} {t.tnd}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/10">
                  <span className="text-[10px] text-blue-200 block">
                    {isAr ? 'الرصيد' : isFr ? 'Solde' : 'Wallet'}
                  </span>
                  <span className="text-sm font-black text-amber-200 tabular-nums inline-flex items-center gap-1 justify-center">
                    <Coins className="w-3.5 h-3.5" />
                    {progression.coins} · {progression.diamonds}💎
                  </span>
                </div>
              </div>

              {/* Edit Identity Form */}
              {onUpdateAccount && (
                <form onSubmit={handleSaveAccount} className="pt-2 border-t border-white/15 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={accountName}
                      maxLength={18}
                      onChange={(e) => setAccountName(e.target.value)}
                      placeholder={t.playerName}
                      className="flex-1 min-w-[140px] min-h-[40px] px-3 rounded-xl bg-white text-slate-900 text-xs font-extrabold"
                    />
                    <select
                      value={accountCountry}
                      onChange={(e) => setAccountCountry(e.target.value as CountryCode)}
                      aria-label="Country"
                      className="min-h-[40px] px-2.5 rounded-xl bg-white text-slate-900 text-xs font-extrabold"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={savingAccount}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black whitespace-nowrap"
                    >
                      {isAr ? 'حفظ الحساب' : isFr ? 'Sauvegarder' : 'Save Account'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ALL_TOKENS.map((tk) => (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => setAccountToken(tk)}
                        className={`min-h-[36px] px-2 py-1 rounded-xl border flex items-center gap-1 text-[11px] font-bold ${
                          accountToken === tk
                            ? 'bg-white text-[#164E9F] border-white'
                            : 'bg-white/10 text-white/80 border-white/20'
                        }`}
                      >
                        <TokenAvatar token={tk} size="xs" language={language} />
                        <span className="hidden sm:inline">{TOKEN_META[tk].name[language]}</span>
                      </button>
                    ))}
                  </div>
                </form>
              )}

              {/* Equippable Player Titles */}
              <div className="space-y-2 pt-2 border-t border-white/15">
                <p className="text-xs font-extrabold text-amber-200 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>{isAr ? 'ألقاب اللاعب (اختر لقبك)' : isFr ? 'Titres du Joueur' : 'Player Titles'}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(PLAYER_TITLES) as PlayerTitleId[]).map((tid) => {
                    const meta = PLAYER_TITLES[tid];
                    const unlocked = unlockedTitleSet.has(tid);
                    const equipped = equippedTitle === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        disabled={!unlocked || equipped || !onUpdateAccount}
                        onClick={async () => {
                          if (!onUpdateAccount) return;
                          await onUpdateAccount({ equippedTitle: tid });
                          sound.coin();
                        }}
                        className={`p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 transition-all ${
                          equipped
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : unlocked
                            ? 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                            : 'bg-black/25 text-slate-400 border-white/10 opacity-75'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{meta.name[language]}</p>
                          <p className={`text-[10px] truncate ${equipped ? 'text-slate-800' : 'text-blue-200/80'}`}>
                            {meta.hint[language]}
                          </p>
                        </div>
                        <span className="text-[10px] font-black shrink-0 whitespace-nowrap">
                          {equipped
                            ? isAr
                              ? 'مجهّز'
                              : 'Equipped'
                            : unlocked
                            ? isAr
                              ? 'اختيار'
                              : 'Equip'
                            : '🔒'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Add Friend Shortcut */}
              {onAddFriend && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!friendCodeInput.trim()) return;
                    const res = await onAddFriend(friendCodeInput.trim());
                    if (res.ok) {
                      sound.coin();
                      setFriendCodeInput('');
                      setStatusMsg(isAr ? 'تمت إضافة الصديق!' : 'Friend added!');
                    } else if (res.error) {
                      setStatusMsg(res.error);
                    }
                  }}
                  className="pt-2 border-t border-white/15 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={friendCodeInput}
                    onChange={(e) => setFriendCodeInput(e.target.value)}
                    placeholder={
                      isAr ? 'أضف صديق بالاسم أو كود TN-...' : 'Quick add friend by Code or Name...'
                    }
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/95 text-slate-900 text-xs font-bold"
                  />
                  <button
                    type="submit"
                    disabled={!friendCodeInput.trim()}
                    className="min-h-[38px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة' : 'Add Friend'}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Local Pass & Play Profiles Section */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#164E9F]" />
              <span>{t.profilesTitle}</span>
            </h4>

            <form onSubmit={handleAddLocalProfile} className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.playerName}
                  maxLength={18}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#164E9F]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#164E9F] text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#123d7e] shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  {t.createProfile}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {ALL_TOKENS.map((tk) => (
                  <button
                    key={tk}
                    type="button"
                    onClick={() => setToken(tk)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
                      token === tk ? 'border-[#164E9F] bg-blue-50 text-[#164E9F]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <TokenAvatar token={tk} size="xs" language={language} />
                    <span className="hidden sm:inline truncate">{TOKEN_META[tk].name[language]}</span>
                  </button>
                ))}
              </div>
            </form>

            <div className="space-y-2.5">
              {profiles.map((prof) => (
                <div
                  key={prof.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TokenAvatar token={prof.preferredToken} size="md" language={language} />
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{prof.name}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5 tabular-nums">
                        <span>{prof.gamesPlayed} {t.gamesPlayed}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">{prof.wins} {t.wins}</span>
                        <span aria-hidden="true">·</span>
                        <span>{prof.highestNetWorth} {t.tnd}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(prof.id)}
                    aria-label={t.deleteProfile}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-[#C8102E] hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
