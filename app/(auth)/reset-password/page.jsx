'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function verifyToken() {
      if (!token) {
        if (active) {
          setTokenValid(false);
          setValidatingToken(false);
          setErrorMessage('Missing password reset token. Please request a new reset link.');
        }
        return;
      }

      try {
        const res = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`);
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok || !data.valid) {
          setTokenValid(false);
          setErrorMessage(data.message || 'This password reset link is invalid or has expired.');
        } else {
          setTokenValid(true);
        }
      } catch {
        if (active) {
          setTokenValid(true); // Defer final validation to POST if verification probe encounters transient error
        }
      } finally {
        if (active) setValidatingToken(false);
      }
    }

    verifyToken();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!token) {
      setErrorMessage('Missing password reset token. Please request a new reset link.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }

    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
      setErrorMessage('New password must contain at least one letter and one number.');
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
          token,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setSuccessMessage(
          data.message ||
            'Your password has been reset successfully. You may now sign in with your new password.'
        );
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setErrorMessage(data.message || 'Failed to reset password.');
        if (res.status === 400 && data.code === 'INVALID_OR_EXPIRED_TOKEN') {
          setTokenValid(false);
        }
      }
    } catch {
      setErrorMessage('Unable to connect to authentication service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-heritage-sandstone/30 shadow-heritage-md p-8 sm:p-10">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-heritage-green-50 text-heritage-green mb-4 border border-heritage-green-200">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-heritage-charcoal tracking-tight">
          Reset Password
        </h1>
        <p className="text-sm text-heritage-charcoal-500 mt-2 font-sans">
          Choose a strong new password for your ANVAYA account.
        </p>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div
          role="status"
          className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-sans">{successMessage}</div>
          </div>
          <Button href="/login" variant="primary" size="md" className="w-full justify-center" rightIcon={ArrowRight}>
            Proceed to Sign In
          </Button>
        </div>
      )}

      {/* Error Notification */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-sans">{errorMessage}</div>
        </div>
      )}

      {!successMessage && tokenValid && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Input
              label="New Password"
              type={showPassword ? 'text' : 'password'}
              name="newPassword"
              autoComplete="new-password"
              required
              placeholder="Min. 8 characters with letter & number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              leftIcon={Lock}
              disabled={loading || validatingToken}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-[34px] p-1.5 text-heritage-charcoal-400 hover:text-heritage-charcoal focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="relative">
            <Input
              label="Confirm New Password"
              type={showConfirmPassword ? 'text' : 'password'}
              name="confirmPassword"
              autoComplete="new-password"
              required
              placeholder="Re-type new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leftIcon={Lock}
              disabled={loading || validatingToken}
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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full justify-center mt-2"
            isLoading={loading}
            disabled={validatingToken}
            rightIcon={loading ? null : ArrowRight}
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </Button>
        </form>
      )}

      {!tokenValid && !successMessage && (
        <div className="text-center space-y-4">
          <Button href="/forgot-password" variant="primary" size="md" className="w-full justify-center">
            Request New Reset Link
          </Button>
        </div>
      )}

      {/* Back to Login */}
      <div className="mt-8 pt-6 border-t border-heritage-sandstone/20 text-center text-sm text-heritage-charcoal-500 font-sans">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-heritage-green hover:text-heritage-green-700 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-2xl border border-heritage-sandstone/30 shadow-heritage-md p-10 text-center">
          <p className="text-sm text-heritage-charcoal-500">Loading...</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
