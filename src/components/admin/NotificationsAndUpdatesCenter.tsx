import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Save, Send, Smartphone } from 'lucide-react';
import {
  AppPlatform,
  NotificationAudience,
  type AppReleaseConfig,
  type BroadcastNotificationRecord,
} from '../../types.ts';
import { Can } from '../../config/permissions.ts';
import { notificationsApi } from '../../services/api.ts';

export interface NotificationsAndUpdatesCenterProps {
  adminRole: string;
}

const AUDIENCE_LABELS: Record<NotificationAudience, string> = {
  [NotificationAudience.ALL]: 'جميع المستخدمين',
  [NotificationAudience.RIDERS]: 'العملاء فقط',
  [NotificationAudience.DRIVERS]: 'الكباتن فقط',
  [NotificationAudience.VIP_RIDERS]: 'عملاء VIP',
};

export const NotificationsAndUpdatesCenter: React.FC<
  NotificationsAndUpdatesCenterProps
> = ({ adminRole }) => {
  const [history, setHistory] = useState<BroadcastNotificationRecord[]>([]);
  const [releases, setReleases] = useState<AppReleaseConfig[]>([]);
  const [loading, setLoading] = useState(true);

  // Composer state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<NotificationAudience>(
    NotificationAudience.ALL
  );
  const [channel, setChannel] = useState<'push' | 'in-app' | 'sms'>('push');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sendLockRef = useRef(false);

  // Release save feedback
  const [releaseFeedback, setReleaseFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      notificationsApi.listHistory(),
      notificationsApi.getReleases(),
    ]).then(([histRes, relRes]) => {
      if (!active) return;
      setHistory(histRes.data);
      setReleases(relRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendLockRef.current) return;

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 3 || cleanBody.length < 6) {
      setSendError('يرجى إدخال عنوان واضح ونص رسالة لا يقل عن 6 أحرف.');
      return;
    }

    sendLockRef.current = true;
    setSending(true);
    setSendError(null);
    setSendSuccess(null);

    try {
      const res = await notificationsApi.sendBroadcast({
        title: cleanTitle,
        body: cleanBody,
        audience,
        channel,
      });
      setHistory((prev) => [res.data, ...prev]);
      setTitle('');
      setBody('');
      setSendSuccess(
        `تم إرسال الإشعار بنجاح إلى ${res.data.deliveredCount.toLocaleString('en-US')} مستخدم.`
      );
    } finally {
      sendLockRef.current = false;
      setSending(false);
    }
  };

  const handleReleaseChange = (
    platform: AppPlatform,
    patch: Partial<AppReleaseConfig>
  ) => {
    setReleases((prev) =>
      prev.map((rel) =>
        rel.platform === platform ? { ...rel, ...patch } : rel
      )
    );
  };

  const handleSaveRelease = async (rel: AppReleaseConfig) => {
    const res = await notificationsApi.updateRelease(rel);
    setReleases((prev) =>
      prev.map((item) => (item.platform === rel.platform ? res.data : item))
    );
    setReleaseFeedback(
      `تم تحديث إعدادات إصدار ${
        rel.platform === AppPlatform.ANDROID ? 'Android' : 'iOS'
      } (${rel.latestVersion}) بنجاح.`
    );
  };

  if (loading) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
        جارٍ تحميل مركز الإشعارات وإصدارات التطبيق...
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      data-testid="admin-tab-notifications"
    >
      {/* Left Column: Broadcast Composer + History */}
      <div className="xl:col-span-7 space-y-5">
        <Can
          role={adminRole}
          permission="send_notifications"
          fallback={
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 text-xs text-zinc-500">
              صلاحياتك الحالية لا تسمح ببث الإشعارات الجماعية.
            </div>
          }
        >
          <form
            onSubmit={handleSendBroadcast}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4"
            data-testid="broadcast-form"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-zinc-100">
                  إرسال إشعار جماعي فوري
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  بث إشعارات Push أو رسائل داخل التطبيق للعملاء والكباتن
                </p>
              </div>
              <Bell className="w-4 h-4 text-emerald-400" />
            </div>

            {sendError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {sendError}
              </p>
            )}
            {sendSuccess && (
              <p
                data-testid="broadcast-sent-banner"
                className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{sendSuccess}</span>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300" htmlFor="notif-audience">
                  الفئة المستهدفة
                </label>
                <select
                  id="notif-audience"
                  value={audience}
                  onChange={(e) =>
                    setAudience(e.target.value as NotificationAudience)
                  }
                  className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                >
                  {Object.values(NotificationAudience).map((aud) => (
                    <option key={aud} value={aud}>
                      {AUDIENCE_LABELS[aud]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300" htmlFor="notif-channel">
                  قناة الإرسال
                </label>
                <select
                  id="notif-channel"
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as 'push' | 'in-app' | 'sms')
                  }
                  className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="push">إشعار فوري (FCM Push)</option>
                  <option value="in-app">تنبيه داخل التطبيق</option>
                  <option value="sms">رسالة نصية (SMS)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300" htmlFor="notif-title">
                عنوان الإشعار
              </label>
              <input
                id="notif-title"
                data-testid="notif-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مكافأة إضافية لكباتن الفترة المسائية"
                className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300" htmlFor="notif-body">
                نص الرسالة
              </label>
              <textarea
                id="notif-body"
                data-testid="notif-body-input"
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب نص الإشعار المختصر والواضح..."
                className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              data-testid="notif-send-btn"
              disabled={sending}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? 'جارٍ الإرسال...' : 'إرسال الإشعار الآن'}</span>
            </button>
          </form>
        </Can>

        {/* Broadcast History */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800">
            <h3 className="text-sm font-bold text-zinc-100">
              سجل الإشعارات المرسلة ({history.length})
            </h3>
          </div>
          <div className="divide-y divide-zinc-800/80" data-testid="broadcast-history-list">
            {history.map((item) => (
              <div key={item.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="font-bold text-zinc-100">{item.title}</p>
                  <span className="text-[11px] text-zinc-500 shrink-0">
                    {item.sentAt}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.body}</p>
                <p className="text-[11px] text-zinc-500">
                  {AUDIENCE_LABELS[item.audience]} ·{' '}
                  <span className="font-mono-tabular text-emerald-400">
                    {item.deliveredCount.toLocaleString('en-US')}
                  </span>{' '}
                  مستلم
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right Column: Mobile App Releases & Force Update Control */}
      <div className="xl:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              التحكم في إصدارات التطبيق (OTA / Force Update)
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              إدارة الحد الأدنى للإصدار ووضع الصيانة لتطبيقات Android و iOS
            </p>
          </div>
          <Smartphone className="w-4 h-4 text-zinc-400" />
        </div>

        {releaseFeedback && (
          <div
            role="status"
            data-testid="release-saved-banner"
            className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300"
          >
            {releaseFeedback}
          </div>
        )}

        {releases.map((rel) => (
          <section
            key={rel.platform}
            data-testid={`release-card-${rel.platform}`}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-zinc-100">
                {rel.platform === AppPlatform.ANDROID
                  ? 'تطبيق Android (APK / Play)'
                  : 'تطبيق iOS (App Store)'}
              </h3>
              <span className="text-[11px] text-zinc-500 font-mono-tabular">
                آخر تحديث: {rel.updatedAt}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 block">
                  أحدث إصدار
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={rel.latestVersion}
                  onChange={(e) =>
                    handleReleaseChange(rel.platform, {
                      latestVersion: e.target.value,
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 block">
                  الحد الأدنى المدعوم
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={rel.minSupportedVersion}
                  onChange={(e) =>
                    handleReleaseChange(rel.platform, {
                      minSupportedVersion: e.target.value,
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rel.forceUpdate}
                  onChange={(e) =>
                    handleReleaseChange(rel.platform, {
                      forceUpdate: e.target.checked,
                    })
                  }
                  className="accent-emerald-500"
                />
                <span>فرض التحديث الإجباري</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rel.maintenanceMode}
                  onChange={(e) =>
                    handleReleaseChange(rel.platform, {
                      maintenanceMode: e.target.checked,
                    })
                  }
                  className="accent-amber-500"
                />
                <span>تفعيل وضع الصيانة</span>
              </label>
            </div>

            <Can role={adminRole} permission="manage_app_updates">
              <button
                type="button"
                data-testid={`save-release-${rel.platform}`}
                onClick={() => void handleSaveRelease(rel)}
                className="min-h-[38px] px-4 rounded-xl bg-zinc-950 border border-zinc-700 hover:border-emerald-500/60 text-zinc-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                <span>حفظ سياسة الإصدار</span>
              </button>
            </Can>
          </section>
        ))}
      </div>
    </div>
  );
};
