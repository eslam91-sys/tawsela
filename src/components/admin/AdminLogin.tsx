import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DEMO_ADMIN_ACCESS_CODE,
  DEMO_ADMIN_EMAIL,
  persistAdminSession,
  verifyAdminCredentials,
  type AdminAuthSession,
} from '../../utils/adminAuth.ts';

export interface AdminLoginProps {
  onLoginSuccess: (session: AdminAuthSession) => void;
  onExitToApp: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onLoginSuccess,
  onExitToApp,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const handleFillDemoCredentials = () => {
    setEmail(DEMO_ADMIN_EMAIL);
    setPassword(DEMO_ADMIN_ACCESS_CODE);
    setErrorMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    setErrorMessage(null);

    const verification = verifyAdminCredentials(email, password);
    if (!verification.valid || !verification.session) {
      setErrorMessage(
        verification.errorAr ?? 'تعذر التحقق من بيانات المشرف. يرجى المحاولة مجدداً.'
      );
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    persistAdminSession(verification.session);
    onLoginSuccess(verification.session);

    window.setTimeout(() => {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }, 450);
  };

  return (
    <div
      dir="rtl"
      data-testid="admin-login-screen"
      className="min-h-screen w-full bg-zinc-950 text-zinc-100 flex flex-col justify-between relative overflow-hidden"
    >
      {/* Subtle architectural dark grid & restrained emerald ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.09)_0%,rgba(9,9,11,0)_60%)]"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap">
            توصيلة · بوابة الإدارة
          </span>
        </div>

        <button
          type="button"
          onClick={onExitToApp}
          className="min-h-[40px] px-3.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-900 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-zinc-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة لتطبيق توصيلة</span>
        </button>
      </header>

      {/* Centered Authentication Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-7 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
          {/* Card Header */}
          <div className="space-y-3 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-zinc-50 tracking-tight">
                تسجيل دخول المشرف
              </h1>
              <p className="text-sm text-zinc-400 leading-relaxed">
                بوابة الإدارة المركزية لمنصة توصيلة — مخصصة لصلاحيات المشرف العام
              </p>
            </div>
          </div>

          {/* Error Feedback */}
          {errorMessage && (
            <div
              role="alert"
              data-testid="admin-login-error"
              className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300 flex items-start gap-2.5 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-zinc-300"
              >
                البريد الإلكتروني للمشرف
              </label>
              <div dir="ltr" className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                <input
                  id="admin-login-email"
                  data-testid="admin-login-email"
                  type="email"
                  dir="ltr"
                  autoComplete="username"
                  maxLength={120}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="admin@tawwseela.com"
                  className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors text-left"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-zinc-300"
              >
                كلمة المرور
              </label>
              <div dir="ltr" className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                <input
                  id="admin-login-password"
                  data-testid="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  maxLength={120}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors text-left"
                />
                <button
                  type="button"
                  data-testid="admin-toggle-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute top-1/2 -translate-y-1/2 right-1.5 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="admin-login-submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {isSubmitting ? 'جاري التحقق من الجلسة...' : 'تسجيل الدخول إلى لوحة التحكم'}
              </span>
            </button>
          </form>

          {/* Divider + Quick Demo Credentials Fill (DEV only) */}
          {import.meta.env.DEV && (
            <div className="pt-4 border-t border-zinc-800 space-y-3">
              <button
                type="button"
                data-testid="admin-fill-demo-btn"
                onClick={handleFillDemoCredentials}
                className="w-full min-h-[42px] px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>ملء بيانات المشرف التجريبية</span>
              </button>

              <div className="flex items-center justify-between text-[11px] text-zinc-500 px-1">
                <span>الصلاحية: SUPER_ADMIN</span>
                <span dir="ltr" className="font-mono-tabular text-zinc-400">
                  admin@tawwseela.com
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 py-4 px-6 text-center text-xs text-zinc-600">
        منصة توصيلة للعمليات والإدارة · جلسة مستقلة ومحمية (RBAC Route Guard)
      </footer>
    </div>
  );
};
