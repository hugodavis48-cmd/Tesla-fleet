import React, { useEffect, useState } from 'react';
import {
  MailCheck,
  X,
  ShieldAlert,
  Clock,
  Send,
  CheckCircle2,
  XCircle,
  Loader2,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const EmailVerificationMiniPopup: React.FC = () => {
  const {
    currentUser,
    authSecurityConfig,
    verificationPromptModal,
    closeVerificationPrompt,
    resendVerificationCode,
    verifyEmailCode,
    isCurrentUserBenefitsVerified,
  } = useApp();

  const [otpCode, setOtpCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [countdownSec, setCountdownSec] = useState(0);
  const [alertState, setAlertState] = useState<{
    type: 'success' | 'error' | 'info';
    title: string;
    detail: string;
  } | null>(null);

  const ttlMinutes = Math.max(5, Math.min(60, Number(authSecurityConfig?.verificationCodeTtlMinutes) || 20));

  useEffect(() => {
    if (verificationPromptModal.isOpen) {
      setOtpCode('');
      setAlertState(null);
      setOtpRequested(false);
      setCountdownSec(0);
    }
  }, [verificationPromptModal.isOpen, verificationPromptModal.actionLabel]);

  useEffect(() => {
    if (!verificationPromptModal.isOpen || countdownSec <= 0) return;
    const t = window.setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [verificationPromptModal.isOpen, countdownSec]);

  if (!verificationPromptModal.isOpen || !currentUser || currentUser.role === 'admin') {
    return null;
  }

  const handleRequestOtp = async () => {
    setSending(true);
    setAlertState(null);
    const res = await resendVerificationCode(currentUser.email);
    setSending(false);
    if (res.success) {
      setOtpRequested(true);
      setCountdownSec(ttlMinutes * 60);
      setAlertState({
        type: 'info',
        title: `6-Digit OTP Emailed to ${currentUser.email}`,
        detail:
          res.message ||
          `Check your inbox for your 6-digit verification code. This OTP expires automatically in ${ttlMinutes} minutes.`,
      });
    } else {
      setAlertState({
        type: 'error',
        title: 'Could Not Dispatch Verification OTP',
        detail: res.error || 'Unable to email a verification code right now. Please try again shortly.',
      });
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = otpCode.replace(/\s+/g, '').trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setAlertState({
        type: 'error',
        title: 'Invalid OTP Format',
        detail: 'Please enter the exact 6-digit numeric OTP sent to your email address.',
      });
      return;
    }

    setVerifying(true);
    const res = await verifyEmailCode(currentUser.email, cleaned);
    setVerifying(false);

    if (res.success) {
      setAlertState({
        type: 'success',
        title: 'Verification Successful — Restrictions Removed',
        detail:
          'Your email is now verified! Blog & site daily rewards, engagement earnings, app rewards, withdrawals, free vehicle shipments, and live order tracking are fully unlocked.',
      });
      setOtpCode('');
      window.setTimeout(() => {
        closeVerificationPrompt();
      }, 1600);
    } else {
      setOtpCode('');
      setAlertState({
        type: 'error',
        title: 'OTP Verification Failed or Expired',
        detail: `${res.error || 'The 6-digit code was incorrect or expired after 20 minutes.'} Please click "Request New OTP" below and try again with the latest code.`,
      });
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-verify-popup-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black/70 overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-amber-950/70 via-zinc-950 to-zinc-950 border-b border-zinc-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <MailCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                Email Verification Required
              </span>
              <h3 id="otp-verify-popup-title" className="text-base font-heading font-bold text-white leading-tight">
                Unlock {verificationPromptModal.actionLabel || 'Account Benefits'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={closeVerificationPrompt}
            className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
            aria-label="Close verification popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2">
            <div className="flex items-start gap-2.5 text-xs text-zinc-300">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {verificationPromptModal.message ||
                  'To protect member payouts and reward integrity, verify your email once using a 6-digit OTP to unlock:'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-400 pl-6">
              <span>• Daily Streak &amp; Blog Rewards</span>
              <span>• Content &amp; Share Earnings</span>
              <span>• App APK 15-Spin Rewards</span>
              <span>• Withdrawals &amp; Free Prize Shipments</span>
              <span className="col-span-2">• Real-Time Order &amp; GPS Carrier Tracking</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Account Email</p>
              <p className="font-mono font-semibold text-white truncate">{currentUser.email}</p>
            </div>
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={sending || isCurrentUserBenefitsVerified}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer transition"
            >
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{otpRequested ? 'Request New OTP' : 'Send OTP Code'}</span>
            </button>
          </div>

          {countdownSec > 0 && (
            <div className="flex items-center justify-between text-[11px] px-1 text-emerald-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> OTP valid window ({ttlMinutes} min limit)
              </span>
              <span className="font-bold">{formatTimer(countdownSec)} remaining</span>
            </div>
          )}

          {alertState && (
            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                alertState.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                  : alertState.type === 'error'
                  ? 'bg-red-950/60 border-red-500/50 text-red-200'
                  : 'bg-sky-950/60 border-sky-500/50 text-sky-200'
              }`}
            >
              {alertState.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : alertState.type === 'error' ? (
                <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-bold">{alertState.title}</p>
                <p className="leading-relaxed opacity-90">{alertState.detail}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
                <span>Enter 6-Digit Email OTP</span>
                <span className="text-[10px] font-mono text-zinc-500">Expires in {ttlMinutes} mins</span>
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-zinc-500" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-500 rounded-xl pl-10 pr-4 py-2.5 text-center font-mono text-lg tracking-[0.45em] text-white placeholder-zinc-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={verifying || otpCode.length !== 6 || isCurrentUserBenefitsVerified}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 disabled:opacity-50 cursor-pointer transition"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify OTP &amp; Unlock Access</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={closeVerificationPrompt}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Verify Later
              </button>
            </div>
          </form>

          <p className="text-[11px] text-zinc-500 text-center">
            You can also verify anytime inside your <span className="text-zinc-300 font-semibold">Dashboard &rarr; Profile</span> or <span className="text-zinc-300 font-semibold">Apps</span> section.
          </p>
        </div>
      </div>
    </div>
  );
};
