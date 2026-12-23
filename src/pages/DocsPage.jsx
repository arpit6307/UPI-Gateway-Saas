import React, { useState } from 'react';
import { BookOpen, Terminal, Shield, Webhook, KeyRound } from 'lucide-react';
import { PublicLayout } from '../components/Layouts.jsx';
import { CopyButton } from '../components/UI.jsx';

const SNIPPETS = {
  curl: `curl -X POST http://localhost:4000/api/v1/orders \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: sp_test_demo_kaveri_1a2b3c4d5e6f7a8b9c0d" \\
  -d '{
    "amount_paise": 49900,
    "customer_name": "Priya Deshmukh",
    "customer_ref": "INV-9001",
    "note": "Annual Pro License"
  }'`,
  node: `const res = await fetch("http://localhost:4000/api/v1/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": process.env.SETUPAY_API_KEY,
  },
  body: JSON.stringify({
    amount_paise: 49900,
    customer_name: "Priya Deshmukh",
    customer_ref: "INV-9001",
    note: "Annual Pro License",
  }),
});
const order = await res.json();
// Redirect buyer to order.checkout_url`,
  php: `$ch = curl_init("http://localhost:4000/api/v1/orders");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    "Content-Type: application/json",
    "X-API-Key: " . getenv("SETUPAY_API_KEY"),
  ],
  CURLOPT_POSTFIELDS => json_encode([
    "amount_paise" => 49900,
    "customer_name" => "Priya Deshmukh",
    "customer_ref" => "INV-9001",
  ]),
]);
$order = json_decode(curl_exec($ch), true);`,
};

export function DocsPage() {
  const [lang, setLang] = useState('curl');

  const endpoints = [
    { method: 'GET', path: '/api/v1/accounts', desc: 'List active merchant-owned UPI accounts scoped strictly to the API key owner.' },
    { method: 'POST', path: '/api/v1/orders', desc: 'Create a dynamic UPI QR & hosted checkout order. Money is stored as integer paise.' },
    { method: 'GET', path: '/api/v1/orders/:orderNo', desc: 'Fetch real-time order status, UTR lock state, and payment timestamps.' },
  ];

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--brand)]">
            <BookOpen size={14} /> Developer Documentation
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">SetuPay REST API v1</h1>
          <p className="text-[var(--text-muted)] max-w-2xl">
            Authenticate with your hashed <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-2)]">X-API-Key</code> header. Use sandbox keys (<code className="font-mono text-xs">sp_test_*</code>) while awaiting KYC approval.
          </p>
        </div>

        {/* Endpoints */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {endpoints.map((ep) => (
            <div key={ep.path} className="card-3d p-5 space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className="badge font-mono"
                  style={{
                    background: ep.method === 'POST' ? 'var(--brand-soft)' : 'var(--info-soft)',
                    color: ep.method === 'POST' ? 'var(--brand)' : 'var(--info)',
                  }}
                >
                  {ep.method}
                </span>
                <span className="font-mono text-xs font-semibold text-[var(--text)] truncate">{ep.path}</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">{ep.desc}</p>
            </div>
          ))}
        </div>

        {/* Code Tabs */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-2)] flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <Terminal size={15} className="text-[var(--brand)] mr-1" />
              {Object.keys(SNIPPETS).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLang(k)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase transition ${
                    lang === k ? 'bg-[var(--brand)] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <CopyButton value={SNIPPETS[lang]} label="Copy Snippet" />
          </div>
          <pre className="p-5 bg-[#081220] text-emerald-200 font-mono text-xs sm:text-[13px] overflow-x-auto leading-relaxed">
            <code>{SNIPPETS[lang]}</code>
          </pre>
        </div>

        {/* Webhook Security */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-[var(--text)]">
              <Webhook size={18} className="text-[var(--brand)]" />
              HMAC-SHA256 Webhook Verification
            </div>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Every outbox delivery includes a timestamped signature header to prevent replay attacks:
            </p>
            <code className="block p-3 rounded-xl bg-[#081220] text-cyan-300 font-mono text-xs">
              X-SetuPay-Signature: t=1734770000,v1=9f8a7c...
            </code>
            <p className="text-xs text-[var(--text-muted)]">
              Compute <code className="font-mono">HMAC_SHA256(secret, `${'{timestamp}'}.${'{rawBody}'}`)</code> and reject payloads older than 5 minutes.
            </p>
          </div>

          <div className="card p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-[var(--text)]">
              <Shield size={18} className="text-[var(--brand)]" />
              Concurrency & Idempotency
            </div>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li className="flex items-start gap-2">
                <KeyRound size={15} className="text-[var(--brand)] shrink-0 mt-0.5" />
                <span>Duplicate UTR submissions across orders are blocked via create-only <code className="font-mono text-xs">utr_index</code> keys.</span>
              </li>
              <li className="flex items-start gap-2">
                <KeyRound size={15} className="text-[var(--brand)] shrink-0 mt-0.5" />
                <span>Amounts are strictly integer <strong>paise</strong> (₹499.00 = <code className="font-mono text-xs">49900</code>) to avoid floating-point errors.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
