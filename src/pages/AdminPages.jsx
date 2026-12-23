import React, { useEffect, useState } from 'react';
import {
  Users,
  ShieldAlert,
  IndianRupee,
  AlertTriangle,
  Download,
  CheckCircle2,
  Ban,
  Database,
  ScrollText,
  Palette,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { DashboardLayout } from '../components/Layouts.jsx';
import { StatCard, StatusBadge, CopyButton } from '../components/UI.jsx';
import { apiFetch } from '../lib/api.js';
import { formatDateTime, formatINR, timeAgo } from '../lib/format.js';
import { useApp } from '../context/AppContext.jsx';

export function AdminOverviewPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/overview').then(setData).catch(() => {});
  }, []);

  if (!data) {
    return (
      <DashboardLayout mode="admin" title="Admin Operations" subtitle="Loading platform health…">
        <div className="text-sm text-[var(--text-muted)]">Loading…</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout mode="admin" title="Admin Operations Overview" subtitle="Multi-merchant KYC queue, abuse monitoring, and immutable audit stream.">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Merchants" value={data.stats.total_merchants} hint={`${data.stats.approved_merchants} approved • ${data.stats.suspended_merchants} suspended`} icon={Users} />
        <StatCard label="Pending KYC" value={data.stats.pending_kyc} hint="Awaiting review queue" icon={ShieldAlert} accent="var(--warning)" />
        <StatCard label="Platform Volume" value={formatINR(data.stats.paid_volume_paise)} hint={`${data.stats.total_orders} live orders (0% held)`} icon={IndianRupee} />
        <StatCard label="Open Abuse Flags" value={data.stats.open_abuse_flags} hint={`${data.stats.webhook_retrying} webhook retries`} icon={AlertTriangle} accent="var(--danger)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-3d p-6 space-y-4">
          <h2 className="font-bold text-base text-[var(--text)]">Pending KYC Queue</h2>
          {data.pending_queue.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">All merchants reviewed. Queue is empty.</p>
          ) : (
            <div className="space-y-3">
              {data.pending_queue.map((m) => (
                <div key={m.id} className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm text-[var(--text)]">{m.business_name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{m.email} • {m.profile?.category}</div>
                  </div>
                  <StatusBadge status={m.kyc_status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-3d p-6 space-y-4">
          <h2 className="font-bold text-base text-[var(--text)]">Recent Audit Log</h2>
          <div className="space-y-2.5">
            {data.recent_audit.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[var(--brand)]">{a.action}</span>
                  <span className="text-[var(--text-muted)]">{timeAgo(a.created_at)}</span>
                </div>
                <div className="text-[var(--text-muted)]">{a.reason}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminMerchantsPage() {
  const { notify } = useApp();
  const [merchants, setMerchants] = useState([]);

  async function load() {
    const res = await apiFetch('/api/admin/merchants');
    setMerchants(res.merchants || []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function updateKyc(id, status) {
    try {
      await apiFetch(`/api/admin/merchants/${id}/kyc`, {
        method: 'POST',
        body: JSON.stringify({ status, reason: `Admin review set status to ${status}.` }),
      });
      notify(`Merchant KYC updated to ${status}.`);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function toggleSuspend(m) {
    try {
      if (m.is_suspended) {
        await apiFetch(`/api/admin/merchants/${m.id}/unsuspend`, { method: 'POST', body: JSON.stringify({ reason: 'Compliance cleared.' }) });
        notify(`${m.business_name} reinstated.`);
      } else {
        await apiFetch(`/api/admin/merchants/${m.id}/suspend`, { method: 'POST', body: JSON.stringify({ reason: 'Suspended by admin compliance ops.' }) });
        notify(`${m.business_name} suspended; live keys revoked.`);
      }
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function exportEvidence(m) {
    try {
      const pack = await apiFetch(`/api/admin/merchants/${m.id}/evidence`);
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `setupay-evidence-${m.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Evidence pack downloaded & logged in audit trail.');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <DashboardLayout mode="admin" title="Merchants & KYC Review" subtitle="Approve/reject KYC, suspend immediately, or export bank/authority evidence packs.">
      <div className="card overflow-hidden">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>PAN / GST</th>
                <th>Category</th>
                <th>Accounts / Orders</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {merchants.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="font-bold text-[var(--text)]">{m.business_name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{m.email}</div>
                  </td>
                  <td className="font-mono text-xs text-[var(--text-muted)]">
                    <div>{m.profile?.pan_masked}</div>
                    <div>{m.profile?.gst_masked}</div>
                  </td>
                  <td className="text-xs text-[var(--text-muted)]">{m.profile?.category}</td>
                  <td className="text-xs">{m.account_count} UPI • {m.order_count} orders</td>
                  <td><StatusBadge status={m.is_suspended ? 'suspended' : m.kyc_status} /></td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {m.kyc_status === 'pending' && (
                        <>
                          <button type="button" onClick={() => updateKyc(m.id, 'approved')} className="btn btn-primary !py-1 !px-2.5 !text-xs">
                            <CheckCircle2 size={12} /> Approve
                          </button>
                          <button type="button" onClick={() => updateKyc(m.id, 'rejected')} className="btn btn-secondary !py-1 !px-2.5 !text-xs">
                            Reject
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => toggleSuspend(m)} className={`btn ${m.is_suspended ? 'btn-secondary' : 'btn-danger'} !py-1 !px-2.5 !text-xs`}>
                        <Ban size={12} /> {m.is_suspended ? 'Reinstate' : 'Suspend'}
                      </button>
                      <button type="button" onClick={() => exportEvidence(m)} className="btn btn-secondary !py-1 !px-2.5 !text-xs" title="Export Evidence Pack">
                        <Download size={12} /> Evidence
                      </button>
                    </div>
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

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    apiFetch('/api/admin/orders').then((res) => setOrders(res.orders || [])).catch(() => {});
  }, []);

  return (
    <DashboardLayout mode="admin" title="Global Orders Debugger" subtitle="Cross-merchant read-only order and verification lease monitor.">
      <div className="card overflow-hidden">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order No</th>
                <th>Merchant ID</th>
                <th>UPI ID</th>
                <th>Amount</th>
                <th>UTR</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.order_no}>
                  <td className="font-mono text-xs font-semibold">{o.order_no}</td>
                  <td className="font-mono text-xs text-[var(--text-muted)]">{o.merchant_id}</td>
                  <td className="font-mono text-xs text-[var(--text-muted)]">{o.upi_id}</td>
                  <td className="font-bold">{formatINR(o.amount_paise)}</td>
                  <td className="font-mono text-xs">{o.utr || '—'}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-xs text-[var(--text-muted)]">{formatDateTime(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminAbuseFlagsPage() {
  const { notify } = useApp();
  const [flags, setFlags] = useState([]);

  async function load() {
    const res = await apiFetch('/api/admin/abuse-flags');
    setFlags(res.flags || []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function resolveFlag(id) {
    await apiFetch(`/api/admin/abuse-flags/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolution: 'Reviewed and closed by admin compliance.' }),
    });
    notify('Abuse flag resolved.');
    load();
  }

  return (
    <DashboardLayout mode="admin" title="Abuse Monitoring & Flags" subtitle="Automated rules catching duplicate UTRs, personal accounts, and volume anomalies.">
      <div className="space-y-4">
        {flags.map((f) => (
          <div key={f.id} className="card-3d p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={f.severity} />
                <span className="font-mono text-xs font-bold text-[var(--text)]">{f.rule}</span>
                <span className="text-xs text-[var(--text-muted)]">• {f.merchant_name}</span>
                <StatusBadge status={f.status} />
              </div>
              <p className="text-sm text-[var(--text-muted)]">{f.summary}</p>
            </div>
            {f.status === 'open' && (
              <button type="button" onClick={() => resolveFlag(f.id)} className="btn btn-primary !py-1.5 !px-3.5 !text-xs shrink-0">
                Resolve Flag
              </button>
            )}
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    apiFetch('/api/admin/audit-logs').then((res) => setLogs(res.logs || [])).catch(() => {});
  }, []);

  return (
    <DashboardLayout mode="admin" title="Immutable Admin Audit Logs" subtitle="Actor identifier is copied into every record so logs survive actor deletion.">
      <div className="card overflow-hidden">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Reason</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="font-mono text-xs font-bold text-[var(--brand)]">{l.action}</td>
                  <td className="font-mono text-xs">{l.actor_identifier}</td>
                  <td className="font-mono text-xs text-[var(--text-muted)]">{l.target}</td>
                  <td className="text-xs text-[var(--text-muted)]">{l.reason}</td>
                  <td className="text-xs text-[var(--text-muted)]">{formatDateTime(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminSystemHealthPage() {
  const { notify } = useApp();
  const [health, setHealth] = useState(null);
  const [arch, setArch] = useState(null);

  async function load() {
    const [h, a] = await Promise.all([apiFetch('/api/admin/health'), apiFetch('/api/admin/architecture')]);
    setHealth(h);
    setArch(a);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function resetDemo() {
    await apiFetch('/api/admin/reset-demo', { method: 'POST' });
    notify('Demo dataset reset cleanly.');
    load();
  }

  return (
    <DashboardLayout
      mode="admin"
      title="System Health & Firestore Map"
      subtitle="Hybrid SQL + Cloud Firestore repository contracts, lease nodes, and migration status."
      actions={
        <button type="button" onClick={resetDemo} className="btn btn-secondary !py-1.5 !px-3 !text-xs">
          <RefreshCw size={13} /> Reset Demo Data
        </button>
      }
    >
      {health && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Persistence Mode" value={health.db_mode.toUpperCase()} hint={`Project: ${health.firebase_project_id}`} icon={Database} />
          <StatCard label="UTR Index Keys" value={health.utr_index_size} hint="Create-only unique lock" icon={ScrollText} />
          <StatCard label="Order Events" value={health.order_events_count} hint="Immutable transitions" icon={CheckCircle2} />
          <StatCard label="Outbox Backlog" value={health.outbox_pending} hint="Retries queued" icon={AlertTriangle} />
        </div>
      )}

      {arch && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h2 className="font-bold text-sm text-[var(--text)]">Cloud Firestore Collection Mapping (PDF Section 5.4)</h2>
            <CopyButton value="node server/scripts/migrateToFirestore.js --dry-run" label="Copy Migration Cmd" />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Firestore Collection / Path</th>
                  <th>Replaces (SQL)</th>
                  <th>Design Notes</th>
                </tr>
              </thead>
              <tbody>
                {arch.firestore_collections.map((row) => (
                  <tr key={row.collection}>
                    <td className="font-mono text-xs font-semibold text-[var(--brand)]">{row.collection}</td>
                    <td className="font-mono text-xs text-[var(--text-muted)]">{row.replaces}</td>
                    <td className="text-xs text-[var(--text-muted)]">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  useEffect(() => {
    apiFetch('/api/admin/messages').then((res) => setMessages(res.messages || [])).catch(() => {});
  }, []);

  return (
    <DashboardLayout mode="admin" title="Grievance & Contact Inbox" subtitle="Incoming merchant inquiries, bank requests, and takedown notices.">
      <div className="space-y-4">
        {messages.map((m) => (
          <div key={m.id} className="card p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--text)]">
                <Mail size={15} className="text-[var(--brand)]" />
                {m.subject}
              </div>
              <span className="text-xs text-[var(--text-muted)]">{formatDateTime(m.created_at)}</span>
            </div>
            <div className="text-xs font-medium text-[var(--text-muted)]">{m.name} • {m.email}</div>
            <p className="text-sm text-[var(--text)] pt-1">{m.message}</p>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function AdminStyleGuidePage() {
  const swatches = [
    { name: 'Brand Emerald', token: '--brand', hex: '#059669' },
    { name: 'Teal Accent', token: '--color-teal-accent', hex: '#0D9488' },
    { name: 'Deep Obsidian', token: '--bg (dark)', hex: '#070D17' },
    { name: 'Warning Amber', token: '--warning', hex: '#D97706' },
    { name: 'Danger Crimson', token: '--danger', hex: '#DC2626' },
    { name: 'Info Sky', token: '--info', hex: '#0284C7' },
  ];

  return (
    <DashboardLayout mode="admin" title="Design System & Style Guide" subtitle="PDF Section 4.3 deliverable: Tailwind v4 tokens, typography, 3D cards & badges.">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {swatches.map((s) => (
          <div key={s.name} className="card-3d p-3 space-y-2">
            <div className="h-16 rounded-xl" style={{ background: s.hex }} />
            <div className="text-xs font-bold text-[var(--text)]">{s.name}</div>
            <div className="font-mono text-[10px] text-[var(--text-muted)]">{s.hex}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-[var(--text)]">
            <Palette size={17} className="text-[var(--brand)]" /> Buttons & Tactile 3D Controls
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary">Primary Action</button>
            <button type="button" className="btn btn-secondary">Secondary</button>
            <button type="button" className="btn btn-danger">Suspend Risk</button>
            <button type="button" className="btn btn-ghost">Ghost Link</button>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <div className="font-bold text-[var(--text)]">Semantic Status Badges</div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="paid" />
            <StatusBadge status="pending" />
            <StatusBadge status="review" />
            <StatusBadge status="approved" />
            <StatusBadge status="suspended" />
            <StatusBadge status="high" />
            <StatusBadge status="sandbox" />
            <StatusBadge status="expired" />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
