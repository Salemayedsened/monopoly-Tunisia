import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Headphones,
  Mic,
  MicOff,
  Radio,
  Settings2,
  Share2,
  ShieldBan,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import {
  MicPermissionStatus,
  VoiceAudioOutputDevice,
  VoiceErrorCode,
} from '../lib/multiplayerClient';
import { Language, RoomState } from '../types/game';

interface VoiceChatBarProps {
  language: Language;
  room: RoomState;
  myClientId: string | null;
  wsConnected: boolean;
  micEnabled: boolean;
  micMuted: boolean;
  speaking: boolean;
  micLevel: number;
  voiceVolume: number;
  speakerMuted: boolean;
  voiceError: string | null;
  voiceErrorCode?: VoiceErrorCode | null;
  micPermission?: MicPermissionStatus;
  audioPlaybackBlocked?: boolean;
  supportsSinkSelection: boolean;
  listAudioOutputs: () => Promise<VoiceAudioOutputDevice[]>;
  onToggleMic: () => void;
  onToggleMuteMic: () => void;
  onChangeVoiceVolume: (vol: number) => void;
  onToggleSpeakerMute: () => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onOpenMicSetup?: () => void;
  onUnlockAudio?: () => void;
  pushToTalk?: boolean;
  pttHeld?: boolean;
  mutedPeerIds?: string[];
  blockedPeerIds?: string[];
  onTogglePushToTalk?: () => void;
  onSetPttHeld?: (held: boolean) => void;
  onTogglePeerMute?: (clientId: string) => void;
  onTogglePeerBlock?: (clientId: string) => void;
  compact?: boolean;
}

export const VoiceChatBar: React.FC<VoiceChatBarProps> = ({
  language,
  room,
  myClientId,
  wsConnected,
  micEnabled,
  micMuted,
  speaking,
  micLevel,
  voiceVolume,
  speakerMuted,
  voiceError,
  micPermission,
  audioPlaybackBlocked = false,
  supportsSinkSelection,
  listAudioOutputs,
  onToggleMic,
  onToggleMuteMic,
  onChangeVoiceVolume,
  onToggleSpeakerMute,
  onSelectAudioOutput,
  onOpenMicSetup,
  onUnlockAudio,
  pushToTalk = false,
  pttHeld = false,
  mutedPeerIds = [],
  blockedPeerIds = [],
  onTogglePushToTalk,
  onSetPttHeld,
  onTogglePeerMute,
  onTogglePeerBlock,
  compact = false,
}) => {
  const t = TRANSLATIONS[language];
  const [copied, setCopied] = useState(false);
  const [outputs, setOutputs] = useState<VoiceAudioOutputDevice[]>([]);
  const [selectedSink, setSelectedSink] = useState('default');

  const inviteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?room=${room.code}` : '';

  useEffect(() => {
    if (!supportsSinkSelection) return;
    listAudioOutputs()
      .then((devs) => setOutputs(devs))
      .catch(() => {});
  }, [supportsSinkSelection, listAudioOutputs, micEnabled]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareInvite = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.appTitle,
          text: `${t.appTitle} — ${t.roomCodeLabel}: ${room.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    handleCopyInvite();
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-3'
      }`}
    >
      {/* Header: Connection State + Room Invite Code + Copy/Share */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-slate-900">{t.voiceChatTitle}</span>
          <span className="text-[11px] font-extrabold text-[#164E9F] tabular-nums">
            {room.code}
          </span>
          <span
            className={`text-[11px] font-semibold ${
              wsConnected ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {wsConnected ? t.liveConnected : t.reconnecting}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenMicSetup && (
            <button
              type="button"
              onClick={onOpenMicSetup}
              aria-label="Mic setup"
              className="min-h-[34px] px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyInvite}
            className="min-h-[34px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold inline-flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#164E9F]" />}
            <span>{copied ? t.inviteCopied : t.copyInviteLink}</span>
          </button>
          <button
            type="button"
            onClick={handleShareInvite}
            aria-label={t.shareInvite}
            className="min-h-[34px] px-2.5 rounded-xl bg-[#164E9F] text-white text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.shareInvite}</span>
          </button>
        </div>
      </div>

      {/* Autoplay unlock prompt for mobile Safari/Chrome */}
      {audioPlaybackBlocked && onUnlockAudio && (
        <button
          type="button"
          onClick={onUnlockAudio}
          className="w-full min-h-[38px] px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
        >
          <Volume2 className="w-4 h-4" />
          <span>
            {language === 'ar'
              ? 'اضغط هنا لتشغيل صوت اللاعبين'
              : language === 'fr'
              ? 'Touchez ici pour activer le son des joueurs'
              : 'Tap to enable friend voice audio'}
          </span>
        </button>
      )}

      {/* Primary Mic / Mute / Speaker Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleMic}
          className={`min-h-[42px] px-3 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 transition-all active:scale-95 ${
            micEnabled
              ? speaking && !micMuted
                ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                : 'bg-emerald-700 text-white shadow-sm'
              : 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
          }`}
        >
          {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          <span>{micEnabled ? t.micOn : t.micOff}</span>
          {micEnabled && !micMuted && (
            <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
              {[0.3, 0.7, 0.5].map((mul, idx) => (
                <span
                  key={idx}
                  className="w-0.5 rounded-full bg-white transition-all duration-75"
                  style={{ height: `${Math.max(3, Math.round(micLevel * 12 * mul + 3))}px` }}
                />
              ))}
            </span>
          )}
        </button>

        <button
          type="button"
          disabled={!micEnabled}
          onClick={onToggleMuteMic}
          className={`min-h-[42px] px-3 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 border transition-colors disabled:opacity-40 whitespace-nowrap ${
            micMuted
              ? 'bg-[#C8102E] text-white border-[#C8102E]'
              : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
          }`}
        >
          {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-700" />}
          <span>{micMuted ? t.unmuteVoice : t.muteVoice}</span>
        </button>

        {onTogglePushToTalk && (
          <button
            type="button"
            onClick={onTogglePushToTalk}
            className={`min-h-[42px] px-3 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              pushToTalk
                ? 'bg-amber-50 border-amber-400 text-amber-900'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>
              {pushToTalk
                ? language === 'ar'
                  ? 'اضغط للتحدث'
                  : language === 'fr'
                  ? 'Appuyer-Parler'
                  : 'Push-to-Talk'
                : language === 'ar'
                ? 'مايك مفتوح'
                : language === 'fr'
                ? 'Micro Ouvert'
                : 'Open Mic'}
            </span>
          </button>
        )}

        {micEnabled && pushToTalk && onSetPttHeld && (
          <button
            type="button"
            onPointerDown={() => onSetPttHeld(true)}
            onPointerUp={() => onSetPttHeld(false)}
            onPointerLeave={() => onSetPttHeld(false)}
            onPointerCancel={() => onSetPttHeld(false)}
            className={`min-h-[42px] px-3.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 transition-all select-none whitespace-nowrap ${
              pttHeld
                ? 'bg-emerald-600 text-white ring-2 ring-emerald-300 scale-[0.98]'
                : 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>
              {pttHeld
                ? language === 'ar'
                  ? 'يتحدث الآن...'
                  : language === 'fr'
                  ? 'En émission...'
                  : 'Transmitting...'
                : language === 'ar'
                ? 'اضغط باستمرار للتحدث'
                : language === 'fr'
                ? 'Maintenir (Espace)'
                : 'Hold to Talk (Space)'}
            </span>
          </button>
        )}

        {/* Speaker / Headphones Volume & Quick Mute */}
        <div className="flex-1 min-w-[155px] flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
          <button
            type="button"
            onClick={onToggleSpeakerMute}
            aria-label={speakerMuted ? t.speakerMuted : t.speakerOn}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-200 shrink-0"
          >
            {speakerMuted || voiceVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#C8102E]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#164E9F]" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={speakerMuted ? 0 : Math.round(voiceVolume * 100)}
            onChange={(e) => onChangeVoiceVolume(Number(e.target.value) / 100)}
            aria-label={t.voiceVolume}
            className="w-full accent-[#164E9F] h-1.5 bg-slate-300 rounded-lg cursor-pointer"
          />
          <span className="text-[10px] font-bold text-slate-600 tabular-nums w-8 text-end">
            {speakerMuted ? '0%' : `${Math.round(voiceVolume * 100)}%`}
          </span>
        </div>

        {/* Phone Speaker / Headphones Output Selector when supported */}
        {supportsSinkSelection && outputs.length > 0 && (
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 min-h-[42px]">
            <Headphones className="w-3.5 h-3.5 text-[#164E9F] shrink-0" />
            <select
              value={selectedSink}
              onChange={(e) => {
                setSelectedSink(e.target.value);
                onSelectAudioOutput(e.target.value);
              }}
              aria-label={t.audioOutput}
              className="bg-transparent text-[11px] font-bold text-slate-700 max-w-[125px] focus:outline-none"
            >
              {outputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Clear Permission Error + Retry/Fix Trigger */}
      {(voiceError || micPermission === 'denied') && (
        <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          <p className="text-[11px] font-bold text-[#C8102E]">
            {voiceError || t.micDeniedHint}
          </p>
          {onOpenMicSetup && (
            <button
              type="button"
              onClick={onOpenMicSetup}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-[#C8102E] text-white text-[11px] font-extrabold"
            >
              {language === 'ar' ? 'إصلاح المايك' : language === 'fr' ? 'Réparer' : 'Fix Mic'}
            </button>
          )}
        </div>
      )}

      {/* Live Connected Speakers Roster */}
      <div className="flex flex-wrap items-center gap-1.5">
        {room.peers.map((peer) => {
          const isMe = peer.clientId === myClientId;
          const isPeerMuted = mutedPeerIds.includes(peer.clientId);
          const isPeerBlocked = blockedPeerIds.includes(peer.clientId);
          const isTalking = peer.speaking && peer.micEnabled && !peer.muted && !isPeerMuted && !isPeerBlocked;
          return (
            <div
              key={peer.clientId}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all ${
                isPeerBlocked
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : isTalking
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {isTalking ? (
                <Mic className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : peer.muted || !peer.micEnabled || isPeerMuted || isPeerBlocked ? (
                <MicOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : (
                <Mic className="w-3.5 h-3.5 text-[#164E9F] shrink-0" />
              )}
              <span className="truncate max-w-[100px]">{peer.name}</span>
              {isMe && <span className="text-[10px] text-[#164E9F] font-extrabold">·</span>}
              {!peer.connected && <span className="text-[9px] text-amber-600">...</span>}
              {!isMe && onTogglePeerMute && (
                <button
                  type="button"
                  onClick={() => onTogglePeerMute(peer.clientId)}
                  title={isPeerMuted ? 'Unmute player' : 'Mute player'}
                  className={`p-0.5 rounded hover:bg-slate-200 ${isPeerMuted ? 'text-[#C8102E]' : 'text-slate-500'}`}
                >
                  {isPeerMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                </button>
              )}
              {!isMe && onTogglePeerBlock && (
                <button
                  type="button"
                  onClick={() => onTogglePeerBlock(peer.clientId)}
                  title={isPeerBlocked ? 'Unblock player' : 'Block player'}
                  className={`p-0.5 rounded hover:bg-slate-200 ${isPeerBlocked ? 'text-[#C8102E]' : 'text-slate-400'}`}
                >
                  <ShieldBan className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
