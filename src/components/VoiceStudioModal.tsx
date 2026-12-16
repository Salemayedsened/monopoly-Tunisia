import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileAudio,
  MapPin,
  Mic,
  Pause,
  Play,
  Radio,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { BOARD_SQUARES } from '../data/boardData';
import { SQUARE_WORLDS } from '../data/squareWorlds';
import { INTERACTIVE_CHARACTERS, WELCOME_GREETING } from '../data/tunisianSystems';
import type {
  AmbienceChannelId,
  AudioManifest,
  ExtraVoiceSlotId,
  Language,
  LocalizedText,
  VoiceEmotion,
  VoiceRole,
} from '../types/game';
import {
  getVoiceSlotId,
  setCachedAudioManifest,
} from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface VoiceStudioModalProps {
  open: boolean;
  language: Language;
  manifest: AudioManifest;
  initialSquareId?: number | null;
  initialNamedSlot?: ExtraVoiceSlotId | null;
  onClose: () => void;
  onManifestChange: (next: AudioManifest) => void;
}

const STUDIO_LABELS: Record<
  Language,
  {
    title: string;
    subtitle: string;
    voicesTab: string;
    ambienceTab: string;
    roleAll: string;
    recordedCount: string;
    actorNamePlaceholder: string;
    scriptHeading: string;
    subtitlesHeading: string;
    recordMic: string;
    stopRec: string;
    uploadFile: string;
    saveTake: string;
    discardTake: string;
    previewTake: string;
    playSaved: string;
    deleteSaved: string;
    missingNote: string;
    savedNote: string;
    saving: string;
    micError: string;
    recordedBy: string;
  }
> = {
  en: {
    title: 'Authentic Tunisian Voice & Ambience Studio',
    subtitle: '100% real human voices & field recordings — zero AI speech, zero TTS. Missing slots show AR/FR/EN subtitles.',
    voicesTab: 'Cities (40)',
    ambienceTab: 'Ambience (8)',
    roleAll: 'All Roles',
    recordedCount: 'Recorded',
    actorNamePlaceholder: 'Voice actor name (e.g. Amine - Tunis)',
    scriptHeading: 'Authentic Tunisian Darija Script & Emotion Cue',
    subtitlesHeading: 'Subtitles (AR / FR / EN)',
    recordMic: 'Record Human Voice',
    stopRec: 'Stop Recording',
    uploadFile: 'Upload Audio File',
    saveTake: 'Save Recording',
    discardTake: 'Discard',
    previewTake: 'Preview Take',
    playSaved: 'Play Saved',
    deleteSaved: 'Remove',
    missingNote: 'Awaiting real Tunisian recording — game displays subtitles only.',
    savedNote: 'Real human recording active with audio-synced lip animation.',
    saving: 'Saving...',
    micError: 'Allow microphone access or upload an audio file (.mp3, .wav, .ogg, .m4a, .webm).',
    recordedBy: 'Actor:',
  },
  fr: {
    title: 'Studio Voix & Ambiances Tunisiennes',
    subtitle: '100% vraies voix humaines et sons réels — aucune voix IA ni synthèse vocale. Sous-titres AR/FR/EN par défaut.',
    voicesTab: 'Villes (40)',
    ambienceTab: 'Ambiances (8)',
    roleAll: 'Tous Rôles',
    recordedCount: 'Enregistrés',
    actorNamePlaceholder: 'Nom de l’acteur (ex: Amine - Tunis)',
    scriptHeading: 'Script en Dialecte Tunisien & Émotion',
    subtitlesHeading: 'Sous-titres (AR / FR / EN)',
    recordMic: 'Enregistrer Voix',
    stopRec: 'Arrêter',
    uploadFile: 'Importer Audio',
    saveTake: 'Enregistrer',
    discardTake: 'Annuler',
    previewTake: 'Écouter Prise',
    playSaved: 'Écouter',
    deleteSaved: 'Supprimer',
    missingNote: 'En attente d’un vrai enregistrement tunisien — sous-titres uniquement.',
    savedNote: 'Vraie voix humaine active avec synchronisation labiale.',
    saving: 'Envoi...',
    micError: 'Autorisez le micro ou importez un fichier audio (.mp3, .wav, .ogg, .m4a, .webm).',
    recordedBy: 'Acteur :',
  },
  ar: {
    title: 'استوديو الأصوات التونسية والأجواء الحقيقية',
    subtitle: 'أصوات بشرية حقيقية وتسجيلات ميدانية 100% — بدون أي صوت آلي أو ذكاء اصطناعي. الخانات غير المسجّلة تعرض الترجمة فقط.',
    voicesTab: 'أصوات المدن (40)',
    ambienceTab: 'الأجواء (8)',
    roleAll: 'كل الأدوار',
    recordedCount: 'مسجّل',
    actorNamePlaceholder: 'اسم المؤدي التونسي (مثال: أمين - تونس)',
    scriptHeading: 'النص باللهجة التونسية الأصيلة وتوجيه الإحساس',
    subtitlesHeading: 'الترجمة (عربي / فرنسي / إنجليزي)',
    recordMic: 'تسجيل صوت بشري',
    stopRec: 'إيقاف التسجيل',
    uploadFile: 'رفع ملف صوتي',
    saveTake: 'حفظ التسجيل',
    discardTake: 'إلغاء',
    previewTake: 'معاينة',
    playSaved: 'تشغيل المسجّل',
    deleteSaved: 'حذف',
    missingNote: 'بانتظار تسجيل بشري حقيقي — تظهر الترجمة النصية فقط.',
    savedNote: 'التسجيل البشري مفعّل مع مزامنة حركة الفم مباشرة مع الصوت.',
    saving: 'جاري الحفظ...',
    micError: 'يرجى السماح بالميكروفون أو رفع ملف صوتي حقيقي (.mp3, .wav, .ogg, .m4a, .webm).',
    recordedBy: 'المؤدي:',
  },
};

const ROLE_LABELS: Record<VoiceRole, LocalizedText> = {
  police: { en: 'Police Officer', fr: 'Policier', ar: 'شرطي' },
  vendor: { en: 'Market Vendor', fr: 'Commerçant', ar: 'تاجر / بائع' },
  tourist: { en: 'Tourist', fr: 'Touriste', ar: 'سائح' },
  driver: { en: 'Driver / Captain', fr: 'Chauffeur / Capitaine', ar: 'سائق / قبطان' },
  local: { en: 'Local Resident', fr: 'Habitant Local', ar: 'مواطن تونسي' },
};

const EMOTION_LABELS: Record<VoiceEmotion, LocalizedText> = {
  laughing: { en: 'Laughing', fr: 'Rire', ar: 'ضحك' },
  shouting: { en: 'Shouting', fr: 'Cri / Voix forte', ar: 'صياح' },
  surprise: { en: 'Surprise', fr: 'Surprise', ar: 'دهشة' },
  anger: { en: 'Stern / Angry', fr: 'Colère / Ferme', ar: 'غضب مرح / حزم' },
  excitement: { en: 'Excited', fr: 'Enthousiasme', ar: 'حماس' },
  warm: { en: 'Warm Welcome', fr: 'Chaleureux', ar: 'ترحيب دافئ' },
};

export const AMBIENCE_CHANNELS: Array<{
  id: AmbienceChannelId;
  title: LocalizedText;
  hint: LocalizedText;
}> = [
  {
    id: 'tunis_streets',
    title: { en: 'Tunisian Streets', fr: 'Rues Tunisiennes', ar: 'شوارع تونس والأحياء' },
    hint: {
      en: 'Natural street chatter, footsteps & neighborhood life',
      fr: 'Bruits de rue, pas et vie de quartier',
      ar: 'أصوات المارة والحديث الطبيعي في الشوارع التونسية',
    },
  },
  {
    id: 'medina_markets',
    title: { en: 'Medina Markets & Souks', fr: 'Souks de la Médina', ar: 'أسواق المدينة العتيقة' },
    hint: {
      en: 'Shopkeepers calling prices, copper workshops & bustling alleys',
      fr: 'Commerçants, artisans du cuivre et ruelles animées',
      ar: 'أصوات الباعة في الأسواق التقليدية والحرفيين',
    },
  },
  {
    id: 'tunisian_cafe',
    title: { en: 'Tunisian Café Ambience', fr: 'Café Tunisien', ar: 'المقهى التونسي' },
    hint: {
      en: 'Mint tea glasses clinking, dominoes/cards & warm laughter',
      fr: 'Verres de thé à la menthe, dominos et rires',
      ar: 'قرع كؤوس الشاي، لعب الكارطة والضحك في المقهى',
    },
  },
  {
    id: 'city_traffic',
    title: { en: 'Tunis Traffic & Taxis', fr: 'Trafic & Taxis', ar: 'حركة المرور والتاكسي' },
    hint: {
      en: 'Yellow taxis, louages, car horns & busy downtown avenues',
      fr: 'Taxis jaunes, klaxons et boulevards animés',
      ar: 'أصوات السيارات والتاكسي الأصفر وزحمة وسط العاصمة',
    },
  },
  {
    id: 'sea_waves',
    title: { en: 'Mediterranean Sea Waves', fr: 'Vagues de Méditerranée', ar: 'أمواج البحر المتوسط' },
    hint: {
      en: 'Real shoreline waves & seagulls from Sidi Bou, Djerba & Hammamet',
      fr: 'Vagues côtières et mouettes de Djerba et Hammamet',
      ar: 'تسجيل حقيقي لأمواج البحر في سيدي بوسعيد وجربة والحمامات',
    },
  },
  {
    id: 'desert_wind',
    title: { en: 'Sahara Desert Wind', fr: 'Vent du Sahara', ar: 'رياح الصحراء التونسية' },
    hint: {
      en: 'Open desert wind over sand dunes & oasis palms in Douz & Tozeur',
      fr: 'Vent sur les dunes et palmeraies de Douz et Tozeur',
      ar: 'صوت الرياح الطبيعية فوق الكثبان وواحات دوز وتوزر',
    },
  },
  {
    id: 'port_harbor',
    title: { en: 'Harbor & Fishing Boats', fr: 'Port & Barques', ar: 'الميناء وقوارب الصيد' },
    hint: {
      en: 'Dock ropes, boat engines & harbor bustle in Sfax & Bizerte',
      fr: 'Cordages, chalutiers et activité portuaire',
      ar: 'أصوات الميناء والقوارب في صفاقس وبنزرت',
    },
  },
  {
    id: 'train_station',
    title: { en: 'TGM Train & Airport Hub', fr: 'Gare TGM & Aéroport', ar: 'محطة القطار والمطار' },
    hint: {
      en: 'Platform footsteps, train whistles & travel announcements',
      fr: 'Quais de gare, sifflets de train et départs',
      ar: 'أصوات محطة التران التونسي والمسافرين',
    },
  },
];

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) || '';
}

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  open,
  language,
  manifest,
  initialSquareId,
  initialNamedSlot,
  onClose,
  onManifestChange,
}) => {
  const s = STUDIO_LABELS[language];
  const [tab, setTab] = useState<'voices' | 'cast' | 'ambience'>('voices');
  const [roleFilter, setRoleFilter] = useState<'all' | VoiceRole>('all');
  const [selectedSquareId, setSelectedSquareId] = useState<number>(initialSquareId ?? 10);
  const [selectedCastSlotId, setSelectedCastSlotId] = useState<ExtraVoiceSlotId>(
    initialNamedSlot ?? 'welcome_host'
  );
  const [selectedAmbienceId, setSelectedAmbienceId] = useState<AmbienceChannelId>('tunis_streets');
  const [actorName, setActorName] = useState<string>('');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recLevel, setRecLevel] = useState(0);
  const [pendingBlob, setPendingBlob] = useState<{ blob: Blob; url: string; durationMs: number; mime: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingPreviewUrl, setPlayingPreviewUrl] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const recStartRef = useRef<number>(0);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialNamedSlot) {
      setTab('cast');
      setSelectedCastSlotId(initialNamedSlot);
    } else if (typeof initialSquareId === 'number') {
      setTab('voices');
      setSelectedSquareId(initialSquareId);
    }
  }, [initialNamedSlot, initialSquareId, open]);

  const stopPreviewAudio = useCallback(() => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = '';
      } catch {
        // ignore
      }
      previewAudioRef.current = null;
    }
    setPlayingPreviewUrl(null);
  }, []);

  const stopRecordingHardware = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setRecording(false);
    setRecLevel(0);
  }, []);

  useEffect(() => {
    if (!open) {
      stopRecordingHardware();
      stopPreviewAudio();
      if (pendingBlob?.url) URL.revokeObjectURL(pendingBlob.url);
      setPendingBlob(null);
      setErrorMsg(null);
    }
  }, [open, pendingBlob, stopPreviewAudio, stopRecordingHardware]);

  const voiceList = useMemo(() => {
    const items = Array.from({ length: 40 }, (_, id) => ({
      id,
      square: BOARD_SQUARES[id],
      world: SQUARE_WORLDS[id],
      meta: manifest.voices[getVoiceSlotId(id)] ?? null,
    }));
    if (roleFilter === 'all') return items;
    return items.filter((item) => item.world.voiceRole === roleFilter);
  }, [manifest.voices, roleFilter]);

  const castSlots = useMemo(
    () => [
      {
        slotId: 'welcome_host' as ExtraVoiceSlotId,
        name: {
          ar: 'مقدّم Monopoly Tunisia',
          fr: 'Animateur Monopoly Tunisia',
          en: 'Monopoly Tunisia Host',
        },
        role: {
          ar: 'الترحيب الرسمي عند دخول اللعبة',
          fr: 'Accueil officiel à l’ouverture',
          en: 'Official Welcome Intro',
        },
        cue: WELCOME_GREETING.actorCue,
        dialogue: WELCOME_GREETING.text,
      },
      ...Object.values(INTERACTIVE_CHARACTERS).map((ch) => ({
        slotId: ch.voiceSlot,
        name: ch.name,
        role: ch.role,
        cue: ch.phrases[0].ar,
        dialogue: ch.phrases[0],
      })),
    ],
    []
  );

  const recordedSquareVoicesCount = useMemo(
    () =>
      Array.from({ length: 40 }, (_, id) => getVoiceSlotId(id)).filter(
        (slot) => Boolean(manifest.voices[slot])
      ).length,
    [manifest.voices]
  );
  const recordedCastVoicesCount = useMemo(
    () => castSlots.filter((c) => Boolean(manifest.voices[c.slotId])).length,
    [castSlots, manifest.voices]
  );
  const recordedAmbienceCount = Object.keys(manifest.ambience).length;

  const activeWorld = SQUARE_WORLDS[selectedSquareId] ?? SQUARE_WORLDS[0];
  const activeSquare = BOARD_SQUARES[selectedSquareId] ?? BOARD_SQUARES[0];
  const activeCast =
    castSlots.find((c) => c.slotId === selectedCastSlotId) ?? castSlots[0];
  const activeSlotId =
    tab === 'voices'
      ? getVoiceSlotId(selectedSquareId)
      : tab === 'cast'
      ? selectedCastSlotId
      : selectedAmbienceId;
  const activeSavedMeta =
    tab === 'ambience' ? manifest.ambience[activeSlotId] : manifest.voices[activeSlotId];

  const handleTogglePlayUrl = useCallback(
    (url: string) => {
      if (playingPreviewUrl === url) {
        stopPreviewAudio();
        return;
      }
      stopPreviewAudio();
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      setPlayingPreviewUrl(url);
      audio.onended = () => setPlayingPreviewUrl(null);
      audio.onerror = () => setPlayingPreviewUrl(null);
      audio.play().catch(() => setPlayingPreviewUrl(null));
    },
    [playingPreviewUrl, stopPreviewAudio]
  );

  const handleStartRecording = useCallback(async () => {
    setErrorMsg(null);
    stopPreviewAudio();
    if (pendingBlob?.url) URL.revokeObjectURL(pendingBlob.url);
    setPendingBlob(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg(s.micError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const mimeType = pickSupportedRecorderMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const sampleMeter = () => {
          if (!streamRef.current) return;
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          setRecLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4.5));
          meterRafRef.current = requestAnimationFrame(sampleMeter);
        };
        meterRafRef.current = requestAnimationFrame(sampleMeter);
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const dur = Math.max(300, Date.now() - recStartRef.current);
        stopRecordingHardware();
        if (blob.size > 64) {
          const url = URL.createObjectURL(blob);
          setPendingBlob({ blob, url, durationMs: dur, mime: finalMime });
        }
      };

      recStartRef.current = Date.now();
      setRecSeconds(0);
      setRecording(true);
      recorder.start(120);
      timerRef.current = window.setInterval(() => {
        setRecSeconds(Math.floor((Date.now() - recStartRef.current) / 1000));
      }, 250);
    } catch {
      stopRecordingHardware();
      setErrorMsg(s.micError);
    }
  }, [pendingBlob, s.micError, stopPreviewAudio, stopRecordingHardware]);

  const handleStopRecording = useCallback(() => {
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      } else {
        stopRecordingHardware();
      }
    } catch {
      stopRecordingHardware();
    }
  }, [stopRecordingHardware]);

  const uploadAudioBlob = useCallback(
    async (blob: Blob, mime: string, durationMs?: number) => {
      setUploading(true);
      setErrorMsg(null);
      try {
        const kind = tab === 'ambience' ? 'ambience' : 'voice';
        const slotId =
          tab === 'voices'
            ? getVoiceSlotId(selectedSquareId)
            : tab === 'cast'
            ? selectedCastSlotId
            : selectedAmbienceId;
        const headers: Record<string, string> = {
          'Content-Type': mime || 'audio/webm',
          'x-audio-mime': mime || 'audio/webm',
        };
        if (actorName.trim()) {
          headers['x-actor-name'] = encodeURIComponent(actorName.trim());
        }
        if (durationMs) {
          headers['x-duration-ms'] = String(Math.round(durationMs));
        }

        const res = await fetch(`/api/audio/upload/${kind}/${slotId}`, {
          method: 'POST',
          headers,
          body: blob,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          manifest?: AudioManifest;
        };
        if (!res.ok || !data.manifest) {
          setErrorMsg(data.error || s.micError);
          return;
        }
        sound.coin();
        setCachedAudioManifest(data.manifest);
        onManifestChange(data.manifest);
        if (pendingBlob?.url) URL.revokeObjectURL(pendingBlob.url);
        setPendingBlob(null);
      } catch {
        setErrorMsg(s.micError);
      } finally {
        setUploading(false);
      }
    },
    [actorName, onManifestChange, pendingBlob, s.micError, selectedAmbienceId, selectedCastSlotId, selectedSquareId, tab]
  );

  const handleFileChosen = useCallback(
    async (ev: React.ChangeEvent<HTMLInputElement>) => {
      const file = ev.target.files?.[0];
      ev.target.value = '';
      if (!file) return;
      const mime = file.type || 'audio/mpeg';
      await uploadAudioBlob(file, mime);
    },
    [uploadAudioBlob]
  );

  const handleDeleteSaved = useCallback(async () => {
    const kind = tab === 'ambience' ? 'ambience' : 'voice';
    const slotId =
      tab === 'voices'
        ? getVoiceSlotId(selectedSquareId)
        : tab === 'cast'
        ? selectedCastSlotId
        : selectedAmbienceId;
    stopPreviewAudio();
    try {
      const res = await fetch(`/api/audio/file/${kind}/${slotId}`, { method: 'DELETE' });
      const data = (await res.json()) as { manifest?: AudioManifest };
      if (data.manifest) {
        setCachedAudioManifest(data.manifest);
        onManifestChange(data.manifest);
      }
    } catch {
      // ignore
    }
  }, [onManifestChange, selectedAmbienceId, selectedCastSlotId, selectedSquareId, stopPreviewAudio, tab]);

  if (!open) return null;

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-[#FFFDF9] rounded-3xl border-2 border-[#C58B2A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Studio Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Mic className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                {s.title}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-snug">
              {s.subtitle}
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

        {/* Mode Switcher */}
        <div className="px-4 sm:px-6 pt-3 pb-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                sound.click();
                setTab('voices');
                setPendingBlob(null);
              }}
              className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'voices'
                  ? 'bg-[#164E9F] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{s.voicesTab}</span>
              <span className="px-1.5 py-0.5 rounded bg-black/20 text-[10px] tabular-nums">
                {recordedSquareVoicesCount}/40
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.click();
                setTab('cast');
                setPendingBlob(null);
              }}
              className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'cast'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>
                {language === 'ar'
                  ? 'المقدم والشخصيات (7)'
                  : language === 'fr'
                  ? 'Animateur & Cast (7)'
                  : 'Host & Cast (7)'}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-black/15 text-[10px] tabular-nums">
                {recordedCastVoicesCount}/7
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.click();
                setTab('ambience');
                setPendingBlob(null);
              }}
              className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'ambience'
                  ? 'bg-[#C8102E] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>{s.ambienceTab}</span>
              <span className="px-1.5 py-0.5 rounded bg-black/20 text-[10px] tabular-nums">
                {recordedAmbienceCount}/8
              </span>
            </button>
          </div>

          {tab === 'voices' && (
            <div className="flex items-center gap-1 flex-wrap">
              {(['all', 'police', 'vendor', 'driver', 'tourist', 'local'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    roleFilter === r
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {r === 'all' ? s.roleAll : ROLE_LABELS[r][language]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Studio Workspace */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left Selector List */}
          <div className="md:col-span-5 space-y-2 max-h-[34vh] md:max-h-[60vh] overflow-y-auto pr-1">
            {tab === 'voices'
              ? voiceList.map(({ id, square, world, meta }) => {
                  const selected = selectedSquareId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setSelectedSquareId(id);
                        setPendingBlob(null);
                        setErrorMsg(null);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-blue-50 border-[#164E9F] ring-1 ring-[#164E9F]/30'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] tabular-nums">
                            #{id}
                          </span>
                          <span className="truncate">{square.name[language]}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {world.npcName[language]} · {ROLE_LABELS[world.voiceRole][language]} ·{' '}
                          {EMOTION_LABELS[world.emotion][language]}
                        </p>
                      </div>
                      {meta ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <FileAudio className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                    </button>
                  );
                })
              : tab === 'cast'
              ? castSlots.map((c) => {
                  const meta = manifest.voices[c.slotId];
                  const selected = selectedCastSlotId === c.slotId;
                  return (
                    <button
                      key={c.slotId}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setSelectedCastSlotId(c.slotId);
                        setPendingBlob(null);
                        setErrorMsg(null);
                      }}
                      className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400/40'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                          {c.name[language]}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {c.role[language]}
                        </p>
                      </div>
                      {meta ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <FileAudio className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                    </button>
                  );
                })
              : AMBIENCE_CHANNELS.map((ch) => {
                  const meta = manifest.ambience[ch.id];
                  const selected = selectedAmbienceId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setSelectedAmbienceId(ch.id);
                        setPendingBlob(null);
                        setErrorMsg(null);
                      }}
                      className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-rose-50 border-[#C8102E] ring-1 ring-[#C8102E]/30'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                          {ch.title[language]}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {ch.hint[language]}
                        </p>
                      </div>
                      {meta ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
          </div>

          {/* Right Recording & Script Booth */}
          <div className="md:col-span-7 space-y-3 bg-white rounded-2xl border border-slate-200 p-4">
            {tab === 'voices' ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#164E9F]">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        #{selectedSquareId} · {activeSquare.name[language]}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">
                      {activeWorld.npcName[language]} — {activeWorld.npcRole[language]}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 text-[10px] font-extrabold">
                      {ROLE_LABELS[activeWorld.voiceRole][language]}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                      {EMOTION_LABELS[activeWorld.emotion][language]}
                    </span>
                  </div>
                </div>

                {/* Authentic Tunisian Darija Script */}
                <div dir="rtl" className="p-3 rounded-xl bg-amber-50/90 border border-amber-200 space-y-1">
                  <p className="text-[11px] font-extrabold text-amber-900">{s.scriptHeading}</p>
                  <p className="text-sm sm:text-base font-black text-slate-900 leading-relaxed">
                    {activeWorld.tunisianScript}
                  </p>
                </div>

                {/* AR / FR / EN Subtitles */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                    {s.subtitlesHeading}
                  </p>
                  <p dir="rtl" className="font-bold text-slate-800">
                    <span className="text-[#C8102E] ml-1.5">AR:</span>
                    {activeWorld.dialogue.ar}
                  </p>
                  <p dir="ltr" className="font-semibold text-slate-700">
                    <span className="text-[#164E9F] font-extrabold mr-1.5">FR:</span>
                    {activeWorld.dialogue.fr}
                  </p>
                  <p dir="ltr" className="font-semibold text-slate-700">
                    <span className="text-emerald-700 font-extrabold mr-1.5">EN:</span>
                    {activeWorld.dialogue.en}
                  </p>
                </div>
              </>
            ) : tab === 'cast' ? (
              <>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {activeCast.name[language]}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    {activeCast.role[language]}
                  </p>
                </div>

                <div dir="rtl" className="p-3 rounded-xl bg-amber-50/90 border border-amber-200 space-y-1">
                  <p className="text-[11px] font-extrabold text-amber-900">{s.scriptHeading}</p>
                  <p className="text-sm sm:text-base font-black text-slate-900 leading-relaxed">
                    {activeCast.cue}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                    {s.subtitlesHeading}
                  </p>
                  <p dir="rtl" className="font-bold text-slate-800">
                    <span className="text-[#C8102E] ml-1.5">AR:</span>
                    {activeCast.dialogue.ar}
                  </p>
                  <p dir="ltr" className="font-semibold text-slate-700">
                    <span className="text-[#164E9F] font-extrabold mr-1.5">FR:</span>
                    {activeCast.dialogue.fr}
                  </p>
                  <p dir="ltr" className="font-semibold text-slate-700">
                    <span className="text-emerald-700 font-extrabold mr-1.5">EN:</span>
                    {activeCast.dialogue.en}
                  </p>
                </div>
              </>
            ) : (
              <>
                {(() => {
                  const ch =
                    AMBIENCE_CHANNELS.find((c) => c.id === selectedAmbienceId) ||
                    AMBIENCE_CHANNELS[0];
                  return (
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black text-slate-900">{ch.title[language]}</h3>
                      <p className="text-xs sm:text-sm text-slate-600">{ch.hint[language]}</p>
                    </div>
                  );
                })()}
              </>
            )}

            {/* Status Banner */}
            <div
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                activeSavedMeta
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <span>{activeSavedMeta ? s.savedNote : s.missingNote}</span>
              {activeSavedMeta?.actorName && (
                <span className="text-[11px] font-extrabold shrink-0">
                  {s.recordedBy} {activeSavedMeta.actorName}
                </span>
              )}
            </div>

            {/* Voice Actor Credit Input */}
            <input
              type="text"
              maxLength={60}
              value={actorName}
              onChange={(e) => setActorName(e.target.value)}
              placeholder={s.actorNamePlaceholder}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#164E9F]"
            />

            {/* Live Recorder & File Upload Controls */}
            <div className="space-y-2.5">
              {recording && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#C8102E] tabular-nums">
                    <span>REC · 0:{String(recSeconds).padStart(2, '0')}</span>
                    <span>{Math.round(recLevel * 100)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-rose-200 overflow-hidden">
                    <div
                      className="h-full bg-[#C8102E] transition-all duration-75"
                      style={{ width: `${Math.max(5, Math.round(recLevel * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-bold text-[#C8102E] bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {!recording ? (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleStartRecording}
                    className="min-h-[44px] px-4 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Mic className="w-4 h-4" />
                    <span>{s.recordMic}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>{s.stopRec}</span>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChosen}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading || recording}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4 text-[#164E9F]" />
                  <span>{uploading ? s.saving : s.uploadFile}</span>
                </button>

                {activeSavedMeta && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTogglePlayUrl(activeSavedMeta.url)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                    >
                      {playingPreviewUrl === activeSavedMeta.url ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>{s.playSaved}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSaved}
                      aria-label={s.deleteSaved}
                      className="min-h-[44px] px-3 rounded-xl bg-white border border-rose-200 text-[#C8102E] hover:bg-rose-50 text-xs font-extrabold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {pendingBlob && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePlayUrl(pendingBlob.url)}
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-emerald-300 text-emerald-900 text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    {playingPreviewUrl === pendingBlob.url ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{s.previewTake}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(pendingBlob.url);
                        setPendingBlob(null);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold"
                    >
                      {s.discardTake}
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() =>
                        uploadAudioBlob(pendingBlob.blob, pendingBlob.mime, pendingBlob.durationMs)
                      }
                      className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold"
                    >
                      {uploading ? s.saving : s.saveTake}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
