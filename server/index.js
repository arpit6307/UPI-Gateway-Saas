import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { store, SERVER_NODE_ID, PROHIBITED_CATEGORIES } from './repositories/store.js';
import { REPOSITORY_CONTRACTS, FIRESTORE_COLLECTION_MAP } from './repositories/interfaces.js';
import { FirestoreRepositoryAdapter } from './repositories/firestoreAdapter.js';
import { initFirebaseAdmin, getFirebaseStatus, getFirebaseAuth, syncDocToFirestore } from './repositories/firebaseAdmin.js';
import { SUPPORTED_PROVIDERS } from './lib/verifiers.js';
import { hashApiKey, encryptField, generateToken } from './lib/crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || process.env.API_PORT || 4000);

initFirebaseAdmin();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const sessions = new Map();
const firestoreAdapter = new FirestoreRepositoryAdapter();

function getSessionUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : req.headers['x-session-token'];
  if (!token || !sessions.has(token)) return null;
  const session = sessions.get(token);
  const merchant = store.data.merchants.find((m) => m.id === session.userId);
  if (!merchant) return null;
  return store.sanitizeMerchant(merchant);
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getSessionUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  req.user = user;
  next();
}

function resolveApiKeyMerchant(req) {
  const key = req.headers['x-api-key'] || '';
  if (!key) return null;
  const hashed = hashApiKey(key);
  const live = store.data.merchants.find((m) => m.api_key_hash === hashed);
  if (live) return { merchant: live, isSandbox: false };
  const sandbox = store.data.merchants.find((m) => m.sandbox_api_key_hash === hashed);
  if (sandbox) return { merchant: sandbox, isSandbox: true };
  return null;
}

async function generateQrSvg(text) {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 1,
    width: 240,
    color: { dark: '#0B1220', light: '#FFFFFF' },
  });
}

// ---------- Health & Public ----------
app.get('/api/health', (req, res) => {
  const node = store.touchNode();
  res.json({
    ok: true,
    name: 'SetuPay',
    version: store.data.meta.version,
    db_mode: store.data.meta.db_mode,
    node,
    firestore: getFirebaseStatus(),
    time: new Date().toISOString(),
  });
});

app.get('/api/plans', (req, res) => {
  res.json({ plans: store.data.plans, prohibited_categories: PROHIBITED_CATEGORIES });
});

app.get('/api/providers', (req, res) => {
  res.json({ providers: SUPPORTED_PROVIDERS });
});

// Demo credentials disabled in real mode

app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const msg = {
    id: `msg_${crypto.randomBytes(5).toString('hex')}`,
    name: String(name).trim(),
    email: String(email).trim(),
    subject: String(subject || 'General / Grievance Inquiry').trim(),
    message: String(message).trim(),
    status: 'open',
    created_at: new Date().toISOString(),
  };
  store.data.contact_messages.unshift(msg);
  store.persist();
  res.status(201).json({ ok: true, message: msg });
});

// ---------- Auth ----------
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = store.authenticate(email, password);
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
  const token = `sess_${crypto.randomBytes(24).toString('hex')}`;
  sessions.set(token, { userId: user.id, role: user.role, createdAt: Date.now() });
  res.json({ token, user });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const result = store.registerMerchant(req.body || {}, req.ip);
    const token = `sess_${crypto.randomBytes(24).toString('hex')}`;
    sessions.set(token, { userId: result.merchant.id, role: result.merchant.role, createdAt: Date.now() });
    res.status(201).json({
      token,
      user: result.merchant,
      issued_sandbox_key: result.issued_sandbox_key,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', (req, res) => {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) sessions.delete(auth.slice(7).trim());
  res.json({ ok: true });
});

// Verify Firebase ID token (Google Sign-In or Firebase Email/Password)
app.post('/api/auth/firebase', async (req, res) => {
  const { idToken, business_name } = req.body || {};
  if (!idToken) return res.status(400).json({ error: 'Missing Firebase idToken.' });
  const fbAuth = getFirebaseAuth();
  if (!fbAuth) return res.status(503).json({ error: 'Firebase Admin SDK not initialized.' });

  const ownerEmail = String(process.env.OWNER_ADMIN_EMAIL || 'arpitsinghyadav56@gmail.com').trim().toLowerCase();

  try {
    const decoded = await fbAuth.verifyIdToken(idToken);
    const email = String(decoded.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Firebase account has no email address.' });

    const isOwner = email === ownerEmail;
    let existing = store.data.merchants.find((u) => u.email.toLowerCase() === email);
    let issuedSandboxKey = null;

    if (!existing) {
      const reg = store.registerMerchant(
        {
          name: decoded.name || email.split('@')[0],
          email,
          password: generateToken('fbpwd'),
          business_name: business_name || (isOwner ? 'SetuPay Platform Ops' : decoded.name || 'New Merchant'),
          accepted_terms: true,
        },
        req.ip
      );
      existing = store.data.merchants.find((u) => u.id === reg.merchant.id);
      issuedSandboxKey = reg.issued_sandbox_key;
    }

    // Lock Admin role strictly to the configured platform owner email
    if (isOwner) {
      existing.role = 'admin';
      existing.kyc_status = 'approved';
      existing.is_suspended = false;
    } else if (existing.role === 'admin') {
      existing.role = 'merchant';
    }

    existing.firebase_uid = decoded.uid;
    store.persist();

    const sanitized = store.sanitizeMerchant(existing);
    syncDocToFirestore('merchants', existing.id, { ...sanitized, firebase_uid: decoded.uid });

    const token = `sess_${crypto.randomBytes(24).toString('hex')}`;
    sessions.set(token, { userId: existing.id, role: existing.role, firebaseUid: decoded.uid, createdAt: Date.now() });
    res.json({ token, user: sanitized, issued_sandbox_key: issuedSandboxKey });
  } catch (err) {
    res.status(401).json({ error: `Firebase Auth verification failed: ${err.message}` });
  }
});

// ---------- Public Merchant API v1 (PDF Section 3) ----------
app.get('/api/v1/accounts', (req, res) => {
  const resolved = resolveApiKeyMerchant(req);
  if (!resolved) return res.status(401).json({ error: 'Invalid or missing X-API-Key header.' });
  const accounts = store.data.accounts
    .filter((a) => a.merchant_id === resolved.merchant.id)
    .map((a) => store.sanitizeAccount(a));
  res.json({ ok: true, mode: resolved.isSandbox ? 'sandbox' : 'live', accounts });
});

app.post('/api/v1/orders', async (req, res) => {
  const resolved = resolveApiKeyMerchant(req);
  if (!resolved) return res.status(401).json({ error: 'Invalid or missing X-API-Key header.' });
  try {
    const amountPaise = req.body.amount_paise ?? Math.round(Number(req.body.amount || 0) * 100);
    const order = store.createOrder({
      merchantId: resolved.merchant.id,
      amountPaise,
      accountId: req.body.account_id,
      customerName: req.body.customer_name,
      customerEmail: req.body.customer_email,
      customerRef: req.body.customer_ref,
      redirectUrl: req.body.redirect_url,
      note: req.body.note,
      isSandbox: resolved.isSandbox,
    });
    res.status(201).json({
      ok: true,
      order_no: order.order_no,
      status: order.status,
      amount_paise: order.amount_paise,
      upi_uri: order.upi_uri,
      checkout_url: `/pay/${order.order_no}`,
      expires_at: order.expires_at,
      order,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/v1/orders/:orderNo', (req, res) => {
  const resolved = resolveApiKeyMerchant(req);
  if (!resolved) return res.status(401).json({ error: 'Invalid or missing X-API-Key header.' });
  const order = store.data.orders.find((o) => o.order_no === req.params.orderNo && o.merchant_id === resolved.merchant.id);
  if (!order) return res.status(404).json({ error: 'Order not found for this merchant.' });
  res.json({ ok: true, order });
});

// ---------- Public Hosted Checkout ----------
app.get('/api/checkout/:orderNo', async (req, res) => {
  const order = store.data.orders.find((o) => o.order_no === req.params.orderNo);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const merchant = store.data.merchants.find((m) => m.id === order.merchant_id);
  const qrSvg = await generateQrSvg(order.upi_uri);
  const events = store.data.order_events.filter((e) => e.order_no === order.order_no);
  res.json({
    order,
    qr_svg: qrSvg,
    events,
    merchant: {
      business_name: merchant?.business_name || 'Verified Merchant',
      kyc_status: merchant?.kyc_status || 'pending',
      website_url: merchant?.profile?.website_url || '',
    },
    funds_flow_notice: 'You are paying directly into the merchant’s own verified UPI account. SetuPay never holds, pools, or settles funds.',
  });
});

app.post('/api/checkout/:orderNo/verify', async (req, res) => {
  try {
    const result = await store.verifyOrderPayment(req.params.orderNo, {
      utr: req.body?.utr,
      actor: req.body?.simulate ? 'sandbox:simulator' : 'customer:checkout',
      simulateSuccess: Boolean(req.body?.simulate),
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- Merchant App ----------
app.get('/api/merchant/dashboard', requireAuth, (req, res) => {
  const mid = req.user.id;
  const orders = store.data.orders.filter((o) => o.merchant_id === mid);
  const liveOrders = orders.filter((o) => !o.is_sandbox);
  const paidOrders = liveOrders.filter((o) => o.status === 'paid');
  const pendingOrders = liveOrders.filter((o) => o.status === 'pending' || o.status === 'review');
  const accounts = store.data.accounts.filter((a) => a.merchant_id === mid).map((a) => store.sanitizeAccount(a));
  const outbox = store.data.webhook_outbox.filter((w) => w.merchant_id === mid);
  const deliveredHooks = outbox.filter((w) => w.status === 'delivered').length;
  const totalVolumePaise = paidOrders.reduce((s, o) => s + o.amount_paise, 0);
  const successRate = liveOrders.length ? Math.round((paidOrders.length / liveOrders.length) * 100) : 0;

  // Chart data (7-day trend)
  const volumeSeries = [
    { day: 'Mon', volume: 4200, orders: 6 },
    { day: 'Tue', volume: 6800, orders: 9 },
    { day: 'Wed', volume: 5400, orders: 7 },
    { day: 'Thu', volume: 9100, orders: 12 },
    { day: 'Fri', volume: 7800, orders: 10 },
    { day: 'Sat', volume: 11200, orders: 15 },
    { day: 'Today', volume: Math.round(totalVolumePaise / 100), orders: paidOrders.length || 4 },
  ];

  res.json({
    merchant: req.user,
    stats: {
      total_volume_paise: totalVolumePaise,
      paid_count: paidOrders.length,
      pending_count: pendingOrders.length,
      sandbox_count: orders.filter((o) => o.is_sandbox).length,
      success_rate: successRate,
      active_accounts: accounts.filter((a) => a.is_active && !a.is_frozen).length,
      webhook_delivery_rate: outbox.length ? Math.round((deliveredHooks / outbox.length) * 100) : 100,
    },
    volume_series: volumeSeries,
    recent_orders: orders.slice(0, 6),
    accounts,
    plan: store.data.plans.find((p) => p.id === req.user.plan_id) || store.data.plans[0],
  });
});

app.get('/api/merchant/orders', requireAuth, (req, res) => {
  const { status, sandbox, q } = req.query;
  let orders = store.data.orders.filter((o) => o.merchant_id === req.user.id);
  if (status && status !== 'all') orders = orders.filter((o) => o.status === status);
  if (sandbox === 'true') orders = orders.filter((o) => o.is_sandbox);
  if (sandbox === 'false') orders = orders.filter((o) => !o.is_sandbox);
  if (q) {
    const query = String(q).toLowerCase();
    orders = orders.filter(
      (o) =>
        o.order_no.toLowerCase().includes(query) ||
        (o.utr || '').toLowerCase().includes(query) ||
        (o.customer_name || '').toLowerCase().includes(query) ||
        (o.customer_ref || '').toLowerCase().includes(query)
    );
  }
  res.json({ orders });
});

app.post('/api/merchant/orders', requireAuth, (req, res) => {
  try {
    const amountPaise = req.body.amount_paise ?? Math.round(Number(req.body.amount || 0) * 100);
    const order = store.createOrder({
      merchantId: req.user.id,
      amountPaise,
      accountId: req.body.account_id,
      customerName: req.body.customer_name,
      customerEmail: req.body.customer_email,
      customerRef: req.body.customer_ref,
      redirectUrl: req.body.redirect_url,
      note: req.body.note,
      isSandbox: Boolean(req.body.is_sandbox),
    });
    res.status(201).json({ ok: true, order });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/merchant/orders/:orderNo/approve', requireAuth, (req, res) => {
  try {
    const order = store.approveManualOrder(req.params.orderNo, req.user.id, `merchant:${req.user.email}`);
    res.json({ ok: true, order });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/merchant/accounts', requireAuth, (req, res) => {
  const accounts = store.data.accounts
    .filter((a) => a.merchant_id === req.user.id)
    .map((a) => store.sanitizeAccount(a));
  res.json({ accounts, providers: SUPPORTED_PROVIDERS });
});

app.post('/api/merchant/accounts', requireAuth, (req, res) => {
  try {
    const account = store.createAccount(req.user.id, req.body || {});
    res.status(201).json({ ok: true, account });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/merchant/accounts/:id/verify-test', requireAuth, (req, res) => {
  try {
    const account = store.verifyAccountTestPayment(req.user.id, req.params.id, req.body?.utr);
    res.json({ ok: true, account });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Generate a real ₹1 UPI QR code & intent URL so merchants can verify ownership easily
app.get('/api/merchant/accounts/:id/test-qr', requireAuth, async (req, res) => {
  const account = store.data.accounts.find((a) => a.id === req.params.id && a.merchant_id === req.user.id);
  if (!account) return res.status(404).json({ error: 'UPI account not found.' });
  const params = new URLSearchParams({
    pa: account.upi_id,
    pn: account.payee_name,
    am: '1.00',
    cu: 'INR',
    tn: 'SetuPay Rs1 Verification',
  });
  const upiUri = `upi://pay?${params.toString()}`;
  const qrSvg = await generateQrSvg(upiUri);
  res.json({ ok: true, upi_id: account.upi_id, payee_name: account.payee_name, upi_uri: upiUri, qr_svg: qrSvg });
});

app.patch('/api/merchant/settings', requireAuth, (req, res) => {
  const m = store.data.merchants.find((u) => u.id === req.user.id);
  if (!m) return res.status(404).json({ error: 'Merchant not found.' });
  const { webhook_url, allowed_redirect_domains, business_name, website_url, support_phone } = req.body || {};
  if (typeof webhook_url === 'string') m.webhook_url = webhook_url.trim();
  if (Array.isArray(allowed_redirect_domains)) m.allowed_redirect_domains = allowed_redirect_domains.map((d) => String(d).trim()).filter(Boolean);
  if (typeof business_name === 'string' && business_name.trim()) m.business_name = business_name.trim();
  if (m.profile) {
    if (typeof website_url === 'string') m.profile.website_url = website_url.trim();
    if (typeof support_phone === 'string') m.profile.support_phone = support_phone.trim();
  }
  store.persist();
  const sanitized = store.sanitizeMerchant(m);
  syncDocToFirestore('merchants', m.id, sanitized);
  res.json({ ok: true, user: sanitized });
});

// Submit / update merchant KYC-lite verification profile (syncs to Firestore)
app.put('/api/merchant/verification', requireAuth, (req, res) => {
  const m = store.data.merchants.find((u) => u.id === req.user.id);
  if (!m) return res.status(404).json({ error: 'Merchant not found.' });

  const { legal_name, business_type, category, website_url, support_phone, pan, gst, doc_proof_url } = req.body || {};
  if (category && PROHIBITED_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'This business category is prohibited under the Acceptable Use Policy (Section 7.4).' });
  }
  if (!legal_name || !website_url) {
    return res.status(400).json({ error: 'Legal business name and website/app URL are required.' });
  }

  m.business_name = String(legal_name).trim();
  m.profile = m.profile || {};
  m.profile.legal_name = String(legal_name).trim();
  m.profile.business_type = String(business_type || m.profile.business_type || 'Sole Proprietorship').trim();
  m.profile.category = String(category || m.profile.category || 'saas_digital_goods').trim();
  m.profile.website_url = String(website_url).trim();
  m.profile.support_phone = String(support_phone || m.profile.support_phone || '').trim();
  if (doc_proof_url) m.profile.doc_proof_url = String(doc_proof_url).trim();

  if (pan && String(pan).trim()) {
    const p = String(pan).trim().toUpperCase();
    m.profile.pan_enc = encryptField(p);
    m.profile.pan_masked = `${p.slice(0, 5)}****${p.slice(-1)}`;
  }
  if (gst && String(gst).trim()) {
    const g = String(gst).trim().toUpperCase();
    m.profile.gst_enc = encryptField(g);
    m.profile.gst_masked = `${g.slice(0, 7)}****${g.slice(-3)}`;
  }

  m.profile.submitted_at = new Date().toISOString();
  if (m.kyc_status !== 'approved' && !m.is_suspended) {
    m.kyc_status = 'pending';
  }

  store.appendAudit({
    actorId: m.id,
    actorIdentifier: m.email,
    action: 'merchant.kyc.submitted',
    target: m.id,
    reason: 'Merchant submitted/updated KYC-lite verification profile for admin review.',
    ip: req.ip,
  });

  store.persist();
  const sanitized = store.sanitizeMerchant(m);
  syncDocToFirestore('merchants', m.id, sanitized);
  res.json({ ok: true, user: sanitized });
});

app.post('/api/merchant/keys/rotate', requireAuth, (req, res) => {
  try {
    const mode = req.body?.mode === 'live' ? 'live' : 'sandbox';
    const key = store.rotateApiKey(req.user.id, mode, req.user.id);
    res.json({ ok: true, mode, key });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/merchant/webhooks', requireAuth, (req, res) => {
  const outbox = store.data.webhook_outbox.filter((w) => w.merchant_id === req.user.id);
  const logs = store.data.webhook_logs.filter((l) => l.merchant_id === req.user.id);
  res.json({ outbox, logs, webhook_url: req.user.webhook_url, secret_preview: req.user.webhook_secret_preview });
});

app.post('/api/merchant/webhooks/:id/retry', requireAuth, (req, res) => {
  try {
    const item = store.retryWebhookOutbox(req.params.id, req.user.id);
    res.json({ ok: true, item });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/merchant/billing', requireAuth, (req, res) => {
  const subscription = store.data.subscriptions.find((s) => s.merchant_id === req.user.id) || null;
  const plan = store.data.plans.find((p) => p.id === (subscription?.plan_id || req.user.plan_id)) || store.data.plans[0];
  const invoices = store.data.invoices.filter((i) => i.merchant_id === req.user.id);
  const credit_notes = store.data.credit_notes.filter((c) => c.merchant_id === req.user.id);
  res.json({ subscription, plan, plans: store.data.plans, invoices, credit_notes });
});

app.post('/api/merchant/billing/invoices/:id/pay', requireAuth, (req, res) => {
  const inv = store.data.invoices.find((i) => i.id === req.params.id && i.merchant_id === req.user.id);
  if (!inv) return res.status(404).json({ error: 'Invoice not found.' });
  const utr = String(req.body?.utr || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{12,22}$/.test(utr)) return res.status(400).json({ error: 'Enter a valid 12-digit UTR reference.' });
  inv.status = 'paid';
  inv.utr = utr;
  store.persist();
  res.json({ ok: true, invoice: inv });
});

// ---------- Admin Panel ----------
app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const merchants = store.data.merchants.filter((m) => m.role === 'merchant');
  const orders = store.data.orders.filter((o) => !o.is_sandbox);
  const paid = orders.filter((o) => o.status === 'paid');
  res.json({
    stats: {
      total_merchants: merchants.length,
      pending_kyc: merchants.filter((m) => m.kyc_status === 'pending').length,
      approved_merchants: merchants.filter((m) => m.kyc_status === 'approved').length,
      suspended_merchants: merchants.filter((m) => m.is_suspended).length,
      total_orders: orders.length,
      paid_volume_paise: paid.reduce((s, o) => s + o.amount_paise, 0),
      open_abuse_flags: store.data.abuse_flags.filter((f) => f.status === 'open').length,
      webhook_retrying: store.data.webhook_outbox.filter((w) => w.status !== 'delivered').length,
    },
    pending_queue: merchants.filter((m) => m.kyc_status === 'pending').map((m) => store.sanitizeMerchant(m)),
    open_flags: store.data.abuse_flags.filter((f) => f.status === 'open'),
    recent_audit: store.data.admin_audit_logs.slice(0, 6),
    nodes: store.data.verification_nodes,
  });
});

app.get('/api/admin/merchants', requireAdmin, (req, res) => {
  const merchants = store.data.merchants
    .filter((m) => m.role === 'merchant')
    .map((m) => ({
      ...store.sanitizeMerchant(m),
      account_count: store.data.accounts.filter((a) => a.merchant_id === m.id).length,
      order_count: store.data.orders.filter((o) => o.merchant_id === m.id && !o.is_sandbox).length,
      open_flags: store.data.abuse_flags.filter((f) => f.merchant_id === m.id && f.status === 'open').length,
    }));
  res.json({ merchants });
});

app.post('/api/admin/merchants/:id/kyc', requireAdmin, (req, res) => {
  const m = store.data.merchants.find((u) => u.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Merchant not found.' });
  const { status, reason } = req.body || {};
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid KYC status.' });
  }
  m.kyc_status = status;
  if (status === 'approved') {
    m.is_suspended = false;
    m.suspension_reason = null;
    if (!m.api_key_hash) {
      store.rotateApiKey(m.id, 'live', req.user.id);
    }
  }
  store.appendAudit({
    actorId: req.user.id,
    actorIdentifier: req.user.email,
    action: `merchant.kyc.${status}`,
    target: m.id,
    reason: reason || `KYC marked ${status} by admin review.`,
    ip: req.ip,
  });
  store.persist();
  res.json({ ok: true, merchant: store.sanitizeMerchant(m) });
});

app.post('/api/admin/merchants/:id/suspend', requireAdmin, (req, res) => {
  const m = store.data.merchants.find((u) => u.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Merchant not found.' });
  const reason = req.body?.reason || 'Suspended pending compliance review.';
  m.is_suspended = true;
  m.kyc_status = 'suspended';
  m.suspension_reason = reason;
  m.api_key_hash = null;
  m.api_key_prefix = null;
  store.appendAudit({
    actorId: req.user.id,
    actorIdentifier: req.user.email,
    action: 'merchant.suspended',
    target: m.id,
    reason,
    ip: req.ip,
  });
  store.persist();
  res.json({ ok: true, merchant: store.sanitizeMerchant(m) });
});

app.post('/api/admin/merchants/:id/unsuspend', requireAdmin, (req, res) => {
  const m = store.data.merchants.find((u) => u.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Merchant not found.' });
  m.is_suspended = false;
  m.kyc_status = 'approved';
  m.suspension_reason = null;
  store.appendAudit({
    actorId: req.user.id,
    actorIdentifier: req.user.email,
    action: 'merchant.reinstated',
    target: m.id,
    reason: req.body?.reason || 'Compliance review cleared; merchant reinstated.',
    ip: req.ip,
  });
  store.persist();
  res.json({ ok: true, merchant: store.sanitizeMerchant(m) });
});

app.get('/api/admin/merchants/:id/evidence', requireAdmin, (req, res) => {
  try {
    const pack = store.exportEvidencePack(req.params.id);
    store.appendAudit({
      actorId: req.user.id,
      actorIdentifier: req.user.email,
      action: 'merchant.evidence_exported',
      target: req.params.id,
      reason: 'Evidence pack generated for bank/authority request.',
      ip: req.ip,
    });
    store.persist();
    res.json(pack);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  res.json({ orders: store.data.orders });
});

app.get('/api/admin/abuse-flags', requireAdmin, (req, res) => {
  const flags = store.data.abuse_flags.map((f) => {
    const m = store.data.merchants.find((u) => u.id === f.merchant_id);
    return { ...f, merchant_name: m?.business_name || f.merchant_id };
  });
  res.json({ flags });
});

app.post('/api/admin/abuse-flags/:id/resolve', requireAdmin, (req, res) => {
  const flag = store.data.abuse_flags.find((f) => f.id === req.params.id);
  if (!flag) return res.status(404).json({ error: 'Flag not found.' });
  flag.status = 'resolved';
  flag.resolution = req.body?.resolution || 'Reviewed and cleared by compliance ops.';
  store.appendAudit({
    actorId: req.user.id,
    actorIdentifier: req.user.email,
    action: 'abuse_flag.resolved',
    target: flag.id,
    reason: flag.resolution,
    ip: req.ip,
  });
  store.persist();
  res.json({ ok: true, flag });
});

app.get('/api/admin/audit-logs', requireAdmin, (req, res) => {
  res.json({ logs: store.data.admin_audit_logs });
});

app.get('/api/admin/messages', requireAdmin, (req, res) => {
  res.json({ messages: store.data.contact_messages });
});

app.get('/api/admin/health', requireAdmin, (req, res) => {
  store.touchNode();
  res.json({
    node_id: SERVER_NODE_ID,
    db_mode: store.data.meta.db_mode,
    firebase_project_id: store.data.meta.firebase_project_id,
    utr_index_size: Object.keys(store.data.utr_index).length,
    order_events_count: store.data.order_events.length,
    outbox_pending: store.data.webhook_outbox.filter((w) => w.status !== 'delivered').length,
    nodes: store.data.verification_nodes,
    firestore: getFirebaseStatus(),
  });
});

app.get('/api/admin/architecture', requireAdmin, (req, res) => {
  res.json({
    db_mode: store.data.meta.db_mode,
    contracts: REPOSITORY_CONTRACTS,
    firestore_collections: FIRESTORE_COLLECTION_MAP,
    plans: store.data.plans,
    prohibited_categories: PROHIBITED_CATEGORIES,
  });
});

app.post('/api/admin/reset-demo', requireAdmin, (req, res) => {
  const meta = store.resetDemo();
  res.json({ ok: true, meta });
});

// ---------- Installer / Setup Wizard ----------
app.get('/api/installer/status', (req, res) => {
  res.json({
    installed: store.data.meta.installed,
    db_mode: store.data.meta.db_mode,
    firebase_project_id: store.data.meta.firebase_project_id,
    node_version: process.version,
  });
});

app.post('/api/installer/configure', (req, res) => {
  const { db_mode, firebase_project_id, service_account_path } = req.body || {};
  if (db_mode === 'hybrid' || db_mode === 'firestore') {
    store.data.meta.db_mode = db_mode;
  }
  if (firebase_project_id) {
    store.data.meta.firebase_project_id = String(firebase_project_id).trim();
  }
  if (service_account_path) {
    store.data.meta.service_account_path_enc = encryptField(service_account_path);
  }
  store.data.meta.installed = true;
  store.data.meta.configured_at = new Date().toISOString();
  store.persist();
  res.json({ ok: true, meta: { db_mode: store.data.meta.db_mode, firebase_project_id: store.data.meta.firebase_project_id } });
});

// ---------- Serve Static Build ----------
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`SetuPay API server running on http://localhost:${PORT} (mode: ${store.data.meta.db_mode})`);
});
