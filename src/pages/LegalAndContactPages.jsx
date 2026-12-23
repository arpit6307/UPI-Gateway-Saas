import React, { useState } from 'react';
import { ShieldCheck, Mail, Send, FileText, Ban, Lock } from 'lucide-react';
import { PublicLayout } from '../components/Layouts.jsx';
import { apiFetch } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';

export function LegalPage({ type = 'terms' }) {
  const content = {
    terms: {
      icon: FileText,
      title: 'Terms of Service (v2.0-2026-12)',
      subtitle: 'Technology Service Provider (TSP) Terms — No Funds Held.',
      sections: [
        ['1. Technology Layer Only', 'SetuPay provides software tooling (dynamic UPI QR generation, checkout interface, verification adapters, and webhook dispatch). SetuPay never receives, holds, pools, settles, or disburses customer funds.'],
        ['2. Direct-to-Merchant UPI', 'Every customer payment flows directly from the payer’s bank account to the merchant’s own verified UPI account. Merchants remain solely responsible for fulfillment, refunds, and customer disputes.'],
        ['3. Flat SaaS Subscription', 'Platform usage is billed strictly as a flat monthly or yearly software subscription with applicable GST invoices. Zero percentage commission is charged on transactions.'],
        ['4. Suspension Rights', 'SetuPay reserves the right to immediately suspend merchant accounts, disable live API keys, freeze payment accounts, and export audit evidence packs upon policy violations or bank/authority notices.'],
      ],
    },
    aup: {
      icon: Ban,
      title: 'Acceptable Use Policy (Section 7.4)',
      subtitle: 'Actively enforced during onboarding review and automated abuse monitoring.',
      sections: [
        ['Prohibited Categories', 'Online gambling & betting, lotteries, adult content, unlicensed lending/loan apps, unlicensed crypto/forex trading, counterfeit or illegal goods, pyramid/Ponzi/MLM schemes, impersonation/phishing, and any collection of money on behalf of a third party.'],
        ['Account Ownership Rule', 'Account rotation is permitted ONLY across UPI accounts owned and individually verified by the same merchant. Rotating funds across third-party accounts to evade bank limits is strictly banned.'],
        ['Enforcement & Escalation', 'Violations create high-severity abuse flags, trigger instant merchant suspension, block live order creation, and are recorded in the immutable admin audit log.'],
      ],
    },
    privacy: {
      icon: Lock,
      title: 'Privacy Policy & DPDP Act 2023 Notice',
      subtitle: 'Data minimization, encryption at rest, and retention controls.',
      sections: [
        ['Fiduciary & Processor Roles', 'Under India’s Digital Personal Data Protection (DPDP) Act, 2023, merchants act as the Data Fiduciary for their buyers’ information. SetuPay acts solely as a Data Processor following the merchant’s instructions.'],
        ['Encryption & Access', 'Sensitive provider credentials, PAN, GSTIN, and webhook signing secrets are encrypted at the application layer with APP_KEY. Firestore rules deny all direct client access.'],
        ['Retention & Deletion', 'Webhook delivery logs carry an automated TTL expiry field. Minimal customer references are retained strictly for audit, dispute defense, and legal compliance.'],
      ],
    },
  };

  const doc = content[type] || content.terms;
  const Icon = doc.icon;

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--brand)]">
            <Icon size={14} /> Legal & Compliance
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">{doc.title}</h1>
          <p className="text-sm text-[var(--text-muted)]">{doc.subtitle}</p>
        </div>

        <div className="p-4 rounded-xl bg-[var(--warning-soft)] text-[var(--warning)] text-xs font-medium">
          Planning template only — have a qualified Indian lawyer and CA review before onboarding external commercial merchants.
        </div>

        <div className="space-y-4">
          {doc.sections.map(([heading, body]) => (
            <div key={heading} className="card p-6 space-y-2">
              <h2 className="text-base font-bold text-[var(--text)]">{heading}</h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  const { notify } = useApp();
  const [form, setForm] = useState({ name: '', email: '', subject: 'Grievance / Compliance Inquiry', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    try {
      await apiFetch('/api/contact', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      setForm({ name: '', email: '', subject: 'Grievance / Compliance Inquiry', message: '' });
      notify('Message received by Grievance & Ops team.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--brand)]">
            <Mail size={14} /> Grievance Redressal
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">Contact & Takedown Desk</h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            For merchant onboarding questions, bank/law-enforcement evidence requests, or Acceptable Use violations, reach our named Grievance Officer.
          </p>
          <div className="card p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[var(--text)]">
              <ShieldCheck size={15} className="text-[var(--brand)]" /> Grievance Officer
            </div>
            <div className="text-[var(--text-muted)]">grievance@setupay.in</div>
            <div className="text-[var(--text-muted)]">SLA: Acknowledgement within 24 hours; resolution within 7 business days.</div>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="card-3d p-6">
            {sent ? (
              <div className="text-center py-8 space-y-3">
                <ShieldCheck size={40} className="mx-auto text-[var(--success)]" />
                <h3 className="font-bold text-lg text-[var(--text)]">Request Logged</h3>
                <p className="text-sm text-[var(--text-muted)]">Your inquiry is now visible in the Admin Grievance Inbox.</p>
                <button type="button" onClick={() => setSent(false)} className="btn btn-secondary">Send Another</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Your Name</label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Subject</label>
                  <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Message / Order Ref (if reporting abuse)</label>
                  <textarea rows={4} className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
                </div>
                <button type="submit" disabled={sending} className="btn btn-primary w-full">
                  <Send size={14} /> {sending ? 'Submitting…' : 'Submit to Grievance Desk'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
