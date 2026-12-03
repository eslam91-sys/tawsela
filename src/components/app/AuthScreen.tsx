import React, { useEffect, useRef, useState } from 'react';
import {
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type {
  AuthMode,
  StudioLanguage,
  UserProfile,
  UserRole,
} from '../../types/tawseela.ts';
import {
  auth,
  createUserAccountInFirestore,
  fetchUserAccount,
  googleProvider,
} from '../../firebase.ts';
import {
  mapFirebaseAuthError,
  validateEmailAuthInput,
  validateOtpCode,
  validatePhoneAuthInput,
} from '../../utils/tawseela.ts';
import {
  TawseelaCarSvg,
  TawseelaLogo,
} from './TawseelaArtwork.tsx';

interface AuthScreenProps {
  lang: StudioLanguage;
  initialMode?: AuthMode;
  onToggleLanguage: () => void;
  onAuthenticated: (profile: UserProfile, firebaseUser: User) => void;
  onContinueAsGuest: () => void;
  onBackToSplash: () => void;
  onOpenAdminPortal?: () => void;
}

type FormChannel = 'email' | 'phone';

const GoogleMark: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-5 h-5 shrink-0"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({
  lang,
  initialMode = 'login',
  onToggleLanguage,
  onAuthenticated,
  onContinueAsGuest,
  onBackToSplash,
  onOpenAdminPortal,
}) => {
  const isAr = lang === 'ar';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [channel, setChannel] = useState<FormChannel>('email');
  const [role, setRole] = useState<UserRole>('rider');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');

  // Phone OTP state
  const [otpStep, setOtpStep] = useState<'phone' | 'verify'>('phone');
  const [otpCode, setOtpCode] = useState('');
  const [normalizedPhoneSent, setNormalizedPhoneSent] = useState('');
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaHostRef = useRef<HTMLDivElement | null>(null);

  // First-time Google role onboarding when signing in from Login tab
  const [pendingGoogleUser, setPendingGoogleUser] = useState<User | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const resetRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore recaptcha cleanup error
      }
      recaptchaRef.current = null;
    }
    if (recaptchaHostRef.current) {
      recaptchaHostRef.current.replaceChildren();
    }
  };

  useEffect(() => {
    return () => {
      resetRecaptcha();
    };
  }, []);

  const clearFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPendingGoogleUser(null);
    setOtpStep('phone');
    setOtpCode('');
    clearFeedback();
  };

  const handleChannelSwitch = (nextChannel: FormChannel) => {
    setChannel(nextChannel);
    setOtpStep('phone');
    setOtpCode('');
    clearFeedback();
  };

  const completeProfileAndEnter = async (
    user: User,
    provider: 'google' | 'email' | 'phone',
    chosenRole: UserRole,
    overrides?: {
      name?: string;
      phone?: string;
      vehicleModel?: string;
      vehiclePlate?: string;
    }
  ) => {
    const existing = await fetchUserAccount(user.uid).catch(() => null);
    if (existing) {
      onAuthenticated(existing, user);
      return;
    }

    const created = await createUserAccountInFirestore(user, {
      name:
        overrides?.name?.trim() ||
        fullName.trim() ||
        user.displayName ||
        (chosenRole === 'captain'
          ? isAr
            ? 'كابتن توصيلة'
            : 'Tawseela Captain'
          : isAr
          ? 'راكب توصيلة'
          : 'Tawseela Rider'),
      email: user.email || email.trim(),
      phone: overrides?.phone ?? (user.phoneNumber || phone.trim()),
      role: chosenRole,
      authProvider: provider,
      vehicleModel:
        chosenRole === 'captain'
          ? overrides?.vehicleModel ?? vehicleModel.trim()
          : '',
      vehiclePlate:
        chosenRole === 'captain'
          ? overrides?.vehiclePlate ?? vehiclePlate.trim()
          : '',
    });

    onAuthenticated(created, user);
  };

  const handleGoogleAuth = async () => {
    clearFeedback();

    if (mode === 'register' && role === 'captain') {
      if (vehicleModel.trim().length < 2 || vehiclePlate.trim().length < 3) {
        setErrorMessage(
          isAr
            ? 'يرجى إدخال نوع السيارة ورقم اللوحة قبل التسجيل ككابتن عبر جوجل.'
            : 'Please enter your vehicle model and license plate before registering as a Captain with Google.'
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const existing = await fetchUserAccount(user.uid).catch(() => null);

      if (existing) {
        onAuthenticated(existing, user);
        return;
      }

      if (mode === 'login') {
        // Ask first-time Google user to confirm Rider or Captain role
        setPendingGoogleUser(user);
        setFullName(user.displayName || '');
        setInfoMessage(
          isAr
            ? 'أهلاً بك في توصيلة! اختر نوع حسابك (راكب أو كابتن) لإكمال التسجيل.'
            : 'Welcome to Tawseela! Choose your account role (Rider or Captain) to finish setup.'
        );
        return;
      }

      await completeProfileAndEnter(user, 'google', role, {
        name: fullName.trim() || user.displayName || '',
        phone: phone.trim(),
        vehicleModel: vehicleModel.trim(),
        vehiclePlate: vehiclePlate.trim(),
      });
    } catch (err: unknown) {
      console.error('[Tawseela Auth Google]', err);
      const mapped = mapFirebaseAuthError(err, lang);
      setErrorMessage(mapped.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishPendingGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleUser) return;
    clearFeedback();

    if (role === 'captain') {
      if (vehicleModel.trim().length < 2) {
        setErrorMessage(
          isAr
            ? 'يرجى إدخال نوع وموديل السيارة للتسجيل ككابتن'
            : 'Please enter your vehicle model to register as a Captain'
        );
        return;
      }
      if (vehiclePlate.trim().length < 3) {
        setErrorMessage(
          isAr
            ? 'يرجى إدخال رقم لوحة السيارة للتسجيل ككابتن'
            : 'Please enter your license plate to register as a Captain'
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await completeProfileAndEnter(pendingGoogleUser, 'google', role, {
        name: fullName.trim() || pendingGoogleUser.displayName || '',
        phone: phone.trim(),
        vehicleModel: vehicleModel.trim(),
        vehiclePlate: vehiclePlate.trim(),
      });
    } catch (err: unknown) {
      console.error('[Tawseela Auth Google Onboarding]', err);
      const mapped = mapFirebaseAuthError(err, lang);
      setErrorMessage(mapped.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const validation = validateEmailAuthInput(
      {
        mode,
        name: fullName,
        email,
        password,
        phone,
        role,
        vehicleModel,
        vehiclePlate,
      },
      lang
    );

    if (!validation.valid) {
      setErrorMessage(validation.error ?? null);
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await completeProfileAndEnter(cred.user, 'email', role);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() }).catch(
            () => undefined
          );
        }
        await sendEmailVerification(cred.user).catch(() => undefined);
        await completeProfileAndEnter(cred.user, 'email', role, {
          name: fullName.trim(),
          phone: phone.trim(),
          vehicleModel: vehicleModel.trim(),
          vehiclePlate: vehiclePlate.trim(),
        });
      }
    } catch (err: unknown) {
      console.error('[Tawseela Auth Email]', err);
      const mapped = mapFirebaseAuthError(err, lang);
      setErrorMessage(mapped.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const validation = validatePhoneAuthInput(
      {
        mode,
        name: fullName,
        phone,
        role,
        vehicleModel,
        vehiclePlate,
      },
      lang
    );

    if (!validation.valid || !validation.normalizedPhone) {
      setErrorMessage(validation.error ?? null);
      return;
    }

    setIsSubmitting(true);
    try {
      resetRecaptcha();

      const host = recaptchaHostRef.current;
      if (!host) {
        throw new Error('auth/captcha-check-failed');
      }
      const mountNode = document.createElement('div');
      host.appendChild(mountNode);

      const verifier = new RecaptchaVerifier(auth, mountNode, {
        size: 'invisible',
        'expired-callback': () => {
          resetRecaptcha();
        },
      });
      recaptchaRef.current = verifier;

      const confirmation = await signInWithPhoneNumber(
        auth,
        validation.normalizedPhone,
        verifier
      );
      confirmationRef.current = confirmation;
      setNormalizedPhoneSent(validation.normalizedPhone);
      setOtpStep('verify');
      setInfoMessage(
        isAr
          ? `تم إرسال رمز التحقق برسالة SMS إلى ${validation.normalizedPhone}`
          : `Verification code sent via SMS to ${validation.normalizedPhone}`
      );
    } catch (err: unknown) {
      console.error('[Tawseela Auth Phone OTP]', err);
      resetRecaptcha();
      const mapped = mapFirebaseAuthError(err, lang);
      setErrorMessage(mapped.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const otpCheck = validateOtpCode(otpCode, lang);
    if (!otpCheck.valid) {
      setErrorMessage(otpCheck.error ?? null);
      return;
    }

    if (!confirmationRef.current) {
      setErrorMessage(
        isAr
          ? 'انتهت جلسة التحقق. يرجى إعادة إرسال الرمز.'
          : 'Verification session expired. Please resend the code.'
      );
      setOtpStep('phone');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await confirmationRef.current.confirm(otpCode.trim());
      await completeProfileAndEnter(cred.user, 'phone', role, {
        name: fullName.trim() || cred.user.displayName || '',
        phone: normalizedPhoneSent || cred.user.phoneNumber || phone.trim(),
        vehicleModel: vehicleModel.trim(),
        vehiclePlate: vehiclePlate.trim(),
      });
    } catch (err: unknown) {
      console.error('[Tawseela Auth Verify OTP]', err);
      const mapped = mapFirebaseAuthError(err, lang);
      setErrorMessage(mapped.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const RoleSelector = () => (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-[#3C5B5F]">
        {isAr ? 'اختر نوع الحساب' : 'Choose your account type'}
      </label>
      <div
        role="radiogroup"
        aria-label={isAr ? 'نوع الحساب' : 'Account role'}
        className="grid grid-cols-2 gap-3"
      >
        <button
          type="button"
          role="radio"
          aria-checked={role === 'rider'}
          onClick={() => {
            setRole('rider');
            clearFeedback();
          }}
          className={`min-h-[82px] p-3.5 rounded-2xl border text-start transition-all flex flex-col justify-between ${
            role === 'rider'
              ? 'bg-[#072F34] border-[#0E6B6D] text-white shadow-sm'
              : 'bg-[#F6F9F8] border-[#D4E1DF] text-[#072E33] hover:border-[#0E6B6D]/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                role === 'rider'
                  ? 'bg-[#0E6B6D] text-[#FBBF24]'
                  : 'bg-white text-[#0E6B6D] border border-[#DCE6E4]'
              }`}
            >
              <UserIcon className="w-4 h-4" />
            </span>
            {role === 'rider' && (
              <CheckCircle2 className="w-4 h-4 text-[#1CB5AE] shrink-0" />
            )}
          </div>
          <div className="mt-2">
            <p className="text-sm font-bold leading-tight">
              {isAr ? 'راكب' : 'Rider'}
            </p>
            <p
              className={`text-[11px] mt-0.5 leading-snug ${
                role === 'rider' ? 'text-[#A8CCCE]' : 'text-[#557478]'
              }`}
            >
              {isAr ? 'احجز مشوارك في ثوانٍ' : 'Book rides in seconds'}
            </p>
          </div>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={role === 'captain'}
          onClick={() => {
            setRole('captain');
            clearFeedback();
          }}
          className={`min-h-[82px] p-3.5 rounded-2xl border text-start transition-all flex flex-col justify-between ${
            role === 'captain'
              ? 'bg-[#072F34] border-[#F5820D] text-white shadow-sm'
              : 'bg-[#F6F9F8] border-[#D4E1DF] text-[#072E33] hover:border-[#F5820D]/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                role === 'captain'
                  ? 'bg-[#F5820D] text-[#072E33]'
                  : 'bg-white text-[#F5820D] border border-[#DCE6E4]'
              }`}
            >
              <Car className="w-4 h-4" />
            </span>
            {role === 'captain' && (
              <CheckCircle2 className="w-4 h-4 text-[#F5820D] shrink-0" />
            )}
          </div>
          <div className="mt-2">
            <p className="text-sm font-bold leading-tight">
              {isAr ? 'كابتن للرحلة' : 'Trip Captain'}
            </p>
            <p
              className={`text-[11px] mt-0.5 leading-snug ${
                role === 'captain' ? 'text-[#A8CCCE]' : 'text-[#557478]'
              }`}
            >
              {isAr ? 'استقبل الرحلات وحقق دخلك' : 'Accept trips & earn'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  const CaptainVehicleFields = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
      <div>
        <label
          htmlFor="auth-vehicle-model"
          className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
        >
          {isAr ? 'نوع وموديل السيارة' : 'Vehicle Model'}
        </label>
        <input
          id="auth-vehicle-model"
          type="text"
          maxLength={80}
          value={vehicleModel}
          onChange={(e) => setVehicleModel(e.target.value)}
          placeholder={isAr ? 'مثال: هيونداي إلنترا 2024' : 'e.g. Hyundai Elantra 2024'}
          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors"
        />
      </div>
      <div>
        <label
          htmlFor="auth-vehicle-plate"
          className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
        >
          {isAr ? 'رقم لوحة السيارة' : 'License Plate'}
        </label>
        <input
          id="auth-vehicle-plate"
          type="text"
          maxLength={32}
          value={vehiclePlate}
          onChange={(e) => setVehiclePlate(e.target.value)}
          placeholder={isAr ? 'مثال: س ط ن 4821' : 'e.g. ABC 4821'}
          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors"
        />
      </div>
    </div>
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="tawseela-auth-screen"
      className="min-h-screen bg-[#F5F7F6] text-[#072E33] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Brand Visual Showcase Column (Desktop 5 cols / Mobile compact banner) */}
      <aside className="relative lg:col-span-5 bg-gradient-to-br from-[#062C31] via-[#07363C] to-[#041A1E] text-white overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[200px] lg:min-h-screen">
        {/* Subtle radial ambient lighting behind the hero car */}
        <div
          className="absolute -bottom-24 inset-x-0 h-80 bg-[radial-gradient(ellipse_at_center,rgba(28,181,174,0.22)_0%,rgba(7,47,52,0)_70%)] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -top-20 -end-20 w-72 h-72 rounded-full bg-[#F5820D]/10 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Top Bar inside Brand Panel */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToSplash}
            className="focus:outline-none"
            aria-label="Tawseela"
          >
            <TawseelaLogo size="md" />
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#FBBF24]" />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </div>

        {/* Center Brand Message */}
        <div className="relative z-10 my-5 lg:my-auto space-y-4">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-balance">
            {mode === 'login'
              ? isAr
                ? 'أهلاً بعودتك إلى توصيلة'
                : 'Welcome back to Tawseela'
              : isAr
              ? 'ابدأ رحلتك معنا كراكب أو كابتن'
              : 'Start moving as a Rider or Captain'}
          </h1>
          <p className="text-sm sm:text-base text-[#B6D4D5] max-w-md leading-relaxed">
            {isAr
              ? 'سجّل دخولك بسرعة عبر جوجل (Gmail)، البريد الإلكتروني، أو رقم الموبايل واستمتع بحجز فوري وتتبع حي على خريطة القاهرة.'
              : 'Sign in swiftly with Google (Gmail), email, or your mobile number for instant booking and live route tracking.'}
          </p>

          <div className="hidden lg:block pt-6">
            <TawseelaCarSvg className="w-full max-w-xs mx-auto" />
          </div>
        </div>

        {/* Clean Unboxed Trust Line */}
        <div className="relative z-10 hidden lg:flex items-center gap-2 text-xs text-[#9CC2C4]">
          <ShieldCheck className="w-4 h-4 text-[#1CB5AE] shrink-0" />
          <span>
            {isAr
              ? 'مصادقة آمنة عبر Firebase · خرائط ومسارات حية · دعم للراكب والكابتن'
              : 'Secured by Firebase Auth · Live routes · Built for Riders & Captains'}
          </span>
        </div>
      </aside>

      {/* Main Interactive Authentication Form Column */}
      <main className="lg:col-span-7 flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-[#DCE6E4] shadow-sm p-6 sm:p-8 space-y-6">
          {/* Pending 1st-time Google Role Selection Flow */}
          {pendingGoogleUser ? (
            <form onSubmit={handleFinishPendingGoogle} className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[#072E33]">
                  {isAr ? 'أكمل إعداد حسابك' : 'Complete your account'}
                </h2>
                <p className="text-sm text-[#4F6D70]">
                  {pendingGoogleUser.email}
                </p>
              </div>

              {infoMessage && (
                <div
                  role="status"
                  className="rounded-xl bg-[#ECF8F7] border border-[#BFE6E2] px-3.5 py-2.5 text-xs text-[#0B4B4D] flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <RoleSelector />

              <div>
                <label
                  htmlFor="google-finish-name"
                  className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                >
                  {isAr ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  id="google-finish-name"
                  type="text"
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D] focus:bg-white"
                />
              </div>

              {role === 'captain' && <CaptainVehicleFields />}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[50px] rounded-2xl bg-[#0E6B6D] hover:bg-[#0B5A5C] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                <span>
                  {isAr ? 'حفظ والدخول إلى توصيلة' : 'Save & Enter Tawseela'}
                </span>
              </button>
            </form>
          ) : (
            <>
              {/* Mode Switcher Tabs: Login vs New User Registration */}
              <div
                role="tablist"
                aria-label={isAr ? 'تسجيل الدخول أو مستخدم جديد' : 'Login or Register'}
                className="grid grid-cols-2 p-1 rounded-2xl bg-[#EEF3F2]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => handleModeSwitch('login')}
                  className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[#072F34] text-white shadow-xs'
                      : 'text-[#48666A] hover:text-[#072E33]'
                  }`}
                >
                  {isAr ? 'تسجيل الدخول' : 'Sign In'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => handleModeSwitch('register')}
                  className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-[#072F34] text-white shadow-xs'
                      : 'text-[#48666A] hover:text-[#072E33]'
                  }`}
                >
                  {isAr ? 'مستخدم جديد' : 'Create Account'}
                </button>
              </div>

              {/* Heading */}
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#072E33]">
                  {mode === 'login'
                    ? isAr
                      ? 'سجّل دخولك إلى حسابك'
                      : 'Sign in to your account'
                    : isAr
                    ? 'إنشاء حساب جديد في توصيلة'
                    : 'Create your Tawseela account'}
                </h2>
                <p className="text-xs text-[#547377]">
                  {mode === 'login'
                    ? isAr
                      ? 'اختر الدخول بحساب جوجل، البريد الإلكتروني، أو رقم الموبايل'
                      : 'Continue with Google, email address, or mobile phone'
                    : isAr
                    ? 'حدّد دورك (راكب أو كابتن للرحلة) ثم أكمل التسجيل'
                    : 'Select Rider or Trip Captain, then choose your sign-up method'}
                </p>
              </div>

              {/* Role Selection on Registration */}
              {mode === 'register' && <RoleSelector />}

              {/* Error / Info Feedback */}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="rounded-xl bg-[#ECF8F7] border border-[#BFE6E2] px-3.5 py-2.5 text-xs text-[#0B4B4D] flex items-start gap-2 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {/* Google (Gmail) Auth Button */}
              <button
                type="button"
                onClick={() => void handleGoogleAuth()}
                disabled={isSubmitting}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-white hover:bg-[#F7FAF9] border border-[#C9D8D6] text-[#072E33] font-semibold text-sm flex items-center justify-center gap-3 shadow-2xs transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#0E6B6D]" />
                ) : (
                  <GoogleMark />
                )}
                <span>
                  {mode === 'login'
                    ? isAr
                      ? 'تسجيل الدخول عبر جوجل (Gmail)'
                      : 'Sign in with Google (Gmail)'
                    : role === 'captain'
                    ? isAr
                      ? 'التسجيل عبر جوجل (Gmail) ككابتن'
                      : 'Sign up with Google (Gmail) as Captain'
                    : isAr
                    ? 'التسجيل عبر جوجل (Gmail) كراكب'
                    : 'Sign up with Google (Gmail) as Rider'}
                </span>
              </button>

              {/* Divider */}
              <div className="relative flex items-center">
                <div className="flex-1 border-t border-[#E2EBEA]" />
                <span className="px-3 text-xs text-[#6B868A]">
                  {isAr ? 'أو باستخدام' : 'or continue with'}
                </span>
                <div className="flex-1 border-t border-[#E2EBEA]" />
              </div>

              {/* Channel Selector: Email vs Mobile Number */}
              <div
                role="tablist"
                aria-label={isAr ? 'طريقة المصادقة' : 'Authentication method'}
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'email'}
                  onClick={() => handleChannelSwitch('email')}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    channel === 'email'
                      ? 'bg-[#EAF5F4] border-[#0E6B6D] text-[#072E33]'
                      : 'bg-white border-[#DCE6E4] text-[#557478] hover:text-[#072E33]'
                  }`}
                >
                  <Mail className="w-4 h-4 text-[#0E6B6D]" />
                  <span>{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'phone'}
                  onClick={() => handleChannelSwitch('phone')}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    channel === 'phone'
                      ? 'bg-[#EAF5F4] border-[#0E6B6D] text-[#072E33]'
                      : 'bg-white border-[#DCE6E4] text-[#557478] hover:text-[#072E33]'
                  }`}
                >
                  <Phone className="w-4 h-4 text-[#F5820D]" />
                  <span>{isAr ? 'رقم الموبايل' : 'Mobile Number'}</span>
                </button>
              </div>

              {/* Email & Password Form */}
              {channel === 'email' && (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {mode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                      >
                        {isAr ? 'الاسم الكامل' : 'Full Name'}
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        maxLength={80}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isAr ? 'أحمد سامي' : 'Ahmed Samy'}
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                    >
                      {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                    </label>
                    <div dir="ltr" className="relative">
                      <Mail className="w-4 h-4 text-[#6B868A] absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                      <input
                        id="auth-email"
                        type="email"
                        dir="ltr"
                        maxLength={160}
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors text-left"
                      />
                    </div>
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-optional-phone"
                        className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                      >
                        {isAr
                          ? 'رقم الموبايل (اختياري للتواصل أثناء الرحلة)'
                          : 'Mobile Number (optional for trip contact)'}
                      </label>
                      <div dir="ltr" className="relative">
                        <Phone className="w-4 h-4 text-[#6B868A] absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                        <input
                          id="auth-optional-phone"
                          type="tel"
                          dir="ltr"
                          maxLength={32}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+20 100 123 4567"
                          className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors font-mono-tabular text-left"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                    >
                      {isAr ? 'كلمة المرور' : 'Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#6B868A] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          mode === 'login' ? 'current-password' : 'new-password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          isAr ? '6 أحرف على الأقل' : 'At least 6 characters'
                        }
                        className="w-full min-h-[46px] ps-10 pe-11 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? isAr
                              ? 'إخفاء كلمة المرور'
                              : 'Hide password'
                            : isAr
                            ? 'إظهار كلمة المرور'
                            : 'Show password'
                        }
                        className="absolute top-1/2 -translate-y-1/2 end-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#557478] hover:text-[#072E33]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === 'register' && role === 'captain' && (
                    <CaptainVehicleFields />
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[50px] rounded-2xl bg-[#0E6B6D] hover:bg-[#0B5A5C] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    {isSubmitting && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {mode === 'login'
                        ? isAr
                          ? 'تسجيل الدخول بالبريد الإلكتروني'
                          : 'Sign In with Email'
                        : role === 'captain'
                        ? isAr
                          ? 'إنشاء حساب كابتن'
                          : 'Register as Captain'
                        : isAr
                        ? 'إنشاء حساب راكب'
                        : 'Register as Rider'}
                    </span>
                  </button>
                </form>
              )}

              {/* Phone Number + OTP Form */}
              {channel === 'phone' && otpStep === 'phone' && (
                <form onSubmit={handleSendPhoneOtp} className="space-y-4">
                  {mode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-phone-name"
                        className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                      >
                        {isAr ? 'الاسم الكامل' : 'Full Name'}
                      </label>
                      <input
                        id="auth-phone-name"
                        type="text"
                        maxLength={80}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isAr ? 'أحمد سامي' : 'Ahmed Samy'}
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-mobile-number"
                      className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                    >
                      {isAr ? 'رقم الموبايل' : 'Mobile Number'}
                    </label>
                    <div dir="ltr" className="relative">
                      <Phone className="w-4 h-4 text-[#6B868A] absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                      <input
                        id="auth-mobile-number"
                        type="tel"
                        dir="ltr"
                        maxLength={32}
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01001234567 / +201001234567"
                        className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none focus:border-[#0E6B6D] focus:bg-white transition-colors font-mono-tabular text-left"
                      />
                    </div>
                    <p className="text-[11px] text-[#648185] mt-1">
                      {isAr
                        ? 'يمكنك كتابة الرقم المصري مباشرة (010...) أو الصيغة الدولية (+20...)'
                        : 'Enter Egyptian format (010...) or international format (+20...)'}
                    </p>
                  </div>

                  {mode === 'register' && role === 'captain' && (
                    <CaptainVehicleFields />
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[50px] rounded-2xl bg-[#F5820D] hover:bg-[#DF7408] disabled:opacity-60 text-[#072E33] font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    {isSubmitting && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {isAr
                        ? 'إرسال رمز التحقق (SMS)'
                        : 'Send SMS Verification Code'}
                    </span>
                  </button>
                </form>
              )}

              {/* Phone OTP Code Verification Step */}
              {channel === 'phone' && otpStep === 'verify' && (
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-otp-code"
                      className="block text-xs font-semibold text-[#3C5B5F] mb-1.5"
                    >
                      {isAr
                        ? `رمز التحقق المرسل إلى ${normalizedPhoneSent}`
                        : `Verification code sent to ${normalizedPhoneSent}`}
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#6B868A] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                      <input
                        id="auth-otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        dir="ltr"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-full min-h-[48px] ps-10 pe-3.5 rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] text-base tracking-[0.25em] font-bold font-mono-tabular text-[#072E33] focus:outline-none focus:border-[#0E6B6D] focus:bg-white text-start"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[50px] rounded-2xl bg-[#0E6B6D] hover:bg-[#0B5A5C] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    {isSubmitting && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {isAr ? 'تأكيد الرمز والدخول' : 'Verify & Continue'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('phone');
                      setOtpCode('');
                      clearFeedback();
                    }}
                    className="w-full min-h-[40px] text-xs font-semibold text-[#0E6B6D] hover:underline"
                  >
                    {isAr ? 'تغيير رقم الموبايل' : 'Change mobile number'}
                  </button>
                </form>
              )}

              {/* Footer Actions: Switch Mode + Guest Preview */}
              <div className="pt-2 border-t border-[#E8EFEF] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    handleModeSwitch(mode === 'login' ? 'register' : 'login')
                  }
                  className="font-semibold text-[#0E6B6D] hover:underline min-h-[36px] inline-flex items-center"
                >
                  {mode === 'login'
                    ? isAr
                      ? 'ليس لديك حساب؟ سجّل كمستخدم جديد'
                      : 'New to Tawseela? Create an account'
                    : isAr
                    ? 'لديك حساب بالفعل؟ تسجيل الدخول'
                    : 'Already have an account? Sign in'}
                </button>

                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="text-[#557478] hover:text-[#072E33] font-medium min-h-[36px] inline-flex items-center gap-1"
                >
                  <span>
                    {isAr ? 'معاينة كضيف' : 'Guest preview'}
                  </span>
                  {isAr ? (
                    <ArrowLeft className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </>
          )}

          {/* Dedicated invisible reCAPTCHA mount for Firebase Phone Auth */}
          <div ref={recaptchaHostRef} id="tawseela-recaptcha-container" />

          {/* Discreet Admin Portal Entry at the bottom of Login Screen */}
          {onOpenAdminPortal && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                data-testid="auth-admin-portal-link"
                onClick={onOpenAdminPortal}
                className="min-h-[34px] px-3 rounded-lg text-[11px] font-medium text-[#7A9497] hover:text-[#072E33] hover:bg-[#EEF4F3] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isAr ? 'بوابة الإدارة' : 'Admin Portal'}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
