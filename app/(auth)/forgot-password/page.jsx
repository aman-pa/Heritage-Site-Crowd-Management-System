'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Info,
  Clock,
  RotateCw,
  ShieldCheck,
  Edit3,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Logo from '@/components/brand/Logo';
import BrandName from '@/components/brand/BrandName';

const EMAIL_FORMAT_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function formatCountdown(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function evaluatePasswordStrength(pwd) {
  const checks = {
    length: pwd.length >= 8,
    upper: /[A-Z]/.test(pwd),
    lower: /[a-z]/.test(pwd),
    number: /\d/.test(pwd),
    special: /[^A-Za-z0-9]/.test(pwd),
  };
  const score = Object.values(checks).filter(Boolean).length;
  let label = 'Weak';
  let barClass = 'bg-rose-500';
  let textClass = 'text-rose-700';
  if (score === 5) {
    label = 'Strong';
    barClass = 'bg-emerald-600';
    textClass = 'text-emerald-700';
  } else if (score === 4) {
    label = 'Good';
    barClass = 'bg-amber-500';
    textClass = 'text-amber-700';
  } else if (score === 3) {
    label = 'Fair';
    barClass = 'bg-amber-400';
    textClass = 'text-amber-700';
  }
  return { checks, score, label, barClass, textClass, isValid: score === 5 };
}

export default function ForgotPasswordPage() {
  // Wizard stages: 'email' | 'otp' | 'password' | 'success'
  const [step, setStep] = useState('email');

  // Step 1: Email
  const [email, setEmail] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [testingNotice, setTestingNotice] = useState('');

  // Step 3: 6-digit OTP
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpInputRefs = useRef([]);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Step 4: Set New Password
  const [resetAuthorizationToken, setResetAuthorizationToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Shared UI Feedback
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/forgot-password')
      .then((res) => res.json())
      .then((json) => {
        if (active && json?.success && json?.data?.testingMode) {
          setTestingNotice(json.data.testingRestrictionNote || '');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Live OTP expiry countdown timer
  useEffect(() => {
    if (step !== 'otp' || !otpExpiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [step, otpExpiresAt]);

  // Live Resend OTP cooldown timer
  useEffect(() => {
    if (step !== 'otp' || resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendCooldown]);

  const focusOtpBox = (idx) => {
    const el = otpInputRefs.current[idx];
    if (el && typeof el.focus === 'function') {
      el.focus();
      el.select?.();
    }
  };

  // Step 1 & 2: Request OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_FORMAT_REGEX.test(normalizedEmail)) {
      setErrorMessage('Please enter a valid registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (data?.meta?.testingMode && data?.meta?.testingRestrictionNote) {
        setTestingNotice(data.meta.testingRestrictionNote);
      }

      if (res.ok && data.success) {
        const ttlSec = data?.data?.expiresInSeconds || 300;
        const cooldownSec = data?.data?.resendCooldownSeconds || 30;
        setSubmittedEmail(normalizedEmail);
        setOtpDigits(['', '', '', '', '', '']);
        setOtpExpiresAt(Date.now() + ttlSec * 1000);
        setSecondsLeft(ttlSec);
        setResendCooldown(cooldownSec);
        setInfoMessage(
          data.message ||
            'If an active account exists with that email address, a 6-digit verification code has been sent.'
        );
        setStep('otp');
        setTimeout(() => focusOtpBox(0), 60);
      } else {
        setErrorMessage(data.message || 'Unable to send verification code right now.');
      }
    } catch {
      setErrorMessage('Unable to connect to authentication service.');
    } finally {
      setLoading(false);
    }
  };

  // OTP Box Input Handlers
  const handleOtpDigitChange = (index, rawValue) => {
    setErrorMessage('');
    const digitsOnly = rawValue.replace(/\D/g, '');
    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (digitsOnly.length > 1) {
      // Handle autofill or multi-character input
      const pasted = digitsOnly.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i++) {
          next[i] = pasted[i] || '';
        }
        return next;
      });
      focusOtpBox(Math.min(pasted.length, 5));
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });
    if (index < 5) {
      focusOtpBox(index + 1);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        e.preventDefault();
        setOtpDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        focusOtpBox(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusOtpBox(index - 1);
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      focusOtpBox(index + 1);
    }
  };

  const handleOtpPaste = (e) => {
    const text = e.clipboardData?.getData('text') || '';
    const digits = text.replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    setErrorMessage('');
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < digits.length; i++) {
      next[i] = digits[i];
    }
    setOtpDigits(next);
    focusOtpBox(Math.min(digits.length - 1, 5));
  };

  // Step 3: Verify OTP on Backend
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    if (secondsLeft <= 0) {
      setErrorMessage('This verification code has expired. Please request a new OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: submittedEmail,
          otp: code,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data?.data?.resetAuthorizationToken) {
        setResetAuthorizationToken(data.data.resetAuthorizationToken);
        setNewPassword('');
        setConfirmPassword('');
        setErrorMessage('');
        setInfoMessage('');
        setStep('password');
      } else {
        setErrorMessage(
          data.message || 'Invalid or expired verification code. Please try again.'
        );
      }
    } catch {
      setErrorMessage('Unable to connect to verification service.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending || loading) return;
    setErrorMessage('');
    setInfoMessage('');
    setResending(true);

    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submittedEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        const ttlSec = data?.data?.expiresInSeconds || 300;
        const cooldownSec = data?.data?.resendCooldownSeconds || 30;
        setOtpDigits(['', '', '', '', '', '']);
        setOtpExpiresAt(Date.now() + ttlSec * 1000);
        setSecondsLeft(ttlSec);
        setResendCooldown(cooldownSec);
        setInfoMessage('A new 6-digit verification code has been issued to your email.');
        setTimeout(() => focusOtpBox(0), 60);
      } else {
        setErrorMessage(data.message || 'Unable to resend verification code.');
      }
    } catch {
      setErrorMessage('Unable to connect to authentication service.');
    } finally {
      setResending(false);
    }
  };

  // Change Email (return to Step 1)
  const handleChangeEmail = () => {
    setErrorMessage('');
    setInfoMessage('');
    setOtpDigits(['', '', '', '', '', '']);
    setOtpExpiresAt(null);
    setSecondsLeft(0);
    setResendCooldown(0);
    setResetAuthorizationToken('');
    setStep('email');
  };

  // Step 4: Update Password
  const passwordStrength = evaluatePasswordStrength(newPassword);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!resetAuthorizationToken) {
      setErrorMessage('OTP verification session is missing or expired. Please verify your email again.');
      return;
    }

    if (!passwordStrength.isValid) {
      setErrorMessage(
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resetAuthorizationToken,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setResetAuthorizationToken('');
        setNewPassword('');
        setConfirmPassword('');
        setOtpDigits(['', '', '', '', '', '']);
        setErrorMessage('');
        setStep('success');
      } else {
        setErrorMessage(data.message || 'Failed to update password.');
      }
    } catch {
      setErrorMessage('Unable to connect to authentication service.');
    } finally {
      setLoading(false);
    }
  };

  const otpComplete = otpDigits.every((d) => /^\d$/.test(d));
  const otpExpired = step === 'otp' && secondsLeft <= 0;

  return (
    <div className="bg-white rounded-2xl border border-heritage-sandstone/30 shadow-heritage-md p-7 sm:p-10">
      {/* ANVAYA Branding Header */}
      <div className="flex flex-col items-center justify-center mb-6">
        <div className="inline-flex items-center gap-2.5 mb-4">
          <Logo size="sm" />
          <BrandName size="sm" />
        </div>

        {/* Stepper Indicator */}
        {step !== 'success' && (
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-heritage-charcoal-400">
            <span
              className={`px-2 py-0.5 rounded-full border ${
                step === 'email'
                  ? 'bg-heritage-green text-heritage-ivory border-heritage-green font-bold'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              1. Email
            </span>
            <span className="text-heritage-sandstone">•</span>
            <span
              className={`px-2 py-0.5 rounded-full border ${
                step === 'otp'
                  ? 'bg-heritage-green text-heritage-ivory border-heritage-green font-bold'
                  : step === 'password'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-heritage-sandstone-50 text-heritage-charcoal-400 border-heritage-sandstone/30'
              }`}
            >
              2. OTP
            </span>
            <span className="text-heritage-sandstone">•</span>
            <span
              className={`px-2 py-0.5 rounded-full border ${
                step === 'password'
                  ? 'bg-heritage-green text-heritage-ivory border-heritage-green font-bold'
                  : 'bg-heritage-sandstone-50 text-heritage-charcoal-400 border-heritage-sandstone/30'
              }`}
            >
              3. Password
            </span>
          </div>
        )}
      </div>

      {/* Step 1: Enter Registered Email */}
      {step === 'email' && (
        <>
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-heritage-green-50 text-heritage-green mb-4 border border-heritage-green-200">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-heritage-charcoal tracking-tight">
              Forgot Your Password?
            </h1>
            <p className="text-sm text-heritage-charcoal-500 mt-2 font-sans">
              Enter your registered email address to receive a verification code.
            </p>
          </div>

          {testingNotice && (
            <div
              role="note"
              className="mb-6 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-sans leading-relaxed">
                <span className="font-semibold block text-amber-900">Email Testing Mode Notice</span>
                <span>{testingNotice}</span>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-sans">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleRequestOtp} noValidate className="space-y-5">
            <Input
              label="Registered Email Address"
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              leftIcon={Mail}
              disabled={loading}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center"
              isLoading={loading}
              rightIcon={loading ? null : ArrowRight}
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </Button>
          </form>
        </>
      )}

      {/* Step 3: Verify OTP */}
      {step === 'otp' && (
        <>
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-heritage-green-50 text-heritage-green mb-4 border border-heritage-green-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-heritage-charcoal tracking-tight">
              Verify Your Email
            </h1>
            <p className="text-sm text-heritage-charcoal-500 mt-2 font-sans">
              Enter the six-digit verification code sent to your email.
            </p>
            <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-heritage-sandstone-50 border border-heritage-sandstone/30 text-xs font-mono text-heritage-charcoal">
              <span data-no-translate="true">{submittedEmail}</span>
              <button
                type="button"
                onClick={handleChangeEmail}
                className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-heritage-green hover:underline"
              >
                <Edit3 className="w-3 h-3" />
                <span>Change Email</span>
              </button>
            </div>
          </div>

          {infoMessage && !errorMessage && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-sans leading-relaxed">{infoMessage}</div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-sans">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-heritage-charcoal uppercase tracking-wider mb-3 text-center">
                6-Digit Verification Code
              </label>
              <div
                className="flex items-center justify-center gap-2 sm:gap-2.5"
                onPaste={handleOtpPaste}
                data-no-translate="true"
              >
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpInputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="\d*"
                    maxLength={6}
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    aria-label={`Digit ${index + 1} of 6`}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    disabled={loading || resending}
                    className="w-11 h-12 sm:w-12 sm:h-14 text-center font-mono text-xl font-bold rounded-xl border border-heritage-sandstone/50 bg-heritage-sandstone-50/40 text-heritage-charcoal focus:outline-none focus:border-heritage-green focus:ring-2 focus:ring-heritage-green/25 transition-all disabled:opacity-60"
                  />
                ))}
              </div>
            </div>

            {/* Expiration Countdown */}
            <div className="flex items-center justify-center gap-2 text-xs font-sans">
              <Clock
                className={`w-3.5 h-3.5 ${
                  otpExpired ? 'text-rose-600' : 'text-heritage-green'
                }`}
              />
              {otpExpired ? (
                <span className="text-rose-700 font-semibold">
                  Verification code expired. Please resend a new OTP.
                </span>
              ) : (
                <span className="text-heritage-charcoal-500">
                  Code expires in{' '}
                  <strong
                    data-no-translate="true"
                    className="font-mono text-heritage-charcoal"
                  >
                    {formatCountdown(secondsLeft)}
                  </strong>
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center"
              isLoading={loading}
              disabled={!otpComplete || otpExpired || resending}
              rightIcon={loading ? null : ArrowRight}
            >
              {loading ? 'Verifying OTP...' : 'Verify OTP'}
            </Button>
          </form>

          {/* Resend & Change Email Options */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendCooldown > 0 || resending || loading}
              className="inline-flex items-center gap-1.5 font-semibold text-heritage-green hover:text-heritage-green-700 hover:underline disabled:text-heritage-charcoal-400 disabled:no-underline disabled:cursor-not-allowed"
            >
              <RotateCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>
                {resending
                  ? 'Sending new OTP...'
                  : resendCooldown > 0
                  ? `Resend OTP (${resendCooldown}s)`
                  : 'Resend OTP'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={loading || resending}
              className="font-semibold text-heritage-charcoal-500 hover:text-heritage-charcoal hover:underline"
            >
              Change Email
            </button>
          </div>
        </>
      )}

      {/* Step 4: Create New Password */}
      {step === 'password' && (
        <>
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-heritage-green-50 text-heritage-green mb-4 border border-heritage-green-200">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-heritage-charcoal tracking-tight">
              Create New Password
            </h1>
            <p className="text-sm text-heritage-charcoal-500 mt-2 font-sans">
              Choose a strong new password for{' '}
              <span data-no-translate="true" className="font-mono text-heritage-charcoal">
                {submittedEmail}
              </span>
              .
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-sans space-y-2">
                <p>{errorMessage}</p>
                {errorMessage.toLowerCase().includes('expired') && (
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    className="text-xs font-semibold underline text-rose-900"
                  >
                    Start new OTP verification
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-5">
            <div className="relative">
              <Input
                label="New Password"
                type={showNewPassword ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                required
                placeholder="Min. 8 chars with A-Z, a-z, 0-9 & symbol"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                leftIcon={Lock}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="absolute right-3 top-[34px] p-1.5 text-heritage-charcoal-400 hover:text-heritage-charcoal focus:outline-none"
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Strength Meter & Checklist */}
            <div className="p-3.5 rounded-xl bg-heritage-sandstone-50/70 border border-heritage-sandstone/25 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-heritage-charcoal-500 font-medium">Password Strength</span>
                <span className={`font-bold ${passwordStrength.textClass}`}>
                  {newPassword ? passwordStrength.label : 'Enter Password'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-1.5 rounded-full transition-colors ${
                      newPassword && passwordStrength.score >= lvl
                        ? passwordStrength.barClass
                        : 'bg-heritage-sandstone/30'
                    }`}
                  />
                ))}
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-sans text-heritage-charcoal-500 pt-1">
                <li className={passwordStrength.checks.length ? 'text-emerald-700 font-semibold' : ''}>
                  {passwordStrength.checks.length ? '✓' : '○'} 8+ characters
                </li>
                <li className={passwordStrength.checks.upper ? 'text-emerald-700 font-semibold' : ''}>
                  {passwordStrength.checks.upper ? '✓' : '○'} Uppercase letter
                </li>
                <li className={passwordStrength.checks.lower ? 'text-emerald-700 font-semibold' : ''}>
                  {passwordStrength.checks.lower ? '✓' : '○'} Lowercase letter
                </li>
                <li className={passwordStrength.checks.number ? 'text-emerald-700 font-semibold' : ''}>
                  {passwordStrength.checks.number ? '✓' : '○'} Number (0-9)
                </li>
                <li className={passwordStrength.checks.special ? 'text-emerald-700 font-semibold' : ''}>
                  {passwordStrength.checks.special ? '✓' : '○'} Special character
                </li>
              </ul>
            </div>

            <div className="relative">
              <Input
                label="Confirm New Password"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                required
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                leftIcon={Lock}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-[34px] p-1.5 text-heritage-charcoal-400 hover:text-heritage-charcoal focus:outline-none"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {confirmPassword && (
              <p
                className={`text-xs font-sans font-medium ${
                  newPassword === confirmPassword ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {newPassword === confirmPassword
                  ? '✓ Passwords match'
                  : 'Passwords do not match'}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center"
              isLoading={loading}
              rightIcon={loading ? null : ArrowRight}
            >
              {loading ? 'Updating Password...' : 'Update Password'}
            </Button>
          </form>
        </>
      )}

      {/* Step 5: Success Screen */}
      {step === 'success' && (
        <div className="text-center space-y-6 py-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border-2 border-emerald-200 mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-heritage-charcoal tracking-tight">
              Password Successfully Updated!
            </h1>
            <p className="text-sm text-heritage-charcoal-500 font-sans leading-relaxed">
              Your ANVAYA account password has been changed successfully.
            </p>
          </div>

          <Button
            href="/login"
            variant="primary"
            size="lg"
            className="w-full justify-center"
            rightIcon={ArrowRight}
          >
            Return to Login
          </Button>
        </div>
      )}

      {/* Back to Login Footer Link */}
      {step !== 'success' && (
        <div className="mt-8 pt-6 border-t border-heritage-sandstone/20 text-center text-sm text-heritage-charcoal-500 font-sans">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-heritage-green hover:text-heritage-green-700 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
          </Link>
        </div>
      )}
    </div>
  );
}
