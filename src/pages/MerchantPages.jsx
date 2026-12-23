import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  CheckCircle2,
  Clock,
  Webhook,
  Plus,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  KeyRound,
  Wallet,
  FlaskConical,
  CreditCard,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { DashboardLayout } from '../components/Layouts.jsx';
import { CopyButton, EmptyState, Modal, StatCard, StatusBadge } from '../components/UI.jsx';
import { apiFetch } from '../lib/api.js';
import { formatDate, formatDateTime, formatINR, timeAgo } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';

export function MerchantDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/merchant/dashboard')
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <DashboardLayout mode="merchant" title="Merchant Overview" subtitle="Loading telemetry…">
        <div className="text-sm text-[var(--text-muted)]">Loading dashboard metrics…</div>
      </DashboardLayout>
    );
  }

  const { stats, volume_series, recent_orders, accounts, plan } = data;
  const maxVol = Math.max(...volume_series.map((d) => d.volume), 100);

  return (
    <DashboardLayout
      mode="merchant"
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Merchant'}`}
      subtitle={`${user?.business_name || 'Workspace'} • Direct-to-UPI settlement (0% platform cut)`}
      actions={
        <Link to="/dashboard/orders" className="btn btn-primary !py-1.5 !px-3 !text-xs">
          <Plus size={14} /> New Order
        </Link>
      }
    >
      {user?.is_suspended && (
        <div className="p-4 rounded-2xl bg-[var(--danger-soft)] border border-red-500/30 flex items-start gap-3 text-sm text-[var(--danger)]">
          <ShieldAlert size={20} className="shrink-0 mt-0.5" />
          <div>
            <strong>Account Suspended:</strong> {user.suspension_reason || 'Live order creation is disabled.'}
          </div>
        </div>
      )}

      {user?.kyc_status === 'pending' && !user?.is_suspended && (
        <div className="p-4 rounded-2xl bg-[var(--warning-soft)] border border-amber-500/30 flex items-start gap-3 text-sm text-[var(--warning)]">
          <AlertTriangle size={20} className="shrink-0 mt-0.5" />
          <div>
            <strong>KYC Review Pending:</strong> Live API keys are locked until admin approval. Use <strong>Sandbox mode</strong> to test dynamic QR and webhooks right now.
          </div>
        </div>
      )}

      {/* Easy 3-Step Quick Start Guide (Zero Confusion) */}
      {(() => {
        const step1Done = user?.kyc_status === 'approved';
        const step2Done = accounts.length > 0 && accounts.some((a) => a.test_payment_verified);
        const step3Done = Boolean(user?.api_key_prefix || user?.webhook_url);
        const quickSteps = [
          {
            num: '1',
            title: 'Verify Business',
            desc: 'Apna business naam, website link aur PAN/GST submit karo.',
            done: step1Done,
            badge: step1Done ? 'Done' : user?.kyc_status === 'pending' ? 'Waiting Review' : 'Start Here',
            to: '/dashboard/setup',
            cta: step1Done ? 'View Website' : 'Setup Website →',
          },
          {
            num: '2',
            title: 'Add Your UPI ID',
            desc: 'Jis UPI account mein paisa chahiye wo add karo aur ₹1 test verify karo.',
            done: step2Done,
            badge: step2Done ? 'Done' : accounts.length > 0 ? 'Test ₹1 Left' : 'Required',
            to: '/dashboard/setup',
            cta: step2Done ? 'Manage UPI' : 'Add UPI ID →',
          },
          {
            num: '3',
            title: 'Connect Website',
            desc: 'Apni secret API Key copy karo aur website par paste karke payments lo.',
            done: step3Done,
            badge: step3Done ? 'Ready' : 'Final Step',
            to: '/dashboard/setup',
            cta: 'Get Key & Code →',
          },
        ];

        return (
          <div className="card-3d p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[var(--text)]">
                  Start Taking Payments in 3 Easy Steps
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  No confusion — bas ye 3 steps follow karo aur aapki website par UPI payment chalu!
                </p>
              </div>
              <Link to="/docs" className="btn btn-secondary !py-1.5 !px-3 !text-xs self-start">
                Copy Ready Code
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {quickSteps.map((s) => (
                <div
                  key={s.num}
                  className="p-4 rounded-2xl border flex flex-col justify-between gap-3 transition"
                  style={{
                    background: s.done ? 'var(--success-soft)' : 'var(--surface-2)',
                    borderColor: s.done ? 'rgba(16,185,129,0.35)' : 'var(--border)',
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold"
                        style={{
                          background: s.done ? 'var(--success)' : 'var(--brand)',
                          color: '#fff',
                        }}
                      >
                        {s.done ? '✓' : s.num}
                      </span>
                      <span
                        className="badge"
                        style={{
                          background: s.done ? 'rgba(16,185,129,0.18)' : 'var(--surface)',
                          color: s.done ? 'var(--success)' : 'var(--text-muted)',
                        }}
                      >
                        {s.badge}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-[var(--text)]">{s.title}</div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">{s.desc}</p>
                  </div>
                  <Link
                    to={s.to}
                    className={`btn w-full !py-2 !text-xs ${s.done ? 'btn-secondary' : 'btn-primary'}`}
                  >
                    {s.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* KPI 3D Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Live Paid Volume"
          value={formatINR(stats.total_volume_paise)}
          hint={`${stats.paid_count} verified orders`}
          trend="0% Fee"
          icon={IndianRupee}
        />
        <StatCard
          label="Success Rate"
          value={`${stats.success_rate}%`}
          hint={`${stats.pending_count} awaiting action`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Active UPI Accounts"
          value={stats.active_accounts}
          hint={`Plan limit: ${plan?.entitlements?.max_upi_accounts || 2}`}
          icon={Wallet}
        />
        <StatCard
          label="Webhook Delivery"
          value={`${stats.webhook_delivery_rate}%`}
          hint="HMAC-SHA256 signed outbox"
          icon={Webhook}
        />
      </div>

      {/* Volume Chart + Quick Account Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="card-3d p-6 lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-[var(--text)]">7-Day Direct UPI Volume</h2>
              <p className="text-xs text-[var(--text-muted)]">Pre-computed daily rollup (INR settled straight to your accounts)</p>
            </div>
            <span className="badge bg-[var(--brand-soft)] text-[var(--brand)]">{plan?.name} Plan</span>
          </div>

          <div className="grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-48 pt-4">
            {volume_series.map((bar) => {
              const pct = Math.max(10, Math.round((bar.volume / maxVol) * 100));
              const isToday = bar.day === 'Today';
              return (
                <div key={bar.day} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] font-mono text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition">
                    ₹{bar.volume}
                  </div>
                  <div
                    className="w-full rounded-t-xl transition-all duration-300 group-hover:brightness-110"
                    style={{
                      height: `${pct}%`,
                      background: isToday
                        ? 'linear-gradient(180deg, #10b981 0%, #047857 100%)'
                        : 'linear-gradient(180deg, rgba(16,185,129,0.45) 0%, rgba(13,148,136,0.22) 100%)',
                      boxShadow: isToday ? '0 8px 20px -6px rgba(5,150,105,0.5)' : 'none',
                    }}
                  />
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">{bar.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-3d p-6 lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[var(--text)]">Own UPI Accounts</h2>
            <Link to="/dashboard/accounts" className="text-xs font-semibold text-[var(--brand)] hover:underline">Manage</Link>
          </div>

          <div className="space-y-3">
            {accounts.slice(0, 3).map((acc) => {
              const pct = Math.min(100, Math.round((acc.today_total_paise / (acc.daily_limit_paise || 1)) * 100));
              return (
                <div key={acc.id} className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text)] truncate">{acc.label}</span>
                    <StatusBadge status={acc.is_frozen ? 'suspended' : acc.name_match_status} />
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">{acc.upi_id}</div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                      <span>Today: {formatINR(acc.today_total_paise)}</span>
                      <span>Cap: {formatINR(acc.daily_limit_paise)}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                      <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-bold text-base text-[var(--text)]">Recent Orders</h2>
          <Link to="/dashboard/orders" className="text-xs font-semibold text-[var(--brand)] hover:underline">View all →</Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order No</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>UPI Account</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recent_orders.map((o) => (
                <tr key={o.order_no}>
                  <td className="font-mono text-xs font-semibold text-[var(--text)]">
                    {o.order_no}
                    {o.is_sandbox && <span className="ml-2 badge bg-[var(--info-soft)] text-[var(--info)]">SB</span>}
                  </td>
                  <td>
                    <div className="font-medium text-[var(--text)]">{o.customer_name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-mono">{o.customer_ref}</div>
                  </td>
                  <td className="font-bold text-[var(--text)]">{formatINR(o.amount_paise)}</td>
                  <td className="font-mono text-xs text-[var(--text-muted)]">{o.upi_id}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-xs text-[var(--text-muted)]">{timeAgo(o.created_at)}</td>
                  <td>
                    <Link to={`/pay/${o.order_no}`} className="btn btn-secondary !py-1 !px-2.5 !text-xs">
                      Checkout <ExternalLink size={11} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MerchantOrdersPage() {
  const { notify } = useApp();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ amount: '499', customer_name: 'Aarav Singh', customer_ref: '', note: 'Pro Subscription', is_sandbox: false });

  async function load() {
    const params = new URLSearchParams();
    if (filter !== 'all') params.set('status', filter);
    if (q) params.set('q', q);
    const res = await apiFetch(`/api/merchant/orders?${params.toString()}`);
    setOrders(res.orders || []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [filter]);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/merchant/orders', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(form.amount),
          customer_name: form.customer_name,
          customer_ref: form.customer_ref || undefined,
          note: form.note,
          is_sandbox: form.is_sandbox,
        }),
      });
      notify(`Order ${res.order.order_no} created!`);
      setModalOpen(false);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleApprove(orderNo) {
    try {
      await apiFetch(`/api/merchant/orders/${orderNo}/approve`, { method: 'POST' });
      notify(`Order ${orderNo} approved & webhook dispatched.`);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <DashboardLayout
      mode="merchant"
      title="Orders & Sandbox"
      subtitle="Create dynamic UPI QR links, review manual UTR proofs, and test sandbox checkout."
      actions={
        <button type="button" onClick={() => setModalOpen(true)} className="btn btn-primary !py-1.5 !px-3 !text-xs">
          <Plus size={14} /> Create Order
        </button>
      }
    >
      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'paid', 'pending', 'review', 'expired'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                filter === st ? 'bg-[var(--brand)] text-white' : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              className="input !pl-8 !py-1.5 !text-xs"
              placeholder="Search order no, UTR, buyer…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
            />
          </div>
          <button type="button" onClick={load} className="btn btn-secondary !py-1.5 !px-2.5 !text-xs">
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState title="No matching orders" description="Create a live or sandbox order to generate a dynamic UPI QR checkout." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order No</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>UTR Ref</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.order_no}>
                    <td className="font-mono text-xs font-semibold">
                      {o.order_no}
                      {o.is_sandbox && <span className="ml-2 badge bg-[var(--info-soft)] text-[var(--info)]">Sandbox</span>}
                    </td>
                    <td>
                      <div className="font-medium text-[var(--text)]">{o.customer_name}</div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)]">{o.upi_id}</div>
                    </td>
                    <td className="font-bold">{formatINR(o.amount_paise)}</td>
                    <td className="font-mono text-xs text-[var(--text-muted)]">{o.utr || '—'}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="text-xs text-[var(--text-muted)]">{formatDateTime(o.created_at)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link to={`/pay/${o.order_no}`} className="btn btn-secondary !py-1 !px-2.5 !text-xs">
                          Pay Link
                        </Link>
                        {(o.status === 'review' || o.status === 'pending') && (
                          <button type="button" onClick={() => handleApprove(o.order_no)} className="btn btn-primary !py-1 !px-2.5 !text-xs">
                            Approve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Dynamic UPI Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Amount (INR ₹)</label>
              <input type="number" min="1" step="0.01" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
            <div>
              <label className="label">Customer Name</label>
              <input className="input" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="label">Customer Reference / Invoice ID</label>
            <input className="input font-mono" value={form.customer_ref} onChange={(e) => setForm({ ...form, customer_ref: e.target.value })} placeholder="INV-2026-101" />
          </div>
          <div>
            <label className="label">Payment Note</label>
            <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--info-soft)] text-xs font-semibold text-[var(--info)] cursor-pointer">
            <input type="checkbox" checked={form.is_sandbox} onChange={(e) => setForm({ ...form, is_sandbox: e.target.checked })} />
            <FlaskConical size={14} /> Create in Sandbox Mode (isolated test order)
          </label>
          <button type="submit" className="btn btn-primary w-full">Generate UPI QR & Checkout URL</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

export function MerchantAccountsPage() {
  const { notify } = useApp();
  const [accounts, setAccounts] = useState([]);
  const [providers, setProviders] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ label: '', upi_id: '', payee_name: '', provider: 'paytm_business', account_type: 'business' });
  const [testUtrs, setTestUtrs] = useState({});

  async function load() {
    const res = await apiFetch('/api/merchant/accounts');
    setAccounts(res.accounts || []);
    setProviders(res.providers || []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/merchant/accounts', { method: 'POST', body: JSON.stringify(form) });
      notify('Merchant-owned UPI account added. Complete ₹1 test payment proof.');
      setModalOpen(false);
      setForm({ label: '', upi_id: '', payee_name: '', provider: 'paytm_business', account_type: 'business' });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function verifyTest(accountId) {
    try {
      await apiFetch(`/api/merchant/accounts/${accountId}/verify-test`, {
        method: 'POST',
        body: JSON.stringify({ utr: testUtrs[accountId] || '' }),
      });
      notify('Test payment verified — account control confirmed!');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <DashboardLayout
      mode="merchant"
      title="Merchant UPI Accounts"
      subtitle="Strict own-account-only rule: cross-merchant account reuse is blocked."
      actions={
        <button type="button" onClick={() => setModalOpen(true)} className="btn btn-primary !py-1.5 !px-3 !text-xs">
          <Plus size={14} /> Add UPI Account
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {accounts.map((acc) => (
          <div key={acc.id} className="card-3d p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-[var(--text)]">{acc.label}</h3>
                <div className="font-mono text-xs text-[var(--brand)] mt-0.5">{acc.upi_id}</div>
              </div>
              <StatusBadge status={acc.is_frozen ? 'suspended' : acc.name_match_status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              <div>
                <span className="text-[var(--text-muted)] block">Provider</span>
                <span className="font-semibold text-[var(--text)]">{acc.provider}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Account Type</span>
                <span className="font-semibold capitalize text-[var(--text)]">{acc.account_type}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Today Collected</span>
                <span className="font-semibold text-[var(--text)]">{formatINR(acc.today_total_paise)}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Daily Cap</span>
                <span className="font-semibold text-[var(--text)]">{formatINR(acc.daily_limit_paise)}</span>
              </div>
            </div>

            {acc.account_type === 'personal' && (
              <div className="p-3 rounded-xl bg-[var(--warning-soft)] text-[var(--warning)] text-xs font-medium">
                Personal UPI account flagged: lower daily limits apply per bank/NPCI guidance (Section 7.5).
              </div>
            )}

            {acc.test_payment_verified ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
                <CheckCircle2 size={14} /> Control verified via test UTR: <span className="font-mono">{acc.test_payment_utr}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  className="input !py-1.5 !text-xs font-mono"
                  placeholder="Enter ₹1 test payment UTR (12 digits)"
                  value={testUtrs[acc.id] || ''}
                  onChange={(e) => setTestUtrs({ ...testUtrs, [acc.id]: e.target.value })}
                />
                <button type="button" onClick={() => verifyTest(acc.id)} className="btn btn-secondary !py-1.5 !px-3 !text-xs">
                  Verify
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Merchant-Owned UPI Account">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="label">Account Label</label>
            <input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Primary Current Account" required />
          </div>
          <div>
            <label className="label">UPI ID (VPA)</label>
            <input className="input font-mono" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} placeholder="yourbusiness@paytm" required />
          </div>
          <div>
            <label className="label">Payee Name (must match Legal Name)</label>
            <input className="input" value={form.payee_name} onChange={(e) => setForm({ ...form, payee_name: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Verifier Adapter</label>
              <select className="input" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Account Type</label>
              <select className="input" value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}>
                <option value="business">Business / Current</option>
                <option value="personal">Personal (Flagged / Capped)</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-full">Save Encrypted Account</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

export function MerchantWebhooksPage() {
  const { notify } = useApp();
  const [data, setData] = useState({ outbox: [], logs: [], webhook_url: '', secret_preview: '' });

  async function load() {
    const res = await apiFetch('/api/merchant/webhooks');
    setData(res);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function retry(id) {
    try {
      await apiFetch(`/api/merchant/webhooks/${id}/retry`, { method: 'POST' });
      notify('Webhook replayed with fresh HMAC timestamp signature.');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <DashboardLayout mode="merchant" title="Webhooks & Outbox" subtitle="Reliable delivery queue with HMAC-SHA256 signatures and TTL logs.">
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Target Endpoint</div>
          <div className="font-mono text-sm text-[var(--text)]">{data.webhook_url || 'Not configured yet (set in Settings)'}</div>
        </div>
        <div className="text-xs font-mono text-[var(--text-muted)] bg-[var(--surface-2)] px-3 py-2 rounded-xl border border-[var(--border)]">
          Secret: {data.secret_preview || '—'}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] font-bold text-sm text-[var(--text)]">Outbox Dispatch Queue</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Order No</th>
                <th>Status</th>
                <th>HTTP</th>
                <th>Attempts</th>
                <th>Last Error</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.outbox.map((w) => (
                <tr key={w.id}>
                  <td className="font-mono text-xs font-semibold">{w.event}</td>
                  <td className="font-mono text-xs">{w.order_no}</td>
                  <td><StatusBadge status={w.status} /></td>
                  <td className="font-mono text-xs">{w.http_status || '—'}</td>
                  <td className="text-xs">{w.attempts}</td>
                  <td className="text-xs text-[var(--text-muted)] max-w-xs truncate">{w.last_error || '—'}</td>
                  <td>
                    <button type="button" onClick={() => retry(w.id)} className="btn btn-secondary !py-1 !px-2.5 !text-xs">
                      <RefreshCw size={12} /> Replay
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MerchantBillingPage() {
  const { notify } = useApp();
  const [data, setData] = useState(null);
  const [utrMap, setUtrMap] = useState({});

  async function load() {
    const res = await apiFetch('/api/merchant/billing');
    setData(res);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function payInvoice(id) {
    try {
      await apiFetch(`/api/merchant/billing/invoices/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ utr: utrMap[id] || '' }),
      });
      notify(`Invoice ${id} marked paid via SaaS billing.`);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  if (!data) {
    return (
      <DashboardLayout mode="merchant" title="SaaS Billing" subtitle="Loading subscription & invoices…">
        <div className="text-sm text-[var(--text-muted)]">Loading…</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout mode="merchant" title="SaaS Subscription & Billing" subtitle="Flat software fee billed separately — zero commission on customer payments.">
      <div className="card-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--brand-soft)] text-[var(--brand)]">
            <CreditCard size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[var(--text)]">{data.plan?.name} Plan</h2>
              <StatusBadge status={data.subscription?.status || 'active'} />
            </div>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              {formatINR(data.plan?.monthly_paise)} / month • 0% transaction commission • Renews {formatDate(data.subscription?.current_period_end)}
            </p>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] font-bold text-sm text-[var(--text)]">GST Invoices</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Description</th>
                <th>Subtotal</th>
                <th>GST (18%)</th>
                <th>Total</th>
                <th>Status</th>
                <th>Pay / UTR</th>
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-mono text-xs font-semibold">{inv.id}</td>
                  <td className="text-xs">{inv.plan_name}</td>
                  <td className="text-xs">{formatINR(inv.subtotal_paise)}</td>
                  <td className="text-xs">{formatINR(inv.gst_paise)}</td>
                  <td className="font-bold">{formatINR(inv.total_paise)}</td>
                  <td><StatusBadge status={inv.status} /></td>
                  <td>
                    {inv.status === 'paid' ? (
                      <span className="font-mono text-xs text-[var(--text-muted)]">UTR: {inv.utr}</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          className="input !py-1 !text-xs font-mono w-36"
                          placeholder="12-digit UTR"
                          value={utrMap[inv.id] || ''}
                          onChange={(e) => setUtrMap({ ...utrMap, [inv.id]: e.target.value })}
                        />
                        <button type="button" onClick={() => payInvoice(inv.id)} className="btn btn-primary !py-1 !px-2.5 !text-xs">
                          Submit
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data.credit_notes?.length > 0 && (
        <div className="card p-5 space-y-2">
          <div className="font-bold text-sm text-[var(--text)]">Credit Notes</div>
          {data.credit_notes.map((cn) => (
            <div key={cn.id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              <span className="font-mono font-semibold">{cn.id} ({cn.invoice_id})</span>
              <span className="text-[var(--text-muted)]">{cn.reason}</span>
              <span className="font-bold text-[var(--success)]">-{formatINR(cn.amount_paise)}</span>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function MerchantSettingsPage() {
  const { user, refreshUser, notify } = useApp();
  const [webhookUrl, setWebhookUrl] = useState(user?.webhook_url || '');
  const [domains, setDomains] = useState((user?.allowed_redirect_domains || []).join(', '));
  const [newKey, setNewKey] = useState(null);

  async function saveSettings(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/merchant/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          webhook_url: webhookUrl,
          allowed_redirect_domains: domains.split(',').map((d) => d.trim()).filter(Boolean),
        }),
      });
      await refreshUser();
      notify('Merchant settings saved.');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function rotate(mode) {
    try {
      const res = await apiFetch('/api/merchant/keys/rotate', { method: 'POST', body: JSON.stringify({ mode }) });
      setNewKey({ mode, key: res.key });
      await refreshUser();
      notify(`New ${mode} API key generated (stored as SHA-256 hash).`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <DashboardLayout mode="merchant" title="API Keys & Settings" subtitle="Hashed API keys, webhook endpoints, and redirect domain allow-list.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-3d p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-[var(--text)]">
            <KeyRound size={18} className="text-[var(--brand)]" /> API Keys (SHA-256 Hashed)
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text)]">Live API Key</span>
              <button type="button" onClick={() => rotate('live')} className="btn btn-secondary !py-1 !px-2.5 !text-xs">Rotate Live</button>
            </div>
            <div className="font-mono text-xs text-[var(--text-muted)]">{user?.api_key_prefix ? `${user.api_key_prefix}••••••••••` : 'Locked until KYC approved'}</div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text)]">Sandbox API Key</span>
              <button type="button" onClick={() => rotate('sandbox')} className="btn btn-secondary !py-1 !px-2.5 !text-xs">Rotate Sandbox</button>
            </div>
            <div className="font-mono text-xs text-[var(--text-muted)]">{user?.sandbox_api_key_prefix ? `${user.sandbox_api_key_prefix}••••••••••` : '—'}</div>
          </div>

          {newKey && (
            <div className="p-4 rounded-xl bg-[var(--brand-soft)] border border-emerald-500/30 space-y-2">
              <div className="text-xs font-bold text-[var(--brand)]">Copy your new {newKey.mode} key now (shown once):</div>
              <div className="flex items-center gap-2">
                <code className="font-mono text-xs bg-[var(--surface)] px-2.5 py-1.5 rounded-lg flex-1 truncate">{newKey.key}</code>
                <CopyButton value={newKey.key} label="Copy" />
              </div>
            </div>
          )}
        </div>

        <form onSubmit={saveSettings} className="card-3d p-6 space-y-4">
          <h3 className="font-bold text-[var(--text)]">Webhook & Redirect Allow-List</h3>
          <div>
            <label className="label">Webhook HTTPS URL</label>
            <input className="input font-mono" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://yourdomain.com/webhooks/setupay" />
          </div>
          <div>
            <label className="label">Allowed Redirect Domains (Open-Redirect Protection)</label>
            <input className="input font-mono" value={domains} onChange={(e) => setDomains(e.target.value)} placeholder="yourdomain.com, checkout.yourdomain.com" />
          </div>
          <div className="p-3 rounded-xl bg-[var(--surface-2)] text-xs text-[var(--text-muted)] space-y-1">
            <div><strong>Encrypted PAN:</strong> <span className="font-mono">{user?.profile?.pan_masked || '—'}</span></div>
            <div><strong>Encrypted GSTIN:</strong> <span className="font-mono">{user?.profile?.gst_masked || '—'}</span></div>
          </div>
          <button type="submit" className="btn btn-primary w-full">Save Settings</button>
        </form>
      </div>

      {/* Super Simple Copy-Paste Integration Snippet */}
      <div className="card p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-[var(--text)]">Paste This on Your Website Backend (Done in 1 Minute!)</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Replace <code className="font-mono">YOUR_API_KEY</code> with your key above and redirect the buyer to <code className="font-mono">data.checkout_url</code>.
            </p>
          </div>
          <CopyButton
            value={`fetch("http://localhost:4000/api/v1/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "YOUR_API_KEY"
  },
  body: JSON.stringify({
    amount_paise: 49900,
    customer_name: "Buyer Name",
    customer_ref: "ORDER-101"
  })
}).then(r => r.json()).then(d => console.log(d.checkout_url));`}
            label="Copy Code"
          />
        </div>
        <pre className="p-4 rounded-xl bg-[#081220] text-emerald-200 font-mono text-xs overflow-x-auto leading-relaxed">
{`fetch("http://localhost:4000/api/v1/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "YOUR_API_KEY"
  },
  body: JSON.stringify({
    amount_paise: 49900, // ₹499.00
    customer_name: "Buyer Name",
    customer_ref: "ORDER-101"
  })
}).then(r => r.json()).then(d => console.log(d.checkout_url));`}
        </pre>
      </div>
    </DashboardLayout>
  );
}

export function MerchantVerificationPage() {
  const { user, refreshUser, notify } = useApp();
  const [accounts, setAccounts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    legal_name: user?.profile?.legal_name || user?.business_name || '',
    business_type: user?.profile?.business_type || 'Sole Proprietorship',
    category: user?.profile?.category || 'saas_digital_goods',
    website_url: user?.profile?.website_url || '',
    support_phone: user?.profile?.support_phone || '',
    pan: '',
    gst: '',
    doc_proof_url: user?.profile?.doc_proof_url || '',
  });

  useEffect(() => {
    apiFetch('/api/merchant/accounts')
      .then((res) => setAccounts(res.accounts || []))
      .catch(() => {});
  }, []);

  const hasProfile = Boolean(user?.profile?.legal_name && user?.profile?.website_url);
  const hasPan = Boolean(user?.profile?.pan_masked && user?.profile?.pan_masked !== 'Pending');
  const hasAccount = accounts.length > 0;
  const hasTestProof = accounts.some((a) => a.test_payment_verified);
  const steps = [
    { label: 'Business Profile & Website URL', done: hasProfile, hint: 'Legal name, business type & active website/app link' },
    { label: 'Encrypted PAN / GST Submitted', done: hasPan, hint: 'Stored encrypted using APP_KEY (never exposed)' },
    { label: 'Merchant-Owned UPI Account Added', done: hasAccount, hint: 'Name matched against legal business name' },
    { label: '₹1 Test Payment Proof Verified', done: hasTestProof, hint: '12-digit UTR proves direct control of UPI ID' },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((doneCount / steps.length) * 100);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/merchant/verification', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshUser();
      notify('Verification profile submitted & synced to Firestore! Awaiting admin KYC review.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      mode="merchant"
      title="KYC & Verification Hub"
      subtitle="Complete all 4 checks to unlock Live API keys and direct-to-UPI collection."
    >
      {/* Progress Card */}
      <div className="card-3d p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[var(--text)]">Verification Progress</h2>
              <StatusBadge status={user?.is_suspended ? 'suspended' : user?.kyc_status || 'pending'} />
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {doneCount} of {steps.length} checks completed • Live API keys unlock after admin approval.
            </p>
          </div>
          <div className="text-2xl font-extrabold text-[var(--brand)] font-mono">{progressPct}%</div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[var(--surface-2)] border border-[var(--border)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg, #059669 0%, #14b8a6 100%)',
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {steps.map((s) => (
            <div
              key={s.label}
              className="p-3.5 rounded-xl border text-xs space-y-1"
              style={{
                background: s.done ? 'var(--success-soft)' : 'var(--surface-2)',
                borderColor: s.done ? 'rgba(16,185,129,0.3)' : 'var(--border)',
              }}
            >
              <div className="flex items-center gap-1.5 font-bold text-[var(--text)]">
                <CheckCircle2 size={14} className={s.done ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'} />
                <span>{s.label}</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{s.hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* KYC Submission Form */}
      <form onSubmit={handleSubmit} className="card-3d p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-[var(--text)]">Business Verification Details (KYC-Lite)</h3>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">Encrypted via APP_KEY</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Legal / Business Name *</label>
            <input className="input" value={form.legal_name} onChange={(e) => setForm({ ...form, legal_name: e.target.value })} required placeholder="Your Brand LLP" />
          </div>
          <div>
            <label className="label">Business Type</label>
            <select className="input" value={form.business_type} onChange={(e) => setForm({ ...form, business_type: e.target.value })}>
              <option>Sole Proprietorship</option>
              <option>LLP</option>
              <option>Private Limited</option>
              <option>Individual Creator</option>
            </select>
          </div>
          <div>
            <label className="label">Business Category (AUP Screened)</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="saas_digital_goods">SaaS / Digital Goods</option>
              <option value="ecommerce_retail">E-Commerce / Retail</option>
              <option value="education_coaching">Education / Courses</option>
              <option value="services_agency">Agency / Services</option>
            </select>
          </div>
          <div>
            <label className="label">Website / App URL *</label>
            <input className="input" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} required placeholder="https://yourwebsite.com" />
          </div>
          <div>
            <label className="label">Support Phone</label>
            <input className="input" value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} placeholder="+91 98XXXXXX10" />
          </div>
          <div>
            <label className="label">Business Proof Link (Drive/PDF URL, optional)</label>
            <input className="input" value={form.doc_proof_url} onChange={(e) => setForm({ ...form, doc_proof_url: e.target.value })} placeholder="https://..." />
          </div>
          <div>
            <label className="label">PAN (Current: {user?.profile?.pan_masked || 'Not set'})</label>
            <input className="input font-mono uppercase" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} placeholder="ABCDE1234F" />
          </div>
          <div>
            <label className="label">GSTIN (Current: {user?.profile?.gst_masked || 'Not set'})</label>
            <input className="input font-mono uppercase" value={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.value })} placeholder="27ABCDE1234F1Z5" />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Submitting…' : 'Submit for Admin KYC Review'}
          </button>
          <Link to="/dashboard/accounts" className="btn btn-secondary">
            Step 3–4: Add & Verify UPI Account →
          </Link>
        </div>
      </form>
    </DashboardLayout>
  );
}
