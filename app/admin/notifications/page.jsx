'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Mail,
  RefreshCw,
  Send,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

const STATUS_BADGE_MAP = {
  sent: { variant: 'success', label: 'SENT' },
  failed: { variant: 'danger', label: 'FAILED' },
  pending: { variant: 'warning', label: 'PENDING' },
  skipped: { variant: 'neutral', label: 'SKIPPED' },
};

const TYPE_LABELS = {
  password_reset_otp: 'PASSWORD_RESET_OTP',
  password_changed: 'PASSWORD_CHANGED',
  booking_confirmation: 'BOOKING_CONFIRMATION',
  payment_receipt: 'PAYMENT_RECEIPT',
  booking_cancellation: 'BOOKING_CANCELLATION',
  refund_processed: 'REFUND_PROCESSED',
  welcome: 'WELCOME',
  password_reset: 'PASSWORD_RESET (Legacy)',
  test_email: 'DIAGNOSTIC_TEST',
};

export default function AdminNotificationsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Test Email State
  const [testRecipient, setTestRecipient] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState(null);

  // Retry Action State
  const [retryingId, setRetryingId] = useState(null);
  const [retryFeedback, setRetryFeedback] = useState(null);

  const fetchLogs = useCallback(async (targetPage = 1) => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('limit', '15');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/admin/emails?${params.toString()}`);
      const json = await res.json();
      if (res.ok && json.success) {
        setData(json.data);
        setPage(targetPage);
      } else {
        setError(json.message || 'Unable to load email notification logs.');
      }
    } catch {
      setError('Network communication error loading notification logs.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, search]);

  useEffect(() => {
    fetchLogs(1);
  }, [statusFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs(1);
  };

  const handleSendTest = async (e) => {
    e.preventDefault();
    setTestFeedback(null);
    if (!testRecipient.trim()) return;

    try {
      setSendingTest(true);
      const res = await fetch('/api/admin/emails/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: testRecipient.trim() }),
      });
      const json = await res.json();
      setTestFeedback({
        type: res.ok && json.success ? 'success' : 'error',
        text: json.message || 'Test email request finished.',
      });
      fetchLogs(1);
    } catch {
      setTestFeedback({
        type: 'error',
        text: 'Network communication error triggering test email.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleRetryLog = async (logId) => {
    setRetryFeedback(null);
    try {
      setRetryingId(logId);
      const res = await fetch('/api/admin/emails/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId }),
      });
      const json = await res.json();
      setRetryFeedback({
        type: res.ok && json.success ? 'success' : 'error',
        text: json.message || 'Retry processed.',
      });
      fetchLogs(page);
    } catch {
      setRetryFeedback({
        type: 'error',
        text: 'Network error while retrying email delivery.',
      });
    } finally {
      setRetryingId(null);
    }
  };

  const serviceStatus = data?.serviceStatus;
  const summary = data?.summary || { total: 0, sent: 0, failed: 0, pending: 0, skipped: 0 };
  const logs = data?.logs || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-heritage-sandstone/30">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-heritage-charcoal">
            Email Notifications &amp; Delivery Audit
          </h1>
          <p className="text-xs text-heritage-charcoal-400 font-sans mt-1">
            Inspect Resend transactional email delivery statuses, test connectivity, and safely retry failed dispatches.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fetchLogs(page)}
          leftIcon={RefreshCw}
        >
          Refresh Logs
        </Button>
      </div>

      {/* Testing Mode / Configuration Notice */}
      {serviceStatus && (
        <div
          className={`p-5 rounded-2xl border text-xs font-sans flex items-start gap-3 ${
            !serviceStatus.hasApiKey || !serviceStatus.senderValid
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : serviceStatus.testingMode
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                {!serviceStatus.hasApiKey
                  ? 'Resend API Key Missing'
                  : !serviceStatus.senderValid
                  ? 'Invalid Sender Configuration'
                  : serviceStatus.testingMode
                  ? 'Resend Testing Mode Active (onboarding@resend.dev)'
                  : 'Resend Production Domain Active'}
              </span>
              {serviceStatus.sender && (
                <span className="font-mono px-2 py-0.5 rounded bg-white/70 border border-black/10 text-[11px]">
                  {serviceStatus.sender}
                </span>
              )}
            </div>
            <p className="leading-relaxed">
              {serviceStatus.senderError ||
                serviceStatus.testingRestrictionNote ||
                'Custom sending domain configured and active.'}
            </p>
            <p className="text-[11px] opacity-80">
              Resolved Base URL: <span className="font-mono">{serviceStatus.appUrl}</span>
            </p>
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-heritage-sandstone/30 shadow-heritage-sm">
          <span className="text-[10px] font-mono uppercase text-heritage-charcoal-400">Total Logs</span>
          <p className="text-2xl font-serif font-bold text-heritage-charcoal mt-1">{summary.total}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-heritage-sm">
          <span className="text-[10px] font-mono uppercase text-emerald-700">SENT</span>
          <p className="text-2xl font-serif font-bold text-emerald-700 mt-1">{summary.sent}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-heritage-sm">
          <span className="text-[10px] font-mono uppercase text-rose-700">FAILED</span>
          <p className="text-2xl font-serif font-bold text-rose-700 mt-1">{summary.failed}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-heritage-sm">
          <span className="text-[10px] font-mono uppercase text-amber-700">PENDING</span>
          <p className="text-2xl font-serif font-bold text-amber-700 mt-1">{summary.pending}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-heritage-sandstone/30 shadow-heritage-sm col-span-2 lg:col-span-1">
          <span className="text-[10px] font-mono uppercase text-heritage-charcoal-400">SKIPPED (Tests)</span>
          <p className="text-2xl font-serif font-bold text-heritage-charcoal-500 mt-1">{summary.skipped}</p>
        </div>
      </div>

      {/* Diagnostic Live Test Sender */}
      <div className="bg-white p-6 rounded-2xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-4">
        <div className="flex items-center gap-2">
          <Send className="w-4 h-4 text-heritage-green" />
          <h2 className="font-serif text-base font-bold text-heritage-charcoal">
            Send Diagnostic Test Email
          </h2>
        </div>
        <p className="text-xs text-heritage-charcoal-500 font-sans">
          In Resend testing mode without a custom domain, test deliveries succeed only for your verified Resend account email address or official{' '}
          <span className="font-mono text-heritage-charcoal">delivered@resend.dev</span> test sink. External addresses will cleanly log a real rejection.
        </p>

        <form onSubmit={handleSendTest} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            required
            value={testRecipient}
            onChange={(e) => setTestRecipient(e.target.value)}
            placeholder="your-verified-resend-email@gmail.com or delivered@resend.dev"
            className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green font-mono"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={sendingTest}
            leftIcon={Send}
            className="shrink-0"
          >
            {sendingTest ? 'Dispatching...' : 'Send Test Email'}
          </Button>
        </form>

        {testFeedback && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
              testFeedback.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            {testFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{testFeedback.text}</span>
          </div>
        )}
      </div>

      {/* Retry Feedback Banner */}
      {retryFeedback && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-start gap-2.5 ${
            retryFeedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          {retryFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{retryFeedback.text}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white p-5 rounded-2xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-heritage-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by recipient email, booking reference (ANV-...), or Resend ID..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-heritage-sandstone/20 text-xs">
          <span className="text-heritage-charcoal-400 flex items-center gap-1.5 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </span>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-heritage-sandstone/30 bg-heritage-sandstone-50/50 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="sent">SENT</option>
            <option value="failed">FAILED</option>
            <option value="pending">PENDING</option>
            <option value="skipped">SKIPPED</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-heritage-sandstone/30 bg-heritage-sandstone-50/50 text-xs"
          >
            <option value="all">All Notification Types</option>
            <option value="password_reset_otp">PASSWORD_RESET_OTP</option>
            <option value="password_changed">PASSWORD_CHANGED</option>
            <option value="booking_confirmation">BOOKING_CONFIRMATION</option>
            <option value="payment_receipt">PAYMENT_RECEIPT</option>
            <option value="booking_cancellation">BOOKING_CANCELLATION</option>
            <option value="refund_processed">REFUND_PROCESSED</option>
            <option value="welcome">WELCOME</option>
            <option value="test_email">DIAGNOSTIC_TEST</option>
            <option value="password_reset">PASSWORD_RESET (Legacy)</option>
          </select>
        </div>
      </div>

      {/* Email Logs Table */}
      <div className="bg-white rounded-2xl border border-heritage-sandstone/30 shadow-heritage-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-700">{error}</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-heritage-charcoal-400">
            No email notification logs match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-heritage-sandstone-50/80 border-b border-heritage-sandstone/20 text-[10px] font-mono uppercase text-heritage-charcoal-500">
                  <th className="py-3 px-4">Notification Type</th>
                  <th className="py-3 px-4">Recipient Email</th>
                  <th className="py-3 px-4">Booking Reference</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Resend Message ID</th>
                  <th className="py-3 px-4">Failure Reason</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-heritage-sandstone/15">
                {logs.map((log) => {
                  const statusCfg = STATUS_BADGE_MAP[log.status] || STATUS_BADGE_MAP.pending;
                  const isResetCredentialLog =
                    log.type === 'password_reset' || log.type === 'password_reset_otp';
                  return (
                    <tr key={log.id} className="hover:bg-heritage-sandstone-50/40">
                      <td className="py-3.5 px-4 max-w-[210px]">
                        <div className="font-mono font-bold text-[11px] text-heritage-charcoal">
                          {TYPE_LABELS[log.type] || log.typeCode || log.type}
                        </div>
                        <div className="text-[11px] text-heritage-charcoal-400 truncate mt-0.5">
                          {log.subject}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-heritage-charcoal">
                        {log.recipient}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] whitespace-nowrap">
                        {log.bookingReference ? (
                          log.bookingId ? (
                            <Link
                              href={`/admin/bookings/${log.bookingId}`}
                              className="text-heritage-green underline font-semibold"
                            >
                              {log.bookingReference}
                            </Link>
                          ) : (
                            <span className="text-heritage-charcoal">{log.bookingReference}</span>
                          )
                        ) : (
                          <span className="text-heritage-charcoal-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                        {log.retryCount > 0 && (
                          <span className="block text-[10px] font-mono text-heritage-charcoal-400 mt-1">
                            Retries: {log.retryCount}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[180px]">
                        {log.resendId ? (
                          <span className="font-mono text-[11px] text-emerald-700 break-all">
                            {log.resendId}
                          </span>
                        ) : (
                          <span className="text-heritage-charcoal-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        {log.errorMessage || log.errorCode ? (
                          <div className="text-[11px] text-rose-700 leading-snug">
                            {log.errorCode && (
                              <span className="font-mono font-bold block text-[10px]">
                                {log.errorCode}
                              </span>
                            )}
                            {log.errorMessage}
                          </div>
                        ) : (
                          <span className="text-heritage-charcoal-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-heritage-charcoal-500 whitespace-nowrap">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString('en-IN')
                          : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {log.canRetry ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetryLog(log.id)}
                            leftIcon={RotateCw}
                          >
                            {retryingId === log.id ? 'Retrying...' : 'Retry'}
                          </Button>
                        ) : (
                          <span className="text-[10px] font-mono text-heritage-charcoal-400">
                            {isResetCredentialLog
                              ? 'User Re-request'
                              : log.status === 'sent'
                              ? 'Delivered'
                              : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-heritage-sandstone/20 flex items-center justify-between text-xs">
            <span className="text-heritage-charcoal-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} logs)
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={pagination.page <= 1}
                onClick={() => fetchLogs(pagination.page - 1)}
                leftIcon={ChevronLeft}
              >
                Prev
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchLogs(pagination.page + 1)}
                rightIcon={ChevronRight}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
