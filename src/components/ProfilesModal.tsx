import React, { useState } from 'react';
import { Plus, Trash2, Trophy, X } from 'lucide-react';
import { TOKEN_META, TRANSLATIONS } from '../data/translations';
import { Language, PlayerProfile, TokenId } from '../types/game';
import { TokenAvatar } from './TokenAvatar';

interface ProfilesModalProps {
  open: boolean;
  profiles: PlayerProfile[];
  language: Language;
  onClose: () => void;
  onCreateProfile: (name: string, token: TokenId) => void;
  onDeleteProfile: (id: string) => void;
}

const ALL_TOKENS: TokenId[] = ['carthage', 'chechia', 'fennec', 'falcon'];

export const ProfilesModal: React.FC<ProfilesModalProps> = ({
  open,
  profiles,
  language,
  onClose,
  onCreateProfile,
  onDeleteProfile,
}) => {
  const t = TRANSLATIONS[language];
  const [name, setName] = useState('');
  const [token, setToken] = useState<TokenId>('chechia');

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed, token);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden" />

        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#C58B2A]" />
            <h3 className="font-display text-lg font-bold text-slate-900">{t.profilesTitle}</h3>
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

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Create profile form */}
          <form onSubmit={handleAdd} className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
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
            <div className="flex items-center gap-2">
              {ALL_TOKENS.map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setToken(tk)}
                  className={`flex-1 min-h-[44px] p-1.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
                    token === tk ? 'border-[#164E9F] bg-blue-50 text-[#164E9F]' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <TokenAvatar token={tk} size="xs" language={language} />
                  <span className="hidden sm:inline truncate">{TOKEN_META[tk].name[language]}</span>
                </button>
              ))}
            </div>
          </form>

          {/* Profiles list */}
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
  );
};
