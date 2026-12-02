'use client';

import Link from 'next/link';
import { ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import Button from '@/components/ui/Button';
import Logo from '@/components/brand/Logo';
import BrandName from '@/components/brand/BrandName';

/**
 * Legacy /reset-password route.
 * Link-based password resets have been replaced by 6-digit email OTP verification.
 */
export default function ResetPasswordPage() {
  return (
    <div className="bg-white rounded-2xl border border-heritage-sandstone/30 shadow-heritage-md p-8 sm:p-10 text-center space-y-6">
      <div className="inline-flex items-center gap-2.5">
        <Logo size="sm" />
        <BrandName size="sm" />
      </div>

      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-heritage-green-50 text-heritage-green border border-heritage-green-200 mx-auto">
        <ShieldCheck className="w-6 h-6" />
      </div>

      <div className="space-y-2">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-heritage-charcoal tracking-tight">
          Email OTP Verification Required
        </h1>
        <p className="text-sm text-heritage-charcoal-500 font-sans leading-relaxed">
          ANVAYA password recovery uses secure 6-digit email OTP verification instead of reset links. Please verify your registered email to set a new password.
        </p>
      </div>

      <Button
        href="/forgot-password"
        variant="primary"
        size="lg"
        className="w-full justify-center"
        rightIcon={ArrowRight}
      >
        Verify Email with OTP
      </Button>

      <div className="pt-4 border-t border-heritage-sandstone/20 text-sm text-heritage-charcoal-500 font-sans">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-heritage-green hover:text-heritage-green-700 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Login</span>
        </Link>
      </div>
    </div>
  );
}
