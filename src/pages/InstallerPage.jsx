import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Server, ShieldCheck, ArrowRight, Wrench } from 'lucide-react';
import { PublicLayout } from '../components/Layouts.jsx';
import { apiFetch } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';

export function InstallerPage() {
  const { notify } = useApp();
  const [status, setStatus] = useState(null);
  const [dbMode, setDbMode] = useState('hybrid');
  const [projectId, setProjectId] = useState('setupay-prod-demo');
  const [serviceAccountPath, setServiceAccountPath] = useState('/secure/outside-webroot/firebase-service-account.json');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/api/installer/status')
      .then((res) => {
        setStatus(res);
        setDbMode(res.db_mode || 'hybrid');
        setProjectId(res.firebase_project_id || 'setupay-prod-demo');
      })
      .catch(() => {});
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/installer/configure', {
        method: 'POST',
        body: JSON.stringify({ db_mode: dbMode, firebase_project_id: projectId, service_account_path: serviceAccountPath }),
      });
      notify(`Installer saved: mode="${dbMode}", project="${projectId}".`);
      setStatus((s) => ({ ...s, db_mode: dbMode, firebase_project_id: projectId }));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--brand)]">
            <Wrench size={14} /> Section 5.6 • Browser Installer
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">Firebase & Hybrid Setup Wizard</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Fresh installs skip legacy MySQL prompts and configure the persistence mode plus Firebase Admin SDK credentials kept outside the web root.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setDbMode('hybrid')}
            className={`card-3d p-5 text-left space-y-2 ${dbMode === 'hybrid' ? 'ring-2 ring-[var(--brand)]' : ''}`}
          >
            <div className="flex items-center justify-between">
              <Server size={20} className="text-[var(--brand)]" />
              <span className="badge bg-[var(--brand-soft)] text-[var(--brand)]">Recommended</span>
            </div>
            <div className="font-bold text-[var(--text)]">Hybrid (SQL + Firestore)</div>
            <p className="text-xs text-[var(--text-muted)]">
              Orders, ledger, webhook outbox & billing stay in SQL with proven row-locks; Firestore stores profiles, KYC, real-time checkout status & logs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setDbMode('firestore')}
            className={`card-3d p-5 text-left space-y-2 ${dbMode === 'firestore' ? 'ring-2 ring-[var(--brand)]' : ''}`}
          >
            <div className="flex items-center justify-between">
              <Database size={20} className="text-[var(--info)]" />
              <span className="badge bg-[var(--info-soft)] text-[var(--info)]">No SQL</span>
            </div>
            <div className="font-bold text-[var(--text)]">Full Cloud Firestore</div>
            <p className="text-xs text-[var(--text-muted)]">
              All collections in Firestore using optimistic transactions, create-only UTR docs, sharded counters & Redis queues. Best on VPS.
            </p>
          </button>
        </div>

        <form onSubmit={handleSave} className="card p-6 space-y-4">
          <div>
            <label className="label">Firebase Project ID</label>
            <input className="input font-mono" value={projectId} onChange={(e) => setProjectId(e.target.value)} required />
          </div>
          <div>
            <label className="label">Service-Account JSON Path (Outside Web Root)</label>
            <input className="input font-mono" value={serviceAccountPath} onChange={(e) => setServiceAccountPath(e.target.value)} />
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Never commit service-account keys. Encrypted at rest using <code className="font-mono">APP_KEY</code>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-[var(--text)] font-medium">
              <ShieldCheck size={15} className="text-[var(--success)]" />
              firestore.rules: Deny all client access (Admin SDK only)
            </span>
            <span className="font-mono text-[var(--text-muted)]">{status?.node_version || 'Node 24'}</span>
          </div>

          <button type="submit" disabled={saving} className="btn btn-primary w-full">
            <CheckCircle2 size={15} />
            {saving ? 'Saving Configuration…' : 'Save & Lock Installer'}
            <ArrowRight size={14} />
          </button>
        </form>
      </div>
    </PublicLayout>
  );
}
