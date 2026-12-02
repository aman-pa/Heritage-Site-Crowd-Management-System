'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  Mail,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Info,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [testingNotice, setTestingNotice] = useState('');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmittedMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        if (data?.meta?.testingMode && data?.meta?.testingRestrictionNote) {
          setTestingNotice(data.meta.testingRestrictionNote);
        }
        setSubmittedMessage(
          data.message ||
            'If an active account exists with that email address, a password reset link has been sent.'
        );
      } else {
        setErrorMessage(data.message || 'Unable to process password reset request.');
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
          <KeyRound className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-heritage-charcoal tracking-tight">
          Forgot Password
        </h1>
        <p className="text-sm text-heritage-charcoal-500 mt-2 font-sans">
          Enter your registered email address and we will send you a secure reset link.
        </p>
      </div>

      {/* Confirmation Banner */}
      {submittedMessage && (
        <div
          role="status"
          className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-sans space-y-1">
            <p className="font-semibold">Check Your Inbox</p>
            <p className="text-xs leading-relaxed">{submittedMessage}</p>
          </div>
        </div>
      )}

      {/* Testing Mode Limitation Notice (without exposing user existence) */}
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

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-sans">{errorMessage}</div>
        </div>
      )}

      {/* Request Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Registered Email Address"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="your.email@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
        </Button>
      </form>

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
