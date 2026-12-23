import React, { useState } from 'react';
import {
  Check,
  Copy,
  Sun,
  Moon,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Ban,
  Eye,
  X,
  Inbox,
  Info,
  Lightbulb,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  const map = {
    paid: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Paid' },
    approved: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Approved' },
    delivered: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Delivered' },
    active: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Active' },
    healthy: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Healthy' },
    matched: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Name Matched' },
    resolved: { bg: 'var(--success-soft)', color: 'var(--success)', icon: CheckCircle2, label: 'Resolved' },
    pending: { bg: 'var(--warning-soft)', color: 'var(--warning)', icon: Clock, label: 'Pending' },
    review: { bg: 'var(--info-soft)', color: 'var(--info)', icon: Eye, label: 'Manual Review' },
    review_required: { bg: 'var(--warning-soft)', color: 'var(--warning)', icon: AlertCircle, label: 'Review Req.' },
    retrying: { bg: 'var(--warning-soft)', color: 'var(--warning)', icon: Clock, label: 'Retrying' },
    trialing: { bg: 'var(--info-soft)', color: 'var(--info)', icon: Clock, label: 'Trial' },
    open: { bg: 'var(--warning-soft)', color: 'var(--warning)', icon: AlertCircle, label: 'Open' },
    expired: { bg: 'rgba(100,116,139,0.14)', color: 'var(--text-muted)', icon: Clock, label: 'Expired' },
    rejected: { bg: 'var(--danger-soft)', color: 'var(--danger)', icon: Ban, label: 'Rejected' },
    suspended: { bg: 'var(--danger-soft)', color: 'var(--danger)', icon: ShieldAlert, label: 'Suspended' },
    mismatch: { bg: 'var(--danger-soft)', color: 'var(--danger)', icon: AlertCircle, label: 'Mismatch' },
    high: { bg: 'var(--danger-soft)', color: 'var(--danger)', icon: ShieldAlert, label: 'High Risk' },
    medium: { bg: 'var(--warning-soft)', color: 'var(--warning)', icon: AlertCircle, label: 'Medium' },
    sandbox: { bg: 'var(--info-soft)', color: 'var(--info)', icon: Eye, label: 'Sandbox' },
  };
  const cfg = map[s] || { bg: 'rgba(100,116,139,0.14)', color: 'var(--text-muted)', icon: Clock, label: status || 'Unknown' };
  const Icon = cfg.icon;
  return (
    <span className="badge" style={{ background: cfg.bg, color: cfg.color }}>
      <Icon size={12} strokeWidth={2.3} />
      {cfg.label}
    </span>
  );
}

export function CopyButton({ value, label = 'Copy', className = '' }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`btn btn-secondary !py-1.5 !px-2.5 !text-xs ${className}`}
      title={`Copy ${label}`}
    >
      {copied ? <Check size={13} className="text-[var(--success)]" /> : <Copy size={13} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn btn-secondary !p-2 !rounded-xl"
      aria-label="Toggle color theme"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

export function Avatar({ name = 'U', size = 34 }) {
  const initials = String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
  return (
    <div
      className="rounded-xl flex items-center justify-center font-bold text-white shrink-0 select-none"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: 'linear-gradient(135deg, #059669 0%, #0284c7 100%)',
      }}
    >
      {initials || 'SP'}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description = 'Records will appear once created.', icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
      >
        <Icon size={26} />
      </div>
      <h4 className="font-semibold text-[var(--text)]">{title}</h4>
      <p className="text-sm text-[var(--text-muted)] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'var(--brand)', trend }) {
  return (
    <div className="card-3d p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{label}</p>
          <p className="text-2xl font-extrabold tracking-tight text-[var(--text)] mt-1.5 font-sans">{value}</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'var(--brand-soft)',
            color: accent,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <Icon size={19} strokeWidth={2.2} />
        </div>
      </div>
      {(hint || trend) && (
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{hint}</span>
          {trend && <span className="font-semibold text-[var(--success)]">{trend}</span>}
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div className={`card w-full ${maxWidth} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] sticky top-0 bg-[var(--surface)] z-10">
          <h3 className="font-bold text-base text-[var(--text)]">{title}</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-1.5" aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function InfoButton({ title, guide, label = 'Guide' }) {
  const [open, setOpen] = useState(false);
  if (!guide) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--brand)] hover:bg-[var(--brand-soft)] hover:border-[var(--brand)] transition shrink-0 cursor-pointer"
        title={`How to use: ${title}`}
        aria-label={`Info guide for ${title}`}
      >
        <Info size={13} strokeWidth={2.4} />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={`${title} — Kaise Use Karein`} maxWidth="max-w-lg">
        <div className="space-y-4 text-sm">
          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand)] mb-1">Yeh Section Kya Hai?</div>
            <p className="text-[var(--text)] leading-relaxed">{guide.what}</p>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Step-by-Step Use Kaise Karein</div>
            <ol className="space-y-2">
              {guide.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[var(--text-muted)]">
                  <span className="w-5 h-5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed text-[var(--text)]">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {guide.tip && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--info-soft)] text-[var(--info)] text-xs font-medium leading-relaxed">
              <Lightbulb size={15} className="shrink-0 mt-0.5" />
              <span><strong>Tip:</strong> {guide.tip}</span>
            </div>
          )}

          <button type="button" onClick={() => setOpen(false)} className="btn btn-primary w-full">
            Samajh Aa Gaya!
          </button>
        </div>
      </Modal>
    </>
  );
}

export function ToastBanner() {
  const { toast, setToast } = useApp();
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm">
      <div
        className="glass-panel rounded-xl px-4 py-3 flex items-center gap-3 border"
        style={{ borderColor: isError ? 'var(--danger)' : 'var(--brand)' }}
      >
        {isError ? (
          <AlertCircle size={18} className="text-[var(--danger)] shrink-0" />
        ) : (
          <CheckCircle2 size={18} className="text-[var(--brand)] shrink-0" />
        )}
        <span className="text-sm font-medium text-[var(--text)]">{toast.message}</span>
        <button type="button" onClick={() => setToast(null)} className="text-[var(--text-muted)] hover:text-[var(--text)] ml-1">
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
