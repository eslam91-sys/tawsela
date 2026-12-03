import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Headphones,
  Mic,
  MicOff,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  SafetyAudioEventLog,
  SafetyAudioSession,
  StudioLanguage,
} from '../../types/tawseela.ts';
import { buildWaveformBars, formatAudioDuration } from '../../utils/tawseela.ts';

interface SafetyAudioAdminPanelProps {
  lang: StudioLanguage;
  wsConnected: boolean;
  sessions: SafetyAudioSession[];
  logs: SafetyAudioEventLog[];
  listeningRideId: string | null;
  receivedChunks: number;
  onToggleListen: (rideId: string) => void;
  onSendAlert: (
    rideId: string,
    severity: 'checkin' | 'warning',
    customMessage?: string
  ) => void;
  onResolveSos: (rideId: string) => void;
  onOpenOperations: () => void;
}

export const SafetyAudioAdminPanel: React.FC<SafetyAudioAdminPanelProps> = ({
  lang,
  wsConnected,
  sessions,
  logs,
  listeningRideId,
  receivedChunks,
  onToggleListen,
  onSendAlert,
  onResolveSos,
  onOpenOperations,
}) => {
  const isAr = lang === 'ar';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [customMessages, setCustomMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (sessions.length === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sessions.length]);

  const sosCount = sessions.filter((s) => s.alertLevel === 'sos').length;

  return (
    <div className="flex flex-col gap-5" data-testid="safety-audio-admin-panel">
      {/* Summary Header Strip */}
      <div className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF5F4] text-[#0E6B6D] flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#072E33]">
              {isAr
                ? 'مركز المتابعة والبث الصوتي المباشر للأمان'
                : 'Live Safety Audio Monitoring Center'}
            </h2>
            <p className="text-xs text-[#557377] mt-0.5">
              {isAr
                ? 'يبدأ البث الصوتي تلقائياً مع كل رحلة جارية لحماية الراكب والكابتن والتدخل الفوري عند الطوارئ.'
                : 'Live safety audio connects automatically whenever a trip starts to protect riders and captains.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular shrink-0">
          <span
            className={`font-semibold ${
              wsConnected ? 'text-[#16A34A]' : 'text-[#D97706]'
            }`}
          >
            {wsConnected
              ? isAr
                ? 'قناة البث متصلة'
                : 'Relay Connected'
              : isAr
              ? 'جاري الاتصال...'
              : 'Reconnecting...'}
          </span>
          <span className="text-[#9AB1B4]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#072E33] font-semibold">
            {sessions.length} {isAr ? 'بث نشط' : 'live'}
          </span>
          <span className="text-[#9AB1B4]" aria-hidden="true">
            ·
          </span>
          <span
            className={`font-semibold ${
              sosCount > 0 ? 'text-[#DC2626]' : 'text-[#557377]'
            }`}
          >
            {sosCount} {isAr ? 'طوارئ SOS' : 'SOS alerts'}
          </span>
        </div>
      </div>

      {/* Active Live Safety Audio Streams */}
      {sessions.length === 0 ? (
        <div className="bg-white border border-[#DCE5E3] rounded-2xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F1F6F5] text-[#0E6B6D] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#072E33]">
            {isAr
              ? 'لا توجد رحلات تبث صوتياً حالياً'
              : 'No active safety audio streams right now'}
          </h3>
          <p className="text-xs text-[#5E7C80] mt-1 max-w-md mx-auto leading-relaxed">
            {isAr
              ? 'بمجرد بدء أي رحلة (حالة "في الطريق")، ستظهر قناة البث الصوتي المباشر هنا تلقائياً للاستماع الفوري وإرسال تنبيهات الأمان.'
              : 'As soon as any trip enters "In Progress", its live audio channel will appear here automatically for live listening and safety check-ins.'}
          </p>
          <button
            type="button"
            onClick={onOpenOperations}
            className="mt-4 min-h-[40px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-semibold transition-colors"
          >
            {isAr ? 'عرض متابعة الرحلات' : 'View Ride Operations'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {sessions.map((session) => {
            const isListening = listeningRideId === session.rideId;
            const isSos = session.alertLevel === 'sos';
            const elapsed = Math.max(
              0,
              Math.floor((nowMs - session.startedAt) / 1000)
            );
            const bars = buildWaveformBars(
              session.muted ? 0 : session.audioLevel,
              14
            );
            const draftMsg = customMessages[session.rideId] ?? '';

            return (
              <div
                key={session.rideId}
                data-testid="admin-audio-session"
                data-alert={session.alertLevel}
                className={`bg-white rounded-2xl border p-5 flex flex-col gap-4 ${
                  isSos
                    ? 'border-[#DC2626] bg-[#FFFDFD]'
                    : isListening
                    ? 'border-[#0E6B6D]'
                    : 'border-[#DCE5E3]'
                }`}
              >
                {/* Top Meta Row */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          isSos ? 'text-[#DC2626]' : 'text-[#0E6B6D]'
                        }`}
                      >
                        {isSos ? (
                          <ShieldAlert className="w-4 h-4" />
                        ) : (
                          <Radio className="w-4 h-4" />
                        )}
                        {isSos
                          ? isAr
                            ? 'حالة طوارئ SOS نشطة'
                            : 'ACTIVE SOS EMERGENCY'
                          : isAr
                          ? 'بث صوتي مباشر للرحلة'
                          : 'Live Trip Audio Channel'}
                      </span>
                      <span className="text-[#9AB1B4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#072E33]">
                        {formatAudioDuration(elapsed)}
                      </span>
                      <span className="text-[#9AB1B4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#557377] inline-flex items-center gap-1">
                        {session.hasMicrophone && !session.muted ? (
                          <Mic className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <MicOff className="w-3.5 h-3.5 text-[#D97706]" />
                        )}
                        {session.hasMicrophone
                          ? session.muted
                            ? isAr
                              ? 'الميكروفون مكتوم'
                              : 'Microphone muted'
                            : isAr
                            ? 'ميكروفون متصل'
                            : 'Live microphone'
                          : isAr
                          ? 'قناة متابعة (بانتظار إذن الميكروفون)'
                          : 'Safety channel (awaiting mic)'}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-[#072E33]">
                      {isAr ? 'الراكب:' : 'Rider:'} {session.riderName} ·{' '}
                      {isAr ? 'الكابتن:' : 'Captain:'} {session.driverName}
                    </p>
                    <p className="text-xs text-[#557377]">
                      {session.pickup} {isAr ? '←' : '→'} {session.destination}{' '}
                      {session.vehiclePlate ? `· ${session.vehiclePlate}` : ''}
                    </p>
                  </div>

                  {/* Live Audio Waveform + Primary Controls */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {/* Audio Level Bars */}
                    <div
                      aria-label={
                        isAr ? 'مستوى الصوت المباشر' : 'Live audio level'
                      }
                      className="h-10 px-3 rounded-xl bg-[#F4F8F7] border border-[#DCE5E3] flex items-center gap-1 py-2"
                    >
                      {bars.map((heightPct, idx) => (
                        <span
                          key={idx}
                          className={`w-1 rounded-full transition-all duration-150 ${
                            isSos
                              ? 'bg-[#DC2626]'
                              : session.muted || !session.hasMicrophone
                              ? 'bg-[#9EBAB6]'
                              : isListening
                              ? 'bg-[#0E6B6D]'
                              : 'bg-[#F5820D]'
                          }`}
                          style={{ height: `${Math.max(22, heightPct)}%` }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleListen(session.rideId)}
                      className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                        isListening
                          ? 'bg-[#072E33] hover:bg-[#0D464D] text-white'
                          : 'bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <VolumeX className="w-4 h-4 text-[#FBBF24]" />
                          <span>
                            {isAr ? 'إيقاف الاستماع' : 'Stop Listening'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-[#FBBF24]" />
                          <span>
                            {isAr ? 'استماع مباشر' : 'Listen Live'}
                          </span>
                        </>
                      )}
                    </button>

                    {isSos && (
                      <button
                        type="button"
                        onClick={() => onResolveSos(session.rideId)}
                        className="min-h-[42px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {isAr ? 'إنهاء الطوارئ' : 'Acknowledge SOS'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Listening status & Instant Admin Safety Intervention Controls */}
                <div className="pt-4 border-t border-[#EEF3F2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSendAlert(session.rideId, 'checkin')}
                      className="min-h-[38px] px-3.5 rounded-xl border border-[#CEDCD9] bg-[#F8FBFA] hover:border-[#0E6B6D] text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Headphones className="w-3.5 h-3.5 text-[#0E6B6D]" />
                      <span>{isAr ? 'إرسال فحص أمان' : 'Send Safety Check-In'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSendAlert(session.rideId, 'warning')}
                      className="min-h-[38px] px-3.5 rounded-xl border border-[#F3D9B1] bg-[#FFFBF4] hover:border-[#D97706] text-xs font-semibold text-[#92400E] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>{isAr ? 'إرسال تنبيه فوري' : 'Send Warning'}</span>
                    </button>

                    <span className="text-xs text-[#648185] font-mono-tabular">
                      {isAr ? 'مستمعو الإدارة:' : 'Supervisors listening:'}{' '}
                      {session.listenerCount}
                      {isListening && receivedChunks > 0
                        ? ` · ${receivedChunks} ${isAr ? 'حزمة صوت' : 'packets'}`
                        : ''}
                    </span>
                  </div>

                  {/* Custom direct message form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = draftMsg.trim();
                      if (!text) return;
                      onSendAlert(session.rideId, 'checkin', text);
                      setCustomMessages((prev) => ({
                        ...prev,
                        [session.rideId]: '',
                      }));
                    }}
                    className="flex items-center gap-2 w-full lg:w-auto"
                  >
                    <input
                      type="text"
                      value={draftMsg}
                      onChange={(e) =>
                        setCustomMessages((prev) => ({
                          ...prev,
                          [session.rideId]: e.target.value,
                        }))
                      }
                      placeholder={
                        isAr
                          ? 'اكتب رسالة أمان فورية للرحلة...'
                          : 'Send custom safety message...'
                      }
                      aria-label={
                        isAr ? 'رسالة أمان للرحلة' : 'Safety message for trip'
                      }
                      className="min-h-[38px] flex-1 lg:w-64 px-3 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-xs text-[#072E33] placeholder:text-[#7B979B] focus:outline-none focus:border-[#0E6B6D]"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إرسال' : 'Send'}</span>
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Real-time Safety Audit Log */}
      <div className="bg-white border border-[#DCE5E3] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EEF3F2] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#072E33]">
              {isAr ? 'سجل أحداث الأمان والمتابعة الصوتية' : 'Safety Audio Audit Log'}
            </h3>
            <p className="text-xs text-[#648185] mt-0.5">
              {isAr
                ? 'توثيق لحظي لبدء البث، استماع المشرفين، بلاغات الطوارئ، وتنبيهات الأمان.'
                : 'Real-time log of stream starts, supervisor listening, SOS alerts, and check-ins.'}
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#557377]">
            {logs.length} {isAr ? 'حدث' : 'events'}
          </span>
        </div>

        {logs.length === 0 ? (
          <p className="px-5 py-6 text-xs text-[#648185] text-center">
            {isAr
              ? 'لم تُسجّل أحداث بث صوتي بعد في هذه الجلسة.'
              : 'No safety audio events recorded in this session yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#EEF3F2]">
            {logs.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="px-5 py-3 flex items-start justify-between gap-4 text-xs"
              >
                <div className="min-w-0">
                  <p
                    className={`font-semibold ${
                      item.severity === 'error'
                        ? 'text-[#DC2626]'
                        : item.severity === 'warning'
                        ? 'text-[#D97706]'
                        : item.severity === 'success'
                        ? 'text-[#16A34A]'
                        : 'text-[#072E33]'
                    }`}
                  >
                    {isAr ? item.messageAr : item.messageEn}
                  </p>
                  <p className="text-[11px] text-[#648185] mt-0.5">
                    {item.riderName} · {item.driverName}
                  </p>
                </div>
                <span className="font-mono-tabular text-[11px] text-[#648185] whitespace-nowrap shrink-0">
                  {item.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
