import React, { useEffect, useState } from 'react';
import { Globe, Wallet, KeyRound, CheckCircle2, Code2, ShieldCheck, QrCode, Smartphone } from 'lucide-react';
import { DashboardLayout } from '../components/Layouts.jsx';
import { CopyButton, Modal, StatusBadge } from '../components/UI.jsx';
import { apiFetch } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';

/**
 * Unified, dead-simple single screen where ANY merchant can:
 * 1) Register their Website & Business Info
 * 2) Add their UPI ID & verify ₹1 test UTR
 * 3) Copy their API Key & paste one ready-made code snippet
 */
export function WebsiteSetupPage() {
  const { user, refreshUser, notify } = useApp();
  const [accounts, setAccounts] = useState([]);
  const [savingSite, setSavingSite] = useState(false);
  const [savingUpi, setSavingUpi] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [testUtr, setTestUtr] = useState('');
  const [qrModal, setQrModal] = useState(null);
  const [loadingQr, setLoadingQr] = useState(false);

  const [site, setSite] = useState({
    legal_name: user?.profile?.legal_name || user?.business_name || '',
    website_url: user?.profile?.website_url || '',
    pan: '',
    gst: '',
    webhook_url: user?.webhook_url || '',
  });

  const [upi, setUpi] = useState({
    upi_id: '',
    payee_name: user?.business_name || '',
    account_type: 'business',
  });

  async function loadAccounts() {
    try {
      const res = await apiFetch('/api/merchant/accounts');
      setAccounts(res.accounts || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  const primaryAccount = accounts[0] || null;
  const siteDone = Boolean(user?.profile?.website_url);
  const upiDone = Boolean(primaryAccount);
  const keyDone = Boolean(user?.api_key_prefix || user?.sandbox_api_key_prefix);

  async function saveWebsite(e) {
    e.preventDefault();
    setSavingSite(true);
    try {
      await apiFetch('/api/merchant/verification', {
        method: 'PUT',
        body: JSON.stringify({
          legal_name: site.legal_name,
          website_url: site.website_url,
          pan: site.pan,
          gst: site.gst,
        }),
      });
      await apiFetch('/api/merchant/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          business_name: site.legal_name,
          website_url: site.website_url,
          webhook_url: site.webhook_url,
        }),
      });
      await refreshUser();
      notify('Website saved! Admin review queued if pending.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingSite(false);
    }
  }

  async function addUpi(e) {
    e.preventDefault();
    setSavingUpi(true);
    try {
      await apiFetch('/api/merchant/accounts', {
        method: 'POST',
        body: JSON.stringify({
          label: `${upi.payee_name || 'Main'} UPI`,
          upi_id: upi.upi_id,
          payee_name: upi.payee_name || site.legal_name || user?.business_name,
          provider: 'manual_utr',
          account_type: upi.account_type,
        }),
      });
      setUpi({ ...upi, upi_id: '' });
      await loadAccounts();
      notify('UPI ID added! Verify with a ₹1 test UTR below.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingUpi(false);
    }
  }

  async function openTestQr(accountId) {
    setLoadingQr(true);
    try {
      const res = await apiFetch(`/api/merchant/accounts/${accountId}/test-qr`);
      setQrModal({ accountId, ...res });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoadingQr(false);
    }
  }

  async function verifyTestPayment(accountId) {
    try {
      await apiFetch(`/api/merchant/accounts/${accountId}/verify-test`, {
        method: 'POST',
        body: JSON.stringify({ utr: testUtr }),
      });
      setTestUtr('');
      setQrModal(null);
      await loadAccounts();
      notify('UPI ID verified!');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function generateKey(mode) {
    try {
      const res = await apiFetch('/api/merchant/keys/rotate', {
        method: 'POST',
        body: JSON.stringify({ mode }),
      });
      setNewKey(res.key);
      await refreshUser();
      notify(`New ${mode} API key ready — copy it now!`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const codeSnippet = `fetch("${window.location.origin}/api/v1/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "${newKey || 'YOUR_API_KEY'}"
  },
  body: JSON.stringify({
    amount_paise: 49900, // ₹499
    customer_name: "Buyer Name",
    customer_ref: "ORDER-101"
  })
})
  .then(res => res.json())
  .then(data => {
    window.location.href = data.checkout_url;
  });`;

  return (
    <DashboardLayout
      mode="merchant"
      title="My Website & UPI Setup"
      subtitle="Everything in one simple page — register your website, add your UPI ID, and copy your code."
    >
      {/* Step 1: Register Website */}
      <form onSubmit={saveWebsite} className="card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
              {siteDone ? <CheckCircle2 size={18} /> : '1'}
            </div>
            <div>
              <h2 className="font-bold text-base text-[var(--text)] flex items-center gap-2">
                <Globe size={16} className="text-[var(--brand)]" /> Register Your Website
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Tell us which website will accept UPI payments.</p>
            </div>
          </div>
          <StatusBadge status={user?.is_suspended ? 'suspended' : user?.kyc_status || 'pending'} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Website / Business Name *</label>
            <input className="input" value={site.legal_name} onChange={(e) => setSite({ ...site, legal_name: e.target.value })} placeholder="My Shop" required />
          </div>
          <div>
            <label className="label">Website URL *</label>
            <input className="input" value={site.website_url} onChange={(e) => setSite({ ...site, website_url: e.target.value })} placeholder="https://myshop.in" required />
          </div>
          <div>
            <label className="label">PAN (Optional, encrypted)</label>
            <input className="input font-mono uppercase" value={site.pan} onChange={(e) => setSite({ ...site, pan: e.target.value })} placeholder={user?.profile?.pan_masked || 'ABCDE1234F'} />
          </div>
          <div>
            <label className="label">Payment Alert URL (Webhook, optional)</label>
            <input className="input font-mono" value={site.webhook_url} onChange={(e) => setSite({ ...site, webhook_url: e.target.value })} placeholder="https://myshop.in/api/webhook" />
          </div>
        </div>

        <button type="submit" disabled={savingSite} className="btn btn-primary">
          {savingSite ? 'Saving…' : 'Save Website Details'}
        </button>
      </form>

      {/* Step 2: Add UPI ID */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
            {upiDone ? <CheckCircle2 size={18} /> : '2'}
          </div>
          <div>
            <h2 className="font-bold text-base text-[var(--text)] flex items-center gap-2">
              <Wallet size={16} className="text-[var(--brand)]" /> Add Your UPI ID
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Customers pay straight into this UPI ID. 0% fee.</p>
          </div>
        </div>

        {primaryAccount ? (
          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-sm font-bold text-[var(--text)]">{primaryAccount.upi_id}</div>
              <div className="text-xs text-[var(--text-muted)]">{primaryAccount.payee_name} • {primaryAccount.account_type}</div>
            </div>
            {primaryAccount.test_payment_verified ? (
              <span className="badge bg-[var(--success-soft)] text-[var(--success)]">
                <ShieldCheck size={12} /> Verified
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openTestQr(primaryAccount.id)}
                  disabled={loadingQr}
                  className="btn btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <QrCode size={13} /> {loadingQr ? 'Loading…' : 'Pay ₹1 QR'}
                </button>
                <input
                  className="input !py-1.5 !text-xs font-mono w-40"
                  placeholder="12-digit UTR"
                  value={testUtr}
                  onChange={(e) => setTestUtr(e.target.value)}
                />
                <button type="button" onClick={() => verifyTestPayment(primaryAccount.id)} className="btn btn-primary !py-1.5 !px-3 !text-xs">
                  Verify
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={addUpi} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="label">Your UPI ID *</label>
              <input className="input font-mono" value={upi.upi_id} onChange={(e) => setUpi({ ...upi, upi_id: e.target.value })} placeholder="yourname@paytm" required />
            </div>
            <div>
              <label className="label">Account Holder Name *</label>
              <input className="input" value={upi.payee_name} onChange={(e) => setUpi({ ...upi, payee_name: e.target.value })} placeholder="Business Name" required />
            </div>
            <button type="submit" disabled={savingUpi} className="btn btn-primary w-full">
              {savingUpi ? 'Adding…' : 'Add UPI ID'}
            </button>
          </form>
        )}
      </div>

      {/* Step 3: Get Key & Copy Code */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
              {keyDone ? <CheckCircle2 size={18} /> : '3'}
            </div>
            <div>
              <h2 className="font-bold text-base text-[var(--text)] flex items-center gap-2">
                <Code2 size={16} className="text-[var(--brand)]" /> Connect Your Website
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Generate your API Key and paste this code on your website.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => generateKey('sandbox')} className="btn btn-secondary !py-1.5 !px-3 !text-xs">
              <KeyRound size={13} /> Test Key
            </button>
            <button type="button" onClick={() => generateKey('live')} className="btn btn-primary !py-1.5 !px-3 !text-xs">
              <KeyRound size={13} /> Live Key
            </button>
          </div>
        </div>

        {newKey && (
          <div className="p-3.5 rounded-xl bg-[var(--brand-soft)] border border-emerald-500/30 flex items-center justify-between gap-3">
            <code className="font-mono text-xs text-[var(--text)] truncate">{newKey}</code>
            <CopyButton value={newKey} label="Copy Key" />
          </div>
        )}

        <div className="rounded-xl overflow-hidden border border-[var(--border)]">
          <div className="px-4 py-2.5 bg-[var(--surface-2)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Ready-to-paste code</span>
            <CopyButton value={codeSnippet} label="Copy Code" />
          </div>
          <pre className="p-4 bg-[#081220] text-emerald-200 font-mono text-xs overflow-x-auto leading-relaxed">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      </div>

      {/* Real ₹1 Verification QR Modal */}
      <Modal open={Boolean(qrModal)} onClose={() => setQrModal(null)} title="Pay ₹1 to Verify Your UPI ID">
        {qrModal && (
          <div className="space-y-4 text-center">
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Apne phone ke kisi bhi UPI app (GPay / PhonePe / Paytm) se is QR par <strong>₹1</strong> bhejo. Paisa <strong>seedha aapke apne bank account</strong> mein hi aayega!
            </p>
            <div className="inline-block p-3 rounded-2xl bg-white border-2 border-emerald-500/25 shadow-md">
              <div
                className="w-52 h-52 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: qrModal.qr_svg }}
              />
            </div>
            <div className="font-mono text-xs text-[var(--text)]">{qrModal.upi_id} • ₹1.00</div>
            <a href={qrModal.upi_uri} className="btn btn-secondary w-full !text-xs">
              <Smartphone size={14} /> Open in UPI App (Mobile)
            </a>
            <div className="pt-2 border-t border-[var(--border)] space-y-2 text-left">
              <label className="label">Payment hone ke baad receipt se 12-digit UTR / Ref No. daalo:</label>
              <div className="flex gap-2">
                <input
                  className="input font-mono text-xs"
                  placeholder="e.g. 435619283741"
                  value={testUtr}
                  onChange={(e) => setTestUtr(e.target.value)}
                />
                <button type="button" onClick={() => verifyTestPayment(qrModal.accountId)} className="btn btn-primary !px-4 !text-xs">
                  Verify
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
