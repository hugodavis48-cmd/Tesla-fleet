import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  ShieldCheck,
  Shield,
  ArrowRight,
  ArrowLeft,
  Gift,
  Sparkles,
  Eye,
  EyeOff,
  MapPin,
  Check,
  AlertCircle,
  Loader2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onNavigateToAdmin?: () => void;
}

type AuthModalMode = 'login' | 'register' | 'verify_email' | 'forgot_request' | 'forgot_confirm';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onNavigateToAdmin,
}) => {
  const {
    login,
    demoCustomerLogin,
    register,
    signUpWithGoogle,
    verifyEmailCode,
    resendVerificationCode,
    requestPasswordReset,
    confirmPasswordReset,
    authSecurityConfig,
    pendingVerificationEmail,
    setPendingVerificationEmail,
    welcomeFreeSpinsCount,
    promoPopupConfig,
  } = useApp();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [location, setLocation] = useState('Fremont, CA');
  const [preferredCenter, setPreferredCenter] = useState('Apex Fremont Technology Center');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [ageConfirmed18Plus, setAgeConfirmed18Plus] = useState(false);

  const [referralCode, setReferralCode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('ref') || '';
    }
    return '';
  });

  useEffect(() => {
    if (isOpen) {
      if (pendingVerificationEmail) {
        setEmail(pendingVerificationEmail);
        setMode('verify_email');
        setOtpCode('');
        setInfoMessage(`Enter the 6-digit security verification code emailed to ${pendingVerificationEmail}.`);
      } else {
        setMode(initialMode);
        setInfoMessage(null);
      }
      setErrorMessage(null);
      setAgeConfirmed18Plus(false);
    }
  }, [isOpen, initialMode, pendingVerificationEmail]);

  if (!isOpen) return null;

  const isLengthValid = password.length >= 8;
  const hasMixedChars =
    /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password) && /[a-zA-Z]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (mode === 'login') {
      if (!email.trim() || !password) {
        setErrorMessage('Please enter both your email address and password.');
        return;
      }
      setIsLoading(true);
      const res = await login(email.trim(), password);
      setIsLoading(false);
      if (res.success) {
        onClose();
      } else if (res.requiresEmailVerification) {
        setEmail(res.verificationEmail || email.trim().toLowerCase());
        setOtpCode('');
        setMode('verify_email');
        setInfoMessage(
          res.error ||
            `Email verification required. Check ${res.verificationEmail || email.trim()} for your 6-digit code.`
        );
      } else {
        setErrorMessage(
          res.error || 'Invalid customer credentials, rate-limited account, or restricted portal.'
        );
      }
      return;
    }

    if (mode === 'register') {
      if (!name.trim() || !email.trim()) {
        setErrorMessage('Full name and email are required.');
        return;
      }
      if (!isLengthValid || !hasMixedChars) {
        setErrorMessage(
          'Password must contain at least 8 characters including letters plus a number or symbol.'
        );
        return;
      }
      if (!ageConfirmed18Plus) {
        setErrorMessage('Please confirm that you are 18 years or older to register on this platform.');
        return;
      }
      setIsLoading(true);
      const res = await register(
        name.trim(),
        email.trim(),
        password,
        phone.trim(),
        referralCode.trim(),
        'Tesla owner & performance driving enthusiast.',
        location,
        preferredCenter,
        true
      );
      setIsLoading(false);
      if (res.success && res.requiresEmailVerification) {
        setEmail(res.verificationEmail || email.trim().toLowerCase());
        setOtpCode('');
        setMode('verify_email');
        setInfoMessage(
          `Account created! Enter the 6-digit code sent to ${res.verificationEmail || email.trim()} to unlock your dashboard & spins.`
        );
      } else if (res.success) {
        onClose();
      } else {
        setErrorMessage(
          res.error || 'Account registration failed. Please try a different email or check inputs.'
        );
      }
      return;
    }

    if (mode === 'verify_email') {
      if (!email.trim() || !/^\d{6}$/.test(otpCode.replace(/\s+/g, ''))) {
        setErrorMessage('Please enter the 6-digit verification code sent to your email.');
        return;
      }
      setIsLoading(true);
      const res = await verifyEmailCode(email.trim(), otpCode.replace(/\s+/g, ''));
      setIsLoading(false);
      if (res.success) {
        setOtpCode('');
        onClose();
      } else {
        setErrorMessage(res.error || 'Verification failed. Check your code and retry.');
      }
      return;
    }

    if (mode === 'forgot_request') {
      if (!email.trim() || !email.includes('@')) {
        setErrorMessage('Enter the email address associated with your Apex account.');
        return;
      }
      setIsLoading(true);
      const res = await requestPasswordReset(email.trim());
      setIsLoading(false);
      if (res.success) {
        setOtpCode('');
        setPassword('');
        setConfirmNewPassword('');
        setMode('forgot_confirm');
        setInfoMessage(
          res.message ||
            `If an eligible account matches ${email.trim()}, a 6-digit reset code was sent.`
        );
      } else {
        setErrorMessage(res.error || 'Unable to send password reset code.');
      }
      return;
    }

    if (mode === 'forgot_confirm') {
      if (!email.trim() || !/^\d{6}$/.test(otpCode.replace(/\s+/g, ''))) {
        setErrorMessage('Enter the 6-digit reset code emailed to you.');
        return;
      }
      if (!isLengthValid || !hasMixedChars) {
        setErrorMessage(
          'New password must contain at least 8 characters including letters plus a number or symbol.'
        );
        return;
      }
      if (password !== confirmNewPassword) {
        setErrorMessage('New password and confirmation do not match.');
        return;
      }
      setIsLoading(true);
      const res = await confirmPasswordReset(email.trim(), otpCode.replace(/\s+/g, ''), password);
      setIsLoading(false);
      if (res.success) {
        setOtpCode('');
        setPassword('');
        setConfirmNewPassword('');
        setMode('login');
        setInfoMessage(res.message || 'Password updated! Sign in with your new password.');
      } else {
        setErrorMessage(res.error || 'Could not reset password.');
      }
    }
  };

  const handleResendOtp = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsResendingOtp(true);
    const res =
      mode === 'forgot_confirm'
        ? await requestPasswordReset(email.trim())
        : await resendVerificationCode(email.trim());
    setIsResendingOtp(false);
    if (res.success) {
      setInfoMessage(res.message || `Fresh 6-digit security code dispatched to ${email.trim()}.`);
    } else if (res.error) {
      setErrorMessage(res.error);
    }
  };

  const handleDemoCustomerLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const ok = await demoCustomerLogin();
    setIsLoading(false);
    if (ok) {
      onClose();
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    if (mode === 'register' && !ageConfirmed18Plus) {
      setErrorMessage('Please confirm the 18+ age verification box below before signing up with Google.');
      return;
    }
    setIsGoogleLoading(true);
    const result = await signUpWithGoogle(referralCode, mode === 'register' ? ageConfirmed18Plus : true);
    setIsGoogleLoading(false);
    if (result.success) {
      onClose();
    } else if (result.error) {
      setErrorMessage(result.error);
    }
  };

  const modalHeading =
    mode === 'login'
      ? 'Tesla Customer Sign In'
      : mode === 'register'
      ? 'Create Aptfleet Account'
      : mode === 'verify_email'
      ? 'Verify Email Security Code'
      : 'Secure Password Recovery';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-red-500/30 rounded-3xl shadow-2xl overflow-hidden text-zinc-100 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-red-950/70 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-500 font-bold text-sm shadow-inner">
              T
            </div>
            <div>
              <h3 className="font-heading font-black text-lg text-white tracking-wide">
                {modalHeading}
              </h3>
              <p className="text-xs text-zinc-400">
                {mode === 'verify_email' || mode.startsWith('forgot')
                  ? '6-digit SHA-256 OTP protection & anti-brute-force enforcement'
                  : 'Personalized dashboard, service history & session security'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPendingVerificationEmail(null);
              onClose();
            }}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher (Login / Sign Up) */}
        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 p-1.5 mx-6 mt-4 mb-2 bg-zinc-900/90 rounded-xl border border-zinc-800 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Info Banner */}
        {infoMessage && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-sky-950/60 border border-sky-500/40 flex items-start gap-2.5 text-xs text-sky-200 animate-in fade-in">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{infoMessage}</p>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="mx-6 mt-2 p-3 rounded-xl bg-red-950/60 border border-red-500/50 flex flex-col gap-2 text-xs text-red-200 animate-in fade-in">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
            {onNavigateToAdmin && errorMessage.includes('/admin') && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateToAdmin();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] transition cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Open /admin Gateway</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 pt-3 space-y-4 overflow-y-auto">
          {(mode === 'login' || mode === 'register') && authSecurityConfig.googleAuthEnabled === true && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={isLoading || isGoogleLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-sm shadow-md flex items-center justify-center gap-2.5 transition disabled:opacity-50 cursor-pointer border border-zinc-200"
              >
                {isGoogleLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-700" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>{mode === 'register' ? 'Sign up with Google' : 'Continue with Google'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-zinc-800" />
                <span className="text-[10px] uppercase tracking-wider font-mono text-zinc-500">
                  or continue with email
                </span>
                <div className="h-px flex-1 bg-zinc-800" />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Full Legal Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={name ?? ''}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Vance"
                  className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-zinc-300 block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email ?? ''}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={mode === 'verify_email' && Boolean(pendingVerificationEmail)}
                placeholder="you@domain.com"
                className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
              />
            </div>
          </div>

          {(mode === 'verify_email' || mode === 'forgot_confirm') && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-zinc-300">
                  6-Digit Email Security Code (Expires in {authSecurityConfig.verificationCodeTtlMinutes ?? 20} mins)
                </label>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResendingOtp}
                  className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isResendingOtp ? 'animate-spin' : ''}`} />
                  <span>{isResendingOtp ? 'Sending...' : 'Resend Code'}</span>
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-3 text-emerald-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpCode ?? ''}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code (20m TTL)"
                  className="w-full bg-zinc-900/90 border border-emerald-500/40 rounded-xl pl-9 pr-3 py-2.5 text-base tracking-[0.35em] font-mono text-white placeholder:tracking-normal placeholder:text-xs placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot_confirm') && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-zinc-300">
                  {mode === 'forgot_confirm' ? 'New Password' : 'Password'}
                </label>
                {mode === 'login' && authSecurityConfig.passwordResetEnabled !== false && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setInfoMessage(null);
                      setMode('forgot_request');
                    }}
                    className="text-[11px] text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password ?? ''}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register' || mode === 'forgot_confirm'
                      ? 'Minimum 8 chars (letters + number/symbol)'
                      : 'Enter your password'
                  }
                  className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-zinc-400 hover:text-white cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {(mode === 'register' || mode === 'forgot_confirm') && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px]">
                    <div
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                        isLengthValid
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {isLengthValid ? <Check className="w-2.5 h-2.5" /> : '•'}
                    </div>
                    <span className={isLengthValid ? 'text-emerald-400' : 'text-zinc-500'}>
                      At least 8 characters long
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <div
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                        hasMixedChars
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {hasMixedChars ? <Check className="w-2.5 h-2.5" /> : '•'}
                    </div>
                    <span className={hasMixedChars ? 'text-emerald-400' : 'text-zinc-500'}>
                      Letters plus a number or symbol
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'forgot_confirm' && (
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmNewPassword ?? ''}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-zinc-300 block mb-1">Phone Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={phone ?? ''}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300 block mb-1">Location</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                    <input
                      type="text"
                      value={location ?? ''}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Austin, TX"
                      className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1">
                  Preferred Apex Service Center
                </label>
                <select
                  value={preferredCenter ?? 'Apex Fremont Technology Center'}
                  onChange={(e) => setPreferredCenter(e.target.value)}
                  className="w-full bg-zinc-900/90 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  <option value="Apex Fremont Technology Center">Apex Fremont Technology Center (CA)</option>
                  <option value="Apex Austin Gigafactory Hub">Apex Austin Gigafactory Hub (TX)</option>
                  <option value="Apex Nevada Battery Operations">Apex Nevada Battery Operations (NV)</option>
                  <option value="Apex Berlin Super-Hub Europe">Apex Berlin Super-Hub (Europe)</option>
                  <option value="Apex Mobile Ranger Dispatch">Apex Mobile Ranger (Doorstep Service)</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-medium text-zinc-300">Invite / Referral Code (Optional)</label>
                  <span className="text-emerald-400 font-semibold text-[11px]">
                    +$25 Credit &amp; {welcomeFreeSpinsCount + 2} Spins
                  </span>
                </div>
                <div className="relative">
                  <Gift className="w-4 h-4 absolute left-3 top-3 text-emerald-400" />
                  <input
                    type="text"
                    value={referralCode ?? ''}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="e.g. APEX-ALEX-99"
                    className="w-full bg-zinc-900/90 border border-emerald-500/40 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white font-mono placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {referralCode && (
                  <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>Referral bonus active: $25 welcome service credit applied!</span>
                  </p>
                )}
              </div>

              <label
                htmlFor="signup-age-18-plus"
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition select-none ${
                  ageConfirmed18Plus
                    ? 'bg-emerald-950/35 border-emerald-500/50 text-zinc-100'
                    : 'bg-zinc-900/90 border-amber-500/40 text-zinc-300 hover:border-amber-400/70'
                }`}
              >
                <input
                  id="signup-age-18-plus"
                  type="checkbox"
                  checked={ageConfirmed18Plus}
                  onChange={(e) => {
                    setAgeConfirmed18Plus(e.target.checked);
                    if (e.target.checked && errorMessage?.includes('18')) {
                      setErrorMessage(null);
                    }
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-600 accent-emerald-500 cursor-pointer"
                />
                <span className="text-[11px] leading-relaxed">
                  <span className="font-bold text-white">18+ Eligibility Required:</span>{' '}
                  I confirm that I am <span className="font-semibold text-amber-300">18 years of age or older</span>. This platform and its financial management investment plans are strictly for adults 18+ above. I have read and accept the{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onClose();
                      window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'disclaimer' }));
                    }}
                    className="underline font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    Risk Disclaimer &amp; Disclosures
                  </button>
                  .
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-heading font-bold text-sm shadow-lg shadow-red-900/40 flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Security...</span>
              </>
            ) : (
              <>
                <span>
                  {mode === 'login'
                    ? 'Access Personalized Dashboard'
                    : mode === 'register'
                    ? promoPopupConfig.requireTaskCompletionForFreeSpins !== false
                      ? referralCode
                        ? `Create Account (+$25 & Unlock Tasks · ${welcomeFreeSpinsCount + 2} Spins)`
                        : `Create Account & Unlock Tasks (${welcomeFreeSpinsCount} Spins)`
                      : referralCode
                      ? `Create Account & Claim $25 + ${welcomeFreeSpinsCount + 2} Spins`
                      : `Create Account & Claim ${welcomeFreeSpinsCount} Free Spins`
                    : mode === 'verify_email'
                    ? 'Confirm 6-Digit Code & Activate Account'
                    : mode === 'forgot_request'
                    ? 'Send 6-Digit Password Reset Code'
                    : 'Reset Password & Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {(mode === 'verify_email' || mode === 'forgot_request' || mode === 'forgot_confirm') && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setPendingVerificationEmail(null);
                  setErrorMessage(null);
                  setInfoMessage(null);
                  setMode('login');
                }}
                className="text-zinc-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Customer Sign In</span>
              </button>
              {mode === 'forgot_request' && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setMode('forgot_confirm');
                  }}
                  className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                >
                  Already have a code?
                </button>
              )}
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div className="pt-3 border-t border-zinc-800 space-y-2.5">
              <div className="p-3 rounded-2xl bg-zinc-900/90 border border-zinc-700/80 space-y-2.5">
                <div>
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Explore Demo Customer Account</span>
                  </p>
                  <p className="text-[10px] text-zinc-400">
                    Launch a signed-in sandbox session as Alex Vance without exposing account credentials
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDemoCustomerLogin}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-red-500/50 text-white text-xs font-bold transition flex items-center justify-between cursor-pointer"
                >
                  <span>Instant Sign In as Demo Customer (Alex Vance)</span>
                  <ArrowRight className="w-3.5 h-3.5 text-red-400" />
                </button>
              </div>

              {onNavigateToAdmin && (
                <div className="p-3 rounded-2xl bg-zinc-900/90 border border-amber-500/30 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-amber-400" />
                      <span>Executive Administrator Portal</span>
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Protected gateway at <code className="text-amber-300">/admin</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateToAdmin}
                    className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 shrink-0 cursor-pointer"
                  >
                    Open /admin
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 pt-1 font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              scrypt • Max {authSecurityConfig.maxPasswordAttempts} Attempts ({authSecurityConfig.lockoutMinutes}m Lockout)
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
