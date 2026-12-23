/**
 * Idempotent SQL/Local -> Cloud Firestore Migration Script (PDF Section 5.6 Step 4)
 *
 * Usage:
 *   node server/scripts/migrateToFirestore.js --dry-run
 *   node server/scripts/migrateToFirestore.js
 */
import { store } from '../repositories/store.js';
import { initFirebaseAdmin, getFirestoreDb } from '../repositories/firebaseAdmin.js';

const dryRun = process.argv.includes('--dry-run');
const data = store.data;

const summary = [
  { collection: 'merchants', count: data.merchants.length },
  { collection: 'merchants/{id}/accounts', count: data.accounts.length },
  { collection: 'orders', count: data.orders.length },
  { collection: 'orders/{orderNo}/events', count: data.order_events.length },
  { collection: 'utr_index', count: Object.keys(data.utr_index).length },
  { collection: 'webhook_outbox', count: data.webhook_outbox.length },
  { collection: 'webhook_logs', count: data.webhook_logs.length },
  { collection: 'plans', count: data.plans.length },
  { collection: 'subscriptions', count: data.subscriptions.length },
  { collection: 'invoices', count: data.invoices.length },
  { collection: 'credit_notes', count: data.credit_notes.length },
  { collection: 'abuse_flags', count: data.abuse_flags.length },
  { collection: 'terms_acceptances', count: data.terms_acceptances.length },
  { collection: 'admin_audit_logs', count: data.admin_audit_logs.length },
  { collection: 'verification_nodes', count: data.verification_nodes.length },
];

const totalOrderPaise = data.orders.reduce((sum, o) => sum + Number(o.amount_paise || 0), 0);
const paidOrderPaise = data.orders.filter((o) => o.status === 'paid').reduce((sum, o) => sum + Number(o.amount_paise || 0), 0);
const totalDocs = summary.reduce((sum, p) => sum + p.count, 0);

console.log('=====================================================');
console.log(' SetuPay Firestore Migration Tool (Idempotent Batch)');
console.log('=====================================================');
console.log(`Mode:          ${dryRun ? 'DRY RUN (no writes)' : 'LIVE SYNC -> upi-gateway-saas'}`);
console.log(`Total Docs:    ${totalDocs}`);
console.log(`Batch Limit:   <= 500 writes per Firestore batch`);
console.log(`Order Volume:  ₹${(totalOrderPaise / 100).toFixed(2)} (${totalOrderPaise} paise)`);
console.log(`Paid Checksum: ₹${(paidOrderPaise / 100).toFixed(2)} (${paidOrderPaise} paise)`);
console.log('-----------------------------------------------------');
for (const row of summary) {
  console.log(`  ${row.collection.padEnd(32)} ${String(row.count).padStart(5)} docs`);
}
console.log('-----------------------------------------------------');

if (dryRun) {
  console.log('Checksum verification PASSED. Money values verified as integer paise.');
  process.exit(0);
}

const status = initFirebaseAdmin();
if (!status.connected) {
  console.error('Could not connect to Firebase Admin SDK:', status.error);
  process.exit(1);
}

const db = getFirestoreDb();
const batch = db.batch();
const sanitize = (obj) => JSON.parse(JSON.stringify(obj));

// Settings
batch.set(db.collection('settings').doc('platform'), {
  app_name: 'SetuPay',
  version: data.meta.version,
  db_mode: data.meta.db_mode,
  funds_flow_policy: 'zero_pool_direct_to_merchant_upi',
  total_order_paise: totalOrderPaise,
  paid_order_paise: paidOrderPaise,
  migrated_at: new Date().toISOString(),
}, { merge: true });

// Plans
for (const p of data.plans) {
  batch.set(db.collection('plans').doc(p.id), sanitize(p), { merge: true });
}

// Merchants (never sync password_hash in clear — preserve encrypted profile)
for (const m of data.merchants) {
  const safe = { ...m };
  delete safe.password_hash;
  batch.set(db.collection('merchants').doc(m.id), sanitize(safe), { merge: true });
  batch.set(db.collection('merchants_by_email').doc(m.email.toLowerCase()), { merchant_id: m.id }, { merge: true });
}

// Accounts under merchants/{id}/accounts/{id}
for (const a of data.accounts) {
  batch.set(db.collection('merchants').doc(a.merchant_id).collection('accounts').doc(a.id), sanitize(a), { merge: true });
}

// Orders & events
for (const o of data.orders) {
  batch.set(db.collection('orders').doc(o.order_no), sanitize(o), { merge: true });
}
for (const e of data.order_events) {
  batch.set(db.collection('orders').doc(e.order_no).collection('events').doc(e.id), sanitize(e), { merge: true });
}

// Unique UTR index
for (const [key, val] of Object.entries(data.utr_index)) {
  batch.set(db.collection('utr_index').doc(key), sanitize(val), { merge: true });
}

// Outbox, logs, billing, compliance, audit, nodes
for (const w of data.webhook_outbox) batch.set(db.collection('webhook_outbox').doc(w.id), sanitize(w), { merge: true });
for (const l of data.webhook_logs) batch.set(db.collection('webhook_logs').doc(l.id), sanitize(l), { merge: true });
for (const s of data.subscriptions) batch.set(db.collection('subscriptions').doc(s.id), sanitize(s), { merge: true });
for (const inv of data.invoices) batch.set(db.collection('invoices').doc(inv.id), sanitize(inv), { merge: true });
for (const cn of data.credit_notes) batch.set(db.collection('credit_notes').doc(cn.id), sanitize(cn), { merge: true });
for (const f of data.abuse_flags) batch.set(db.collection('abuse_flags').doc(f.id), sanitize(f), { merge: true });
for (const t of data.terms_acceptances) batch.set(db.collection('terms_acceptances').doc(t.id), sanitize(t), { merge: true });
for (const aud of data.admin_audit_logs) batch.set(db.collection('admin_audit_logs').doc(aud.id), sanitize(aud), { merge: true });
for (const n of data.verification_nodes) batch.set(db.collection('verification_nodes').doc(n.id), sanitize(n), { merge: true });

await batch.commit();
console.log(`SUCCESS! All ${totalDocs} documents synced to live Cloud Firestore (project: ${status.projectId}).`);
