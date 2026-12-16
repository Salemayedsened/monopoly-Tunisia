import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Mic, RefreshCw, ShieldAlert, Volume2, X } from 'lucide-react';
import { MicPermissionStatus, VoiceErrorCode } from '../lib/multiplayerClient';
import { Language } from '../types/game';

interface MicPermissionModalProps {
  open: boolean;
  language: Language;
  permissionStatus: MicPermissionStatus;
  errorCode: VoiceErrorCode | null;
  micLevel: number;
  micEnabled: boolean;
  onClose: () => void;
  onRetryMic: () => Promise<boolean>;
  onStartMicTest: () => Promise<boolean>;
  onStopMicTest: () => void;
}

const TEXTS: Record<
  Language,
  {
    title: string;
    subtitle: string;
    deniedTitle: string;
    deniedSteps: string[];
    noMicTitle: string;
    noMicDesc: string;
    busyTitle: string;
    busyDesc: string;
    insecureTitle: string;
    insecureDesc: string;
    readyTitle: string;
    readyDesc: string;
    testMic: string;
    stopTest: string;
    retryMic: string;
    speakToTest: string;
    close: string;
  }
> = {
  en: {
    title: 'Microphone & Voice Setup',
    subtitle: 'Check your microphone permission and test live audio input.',
    deniedTitle: 'Microphone Permission Blocked',
    deniedSteps: [
      'On Android Chrome or Desktop: tap the Lock / Tune icon next to the address bar.',
      'Open Permissions -> Microphone and switch it to Allow.',
      'Tap Retry Microphone below to join live voice chat.',
    ],
    noMicTitle: 'No Microphone Found',
    noMicDesc: 'Plug in a headset or check your device audio input settings, then tap Retry.',
    busyTitle: 'Microphone Busy',
    busyDesc: 'Another app or phone call is currently using your microphone. Close it and retry.',
    insecureTitle: 'Secure HTTPS Required',
    insecureDesc: 'Browser voice chat requires a secure HTTPS connection.',
    readyTitle: 'Microphone Ready',
    readyDesc: 'Your microphone permission is granted. Test your voice bar below!',
    testMic: 'Test Microphone',
    stopTest: 'Stop Test',
    retryMic: 'Allow & Enable Mic',
    speakToTest: 'Speak normally — the green bars will bounce when your mic picks up sound.',
    close: 'Close',
  },
  fr: {
    title: 'Configuration Microphone & Voix',
    subtitle: 'Vérifiez la permission du micro et testez votre niveau audio.',
    deniedTitle: 'Permission Microphone Bloquée',
    deniedSteps: [
      'Sur Android Chrome ou PC : touchez l’icône cadenas à côté de la barre d’adresse.',
      'Ouvrez Autorisations -> Microphone et sélectionnez Autoriser.',
      'Appuyez sur Réessayer ci-dessous pour activer le chat vocal.',
    ],
    noMicTitle: 'Aucun Microphone Détecté',
    noMicDesc: 'Branchez un casque avec micro ou vérifiez vos réglages audio puis réessayez.',
    busyTitle: 'Microphone Occupé',
    busyDesc: 'Une autre application utilise déjà le micro. Fermez-la et réessayez.',
    insecureTitle: 'Connexion HTTPS Requise',
    insecureDesc: 'Le chat vocal nécessite une connexion sécurisée HTTPS.',
    readyTitle: 'Microphone Prêt',
    readyDesc: 'La permission est accordée. Testez votre voix ci-dessous !',
    testMic: 'Tester le Micro',
    stopTest: 'Arrêter le Test',
    retryMic: 'Autoriser & Activer',
    speakToTest: 'Parlez normalement : la barre s’anime dès que le micro capte votre voix.',
    close: 'Fermer',
  },
  ar: {
    title: 'إعدادات الميكروفون والصوت',
    subtitle: 'تحقق من صلاحية الميكروفون واختبر التقاط الصوت مباشرة.',
    deniedTitle: 'صلاحية الميكروفون مرفوضة',
    deniedSteps: [
      'على هاتف Android (Chrome) أو الحاسوب: اضغط على أيقونة القفل بجانب رابط الموقع في الأعلى.',
      'ادخل إلى الأذونات (Permissions) ثم الميكروفون واختر السماح (Allow).',
      'اضغط على زر إعادة المحاولة بالأسفل لتشغيل المحادثة الصوتية.',
    ],
    noMicTitle: 'لم يتم العثور على ميكروفون',
    noMicDesc: 'تأكد من توصيل سماعة الهاتف أو وجود ميكروفون ثم أعد المحاولة.',
    busyTitle: 'الميكروفون قيد الاستخدام',
    busyDesc: 'تطبيق آخر أو مكالمة تستخدم الميكروفون حالياً. أغلقه ثم أعد المحاولة.',
    insecureTitle: 'يتطلب اتصال HTTPS آمن',
    insecureDesc: 'المتصفح يتطلب رابط HTTPS آمن لتشغيل الميكروفون.',
    readyTitle: 'الميكروفون جاهز للعمل',
    readyDesc: 'تم منح صلاحية الميكروفون بنجاح. اختبر صوتك بالأسفل!',
    testMic: 'اختبار الميكروفون',
    stopTest: 'إيقاف الاختبار',
    retryMic: 'تفعيل الميكروفون الآن',
    speakToTest: 'تحدث بصوت عادي — سيتحرك المؤشر الأخضر عند التقاط صوتك.',
    close: 'إغلاق',
  },
};

export const MicPermissionModal: React.FC<MicPermissionModalProps> = ({
  open,
  language,
  permissionStatus,
  errorCode,
  micLevel,
  micEnabled,
  onClose,
  onRetryMic,
  onStartMicTest,
  onStopMicTest,
}) => {
  const [testing, setTesting] = React.useState(false);
  const copy = TEXTS[language];

  useEffect(() => {
    if (!open && testing) {
      setTesting(false);
      onStopMicTest();
    }
  }, [open, testing, onStopMicTest]);

  if (!open) return null;

  const isDenied = permissionStatus === 'denied' || errorCode === 'MIC_DENIED';
  const isNoMic = errorCode === 'NO_MIC';
  const isBusy = errorCode === 'MIC_BUSY';
  const isInsecure = errorCode === 'INSECURE_CONTEXT' || permissionStatus === 'unsupported';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#164E9F]/10 flex items-center justify-center">
              <Mic className="w-5 h-5 text-[#164E9F]" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">{copy.title}</h3>
              <p className="text-[11px] text-slate-500">{copy.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {isDenied ? (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
              <div className="flex items-center gap-2 text-[#C8102E] font-extrabold text-sm">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span>{copy.deniedTitle}</span>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-700 list-decimal list-inside">
                {copy.deniedSteps.map((s, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          ) : isNoMic ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{copy.noMicTitle}</span>
              </div>
              <p className="text-xs text-amber-900/80">{copy.noMicDesc}</p>
            </div>
          ) : isBusy ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{copy.busyTitle}</span>
              </div>
              <p className="text-xs text-amber-900/80">{copy.busyDesc}</p>
            </div>
          ) : isInsecure ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{copy.insecureTitle}</span>
              </div>
              <p className="text-xs text-amber-900/80">{copy.insecureDesc}</p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{copy.readyTitle}</span>
              </div>
              <p className="text-xs text-emerald-800/90">{copy.readyDesc}</p>
            </div>
          )}

          {/* Live Audio Input Level Meter */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#164E9F]" />
                <span>{testing || micEnabled ? copy.speakToTest : copy.testMic}</span>
              </span>
              <span className="tabular-nums text-[11px] text-[#164E9F]">
                {Math.round(micLevel * 100)}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex items-center gap-0.5 p-0.5">
              {Array.from({ length: 16 }).map((_, i) => {
                const threshold = (i + 1) / 16;
                const lit = micLevel >= threshold * 0.85;
                return (
                  <span
                    key={i}
                    className={`flex-1 h-full rounded-full transition-colors duration-75 ${
                      lit
                        ? i > 12
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                        : 'bg-slate-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={async () => {
                if (testing) {
                  setTesting(false);
                  onStopMicTest();
                } else {
                  const ok = await onStartMicTest();
                  if (ok) setTesting(true);
                }
              }}
              className="min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-extrabold text-slate-800"
            >
              {testing ? copy.stopTest : copy.testMic}
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await onRetryMic();
                if (ok) {
                  setTesting(false);
                  onClose();
                }
              }}
              className="min-h-[46px] px-3 rounded-xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{copy.retryMic}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
