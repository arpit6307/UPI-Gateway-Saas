import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  Smartphone,
  ArrowLeft,
  AlertCircle,
  Lock,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';
import { SetuPayLogo } from '../components/IconsAndLogo.jsx';
import { CopyButton, StatusBadge, ThemeToggle } from '../components/UI.jsx';
import { apiFetch } from '../lib/api.js';
import { formatINR, formatDateTime } from '../lib/format.js';

export function CheckoutPage() {
  const { orderNo } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  async function loadOrder() {
    try {
      const res = await apiFetch(`/api/checkout/${orderNo}`);
      setData(res);
      setError('');
      const exp = new Date(res.order.expires_at).getTime();
      setSecondsLeft(Math.max(0, Math.floor((exp - Date.now()) / 1000)));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadOrder();
  }, [orderNo]);

  useEffect(() => {
    if (!secondsLeft) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft > 0]);

  async function handleVerify(e, simulate = false) {
    if (e) e.preventDefault();
    setSubmitting(true);
    setResultMsg(null);
    try {
      const res = await apiFetch(`/api/checkout/${orderNo}/verify`, {
        method: 'POST',
        body: JSON.stringify({ utr: utr.trim(), simulate }),
      });
      setResultMsg({ type: res.ok === false ? 'error' : 'success', text: res.message });
      await loadOrder();
    } catch (err) {
      setResultMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)]">
        <div className="card p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle size={40} className="mx-auto text-[var(--danger)]" />
          <h2 className="text-lg font-bold text-[var(--text)]">Checkout Unavailable</h2>
          <p className="text-sm text-[var(--text-muted)]">{error}</p>
          <Link to="/" className="btn btn-primary w-full">Return Home</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="text-sm font-medium text-[var(--text-muted)] animate-pulse">Loading secure UPI checkout…</div>
      </div>
    );
  }

  const { order, qr_svg, merchant, funds_flow_notice, events } = data;
  const isPaid = order.status === 'paid';
  const isReview = order.status === 'review';

  return (
    <div className="min-h-screen bg-grid-subtle bg-[var(--bg)] py-6 px-4 flex flex-col items-center">
      {/* Top Bar */}
      <div className="w-full max-w-3xl flex items-center justify-between mb-5">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
          <ArrowLeft size={14} /> SetuPay Home
        </Link>
        <div className="flex items-center gap-2">
          {order.is_sandbox && <StatusBadge status="sandbox" />}
          <ThemeToggle />
        </div>
      </div>

      {/* Main Checkout Card */}
      <div className="card-3d w-full max-w-3xl overflow-hidden">
        {/* Header Band */}
        <div className="bg-gradient-to-r from-[#081220] via-[#0c1d31] to-[#065f46] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <SetuPayLogo size={28} showWordmark={false} />
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                {merchant.business_name}
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight">{formatINR(order.amount_paise)}</div>
            <div className="text-xs text-slate-300 font-mono">
              Order: {order.order_no} • Ref: {order.customer_ref}
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-2">
            <StatusBadge status={order.status} />
            {!isPaid && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-mono font-semibold">
                <Clock size={12} className="text-emerald-300" />
                {mm}:{ss} left
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: Dynamic QR */}
          <div className="md:col-span-5 flex flex-col items-center text-center">
            {isPaid ? (
              <div className="w-full py-10 px-4 rounded-2xl bg-[var(--success-soft)] border border-emerald-500/25 space-y-3">
                <CheckCircle2 size={54} className="mx-auto text-[var(--success)]" />
                <h3 className="text-xl font-extrabold text-[var(--text)]">Payment Confirmed</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Verified directly to merchant UPI with atomic UTR lock.
                </p>
                {order.utr && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--surface)] font-mono text-xs font-semibold">
                    UTR: {order.utr}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-2xl bg-white border-2 border-emerald-500/25 shadow-lg">
                  <div
                    className="w-[216px] h-[216px] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: qr_svg }}
                  />
                </div>
                <p className="text-xs font-semibold text-[var(--text)] mt-3">Scan with any UPI app</p>
                <div className="mt-2 flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl px-3 py-1.5">
                  <span className="font-mono text-xs text-[var(--text)]">{order.upi_id}</span>
                  <CopyButton value={order.upi_id} label="UPI" className="!py-0.5 !px-2 !text-[11px]" />
                </div>
              </>
            )}
          </div>

          {/* Right: Intent Buttons & UTR Form */}
          <div className="md:col-span-7 space-y-5">
            {/* One-tap Mobile Intent */}
            {!isPaid && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Smartphone size={13} /> One-Tap UPI Intent (Mobile)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Google Pay', href: order.intent_urls?.gpay },
                    { label: 'PhonePe', href: order.intent_urls?.phonepe },
                    { label: 'Paytm UPI', href: order.intent_urls?.paytm },
                    { label: 'Any UPI App', href: order.intent_urls?.generic },
                  ].map((app) => (
                    <a
                      key={app.label}
                      href={app.href}
                      className="btn btn-secondary justify-between !py-2.5 !px-3.5 !text-xs"
                    >
                      <span>{app.label}</span>
                      <ExternalLink size={12} className="text-[var(--text-muted)]" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* UTR Verification Form */}
            {!isPaid && (
              <form onSubmit={(e) => handleVerify(e, false)} className="space-y-3 p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="flex items-center justify-between">
                  <label htmlFor="utr-input" className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                    Submit 12-Digit UTR / Ref No.
                  </label>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">{order.provider}</span>
                </div>
                <input
                  id="utr-input"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. 435619283741"
                  className="input font-mono"
                  required
                />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={submitting} className="btn btn-primary flex-1">
                    <Lock size={14} />
                    {submitting ? 'Verifying…' : 'Verify Payment'}
                  </button>
                  {order.is_sandbox && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleVerify(null, true)}
                      className="btn btn-secondary"
                      title="Sandbox simulator only"
                    >
                      <FlaskConical size={14} />
                      Simulate Paid
                    </button>
                  )}
                </div>
              </form>
            )}

            {isReview && (
              <div className="p-3.5 rounded-xl bg-[var(--info-soft)] text-[var(--info)] text-xs font-medium">
                UTR <strong>{order.utr}</strong> is locked against reuse and queued for merchant manual approval.
              </div>
            )}

            {resultMsg && (
              <div
                className="p-3.5 rounded-xl text-xs font-medium"
                style={{
                  background: resultMsg.type === 'error' ? 'var(--danger-soft)' : 'var(--success-soft)',
                  color: resultMsg.type === 'error' ? 'var(--danger)' : 'var(--success)',
                }}
              >
                {resultMsg.text}
              </div>
            )}

            {/* Direct Funds Flow Guardrail Notice */}
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-emerald-500/20 bg-[var(--brand-soft)] text-xs text-[var(--text)] leading-relaxed">
              <ShieldCheck size={16} className="text-[var(--brand)] shrink-0 mt-0.5" />
              <span>{funds_flow_notice}</span>
            </div>

            {/* Immutable Event Timeline */}
            {events?.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Order Audit Trail</div>
                <div className="space-y-1.5">
                  {events.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between text-[11px] px-3 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                      <span className="font-mono font-semibold text-[var(--text)]">{ev.type}</span>
                      <span className="text-[var(--text-muted)]">{formatDateTime(ev.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[var(--text-muted)] mt-6">
        Powered by <strong>SetuPay</strong> • Direct-to-UPI Technology Layer • Zero Funds Held
      </p>
    </div>
  );
}
