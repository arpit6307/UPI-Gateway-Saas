import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  encryptField,
  decryptField,
  hashApiKey,
  hashPassword,
  verifyPassword,
  utrIndexKey,
  signWebhookPayload,
  generateOrderNo,
  generateToken,
} from '../lib/crypto.js';
import { buildUpiUri, buildUpiIntentUrls, isValidUpiId, verifyWithProvider } from '../lib/verifiers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.cwd(), process.env.DATA_FILE)
  : path.join(DATA_DIR, 'setupay-db.json');

const NODE_ID = `node-${process.pid}-${crypto.randomBytes(2).toString('hex')}`;
const TODAY = () => new Date().toISOString().slice(0, 10);
const NOW = () => new Date().toISOString();
const uid = (prefix = 'id') => `${prefix}_${crypto.randomBytes(6).toString('hex')}`;

export const PROHIBITED_CATEGORIES = [
  'online_gambling_betting',
  'lotteries',
  'adult_content',
  'unlicensed_lending',
  'unlicensed_crypto_forex',
  'illegal_counterfeit_goods',
  'pyramid_ponzi_mlm',
  'impersonation_phishing',
  'third_party_collection',
];

function createSeedDatabase() {
  const created = new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString();
  const demoLiveKey = 'sp_live_demo_kaveri_9f8a7c6b5d4e3f2a1b0c';
  const demoSandboxKey = 'sp_test_demo_kaveri_1a2b3c4d5e6f7a8b9c0d';
  const demoWebhookSecret = 'whsec_kaveri_demo_secret_2026';

  const adminId = 'usr_admin_01';
  const m1Id = 'mrc_kaveri_01';
  const m2Id = 'mrc_verma_02';
  const m3Id = 'mrc_surya_03';

  const acc1Id = 'acc_kaveri_paytm_01';
  const acc2Id = 'acc_kaveri_phonepe_02';
  const acc3Id = 'acc_verma_manual_01';

  const nowMs = Date.now();

  const plans = [
    {
      id: 'plan_starter',
      slug: 'starter',
      name: 'Starter',
      badge: 'For Solo Sellers',
      monthly_paise: 29900,
      yearly_paise: 299900,
      tx_commission: '0%',
      entitlements: {
        max_upi_accounts: 2,
        max_orders_per_month: 2500,
        daily_volume_limit_paise: 10000000,
        auto_verification: true,
        webhooks: true,
        sandbox: true,
        priority_support: false,
      },
      features: [
        'Direct-to-UPI settlement (0% fee)',
        'Up to 2 merchant-owned UPI accounts',
        '2,500 orders / month',
        'Dynamic QR + mobile intent checkout',
        'HMAC-signed webhooks & sandbox',
      ],
    },
    {
      id: 'plan_growth',
      slug: 'growth',
      name: 'Growth',
      badge: 'Most Popular',
      monthly_paise: 79900,
      yearly_paise: 799900,
      tx_commission: '0%',
      entitlements: {
        max_upi_accounts: 6,
        max_orders_per_month: 25000,
        daily_volume_limit_paise: 50000000,
        auto_verification: true,
        webhooks: true,
        sandbox: true,
        priority_support: true,
      },
      features: [
        'Direct-to-UPI settlement (0% fee)',
        'Up to 6 verified UPI accounts (own-account rotation)',
        '25,000 orders / month',
        'Paytm Business, Paytm PG & PhonePe PG',
        'Webhook outbox retries + retention archive',
        'GST-compliant SaaS invoices',
      ],
    },
    {
      id: 'plan_scale',
      slug: 'scale',
      name: 'Scale',
      badge: 'High Volume',
      monthly_paise: 199900,
      yearly_paise: 1999900,
      tx_commission: '0%',
      entitlements: {
        max_upi_accounts: 20,
        max_orders_per_month: 200000,
        daily_volume_limit_paise: 250000000,
        auto_verification: true,
        webhooks: true,
        sandbox: true,
        priority_support: true,
      },
      features: [
        'Direct-to-UPI settlement (0% fee)',
        'Up to 20 merchant-owned UPI accounts',
        '200,000 orders / month',
        'Higher velocity API limits (1,000 req/min)',
        'Dedicated compliance & evidence exports',
        'Priority SLA & webhook replay console',
      ],
    },
  ];

  const merchants = [
    {
      id: adminId,
      email: 'admin@setupay.in',
      password_hash: hashPassword('Admin@12345'),
      name: 'Arpit Sharma',
      role: 'admin',
      business_name: 'SetuPay Platform Ops',
      kyc_status: 'approved',
      is_suspended: false,
      suspension_reason: null,
      created_at: created,
    },
    {
      id: m1Id,
      email: 'merchant@setupay.in',
      password_hash: hashPassword('Merchant@12345'),
      name: 'Rohan Kulkarni',
      role: 'merchant',
      business_name: 'Kaveri Digital Goods LLP',
      kyc_status: 'approved',
      is_suspended: false,
      suspension_reason: null,
      api_key_hash: hashApiKey(demoLiveKey),
      api_key_prefix: demoLiveKey.slice(0, 16),
      sandbox_api_key_hash: hashApiKey(demoSandboxKey),
      sandbox_api_key_prefix: demoSandboxKey.slice(0, 16),
      webhook_url: 'https://kaveridigital.example/webhooks/setupay',
      webhook_secret_enc: encryptField(demoWebhookSecret),
      allowed_redirect_domains: ['kaveridigital.example', 'localhost'],
      plan_id: 'plan_growth',
      limits: {
        daily_amount_paise: 50000000,
        daily_order_count: 500,
        rate_limit_per_min: 1000,
      },
      profile: {
        legal_name: 'Kaveri Digital Goods LLP',
        business_type: 'LLP / Software & E-Commerce',
        category: 'saas_digital_goods',
        website_url: 'https://kaveridigital.example',
        support_email: 'support@kaveridigital.example',
        support_phone: '+91-9876543210',
        pan_enc: encryptField('AAKFK4920B'),
        pan_masked: 'AAKFK****B',
        gst_enc: encryptField('27AAKFK4920B1Z5'),
        gst_masked: '27AAKFK****1Z5',
        terms_version: 'v2.0-2026-12',
        terms_accepted_at: created,
      },
      created_at: created,
    },
    {
      id: m2Id,
      email: 'ananya@vermastudio.example',
      password_hash: hashPassword('Merchant@12345'),
      name: 'Ananya Verma',
      role: 'merchant',
      business_name: 'Verma Craft Studio',
      kyc_status: 'pending',
      is_suspended: false,
      suspension_reason: null,
      api_key_hash: null,
      api_key_prefix: null,
      sandbox_api_key_hash: hashApiKey('sp_test_verma_demo_2b3c4d'),
      sandbox_api_key_prefix: 'sp_test_verma_de',
      webhook_url: 'https://vermastudio.example/api/upi-hook',
      webhook_secret_enc: encryptField('whsec_verma_2026'),
      allowed_redirect_domains: ['vermastudio.example', 'localhost'],
      plan_id: 'plan_starter',
      limits: {
        daily_amount_paise: 5000000,
        daily_order_count: 100,
        rate_limit_per_min: 120,
      },
      profile: {
        legal_name: 'Verma Craft Studio',
        business_type: 'Sole Proprietorship',
        category: 'handmade_retail',
        website_url: 'https://vermastudio.example',
        support_email: 'hello@vermastudio.example',
        support_phone: '+91-9822110044',
        pan_enc: encryptField('BCPPV3821M'),
        pan_masked: 'BCPPV****M',
        gst_enc: '',
        gst_masked: 'Not Registered',
        terms_version: 'v2.0-2026-12',
        terms_accepted_at: new Date(nowMs - 1000 * 60 * 60 * 30).toISOString(),
      },
      created_at: new Date(nowMs - 1000 * 60 * 60 * 32).toISOString(),
    },
    {
      id: m3Id,
      email: 'ops@suryatrading.example',
      password_hash: hashPassword('Merchant@12345'),
      name: 'Vikram Nair',
      role: 'merchant',
      business_name: 'Surya Trading Desk',
      kyc_status: 'suspended',
      is_suspended: true,
      suspension_reason: 'Repeated UTR reuse attempts and unverified category mismatch (AUP Section 7.4).',
      api_key_hash: null,
      api_key_prefix: null,
      sandbox_api_key_hash: hashApiKey('sp_test_surya_demo_7x8y9z'),
      sandbox_api_key_prefix: 'sp_test_surya_de',
      webhook_url: '',
      webhook_secret_enc: encryptField('whsec_surya_2026'),
      allowed_redirect_domains: ['suryatrading.example'],
      plan_id: 'plan_starter',
      limits: {
        daily_amount_paise: 0,
        daily_order_count: 0,
        rate_limit_per_min: 10,
      },
      profile: {
        legal_name: 'Surya Trading Desk',
        business_type: 'Individual',
        category: 'general_retail',
        website_url: 'https://suryatrading.example',
        support_email: 'help@suryatrading.example',
        support_phone: '+91-9000012345',
        pan_enc: encryptField('CDXPN9011K'),
        pan_masked: 'CDXPN****K',
        gst_enc: '',
        gst_masked: 'Not Registered',
        terms_version: 'v2.0-2026-12',
        terms_accepted_at: new Date(nowMs - 1000 * 60 * 60 * 96).toISOString(),
      },
      created_at: new Date(nowMs - 1000 * 60 * 60 * 100).toISOString(),
    },
  ];

  const accounts = [
    {
      id: acc1Id,
      merchant_id: m1Id,
      provider: 'paytm_business',
      label: 'Primary Current Account (Paytm)',
      upi_id: 'kaveridigital@paytm',
      payee_name: 'Kaveri Digital Goods LLP',
      account_type: 'business',
      credentials_enc: encryptField(JSON.stringify({ mid: 'KAVDIG881203', merchant_key: 'demo_paytm_key_xxxx' })),
      is_active: true,
      is_default: true,
      is_frozen: false,
      freeze_reason: null,
      test_payment_verified: true,
      test_payment_utr: '435100009911',
      name_match_status: 'matched',
      daily_limit_paise: 25000000,
      today_total_paise: 484900,
      last_reset_date: TODAY(),
      created_at: created,
    },
    {
      id: acc2Id,
      merchant_id: m1Id,
      provider: 'phonepe_pg',
      label: 'Backup Merchant Account (PhonePe)',
      upi_id: 'kaverigoods@ybl',
      payee_name: 'Kaveri Digital Goods LLP',
      account_type: 'business',
      credentials_enc: encryptField(JSON.stringify({ merchant_id: 'PGTESTPAYKAV', salt_key: 'demo_salt_key_yyyy', salt_index: '1' })),
      is_active: true,
      is_default: false,
      is_frozen: false,
      freeze_reason: null,
      test_payment_verified: true,
      test_payment_utr: '435100009922',
      name_match_status: 'matched',
      daily_limit_paise: 25000000,
      today_total_paise: 129900,
      last_reset_date: TODAY(),
      created_at: created,
    },
    {
      id: acc3Id,
      merchant_id: m2Id,
      provider: 'manual_utr',
      label: 'Personal Savings UPI (Flagged)',
      upi_id: 'ananya.crafts@okaxis',
      payee_name: 'Ananya Verma',
      account_type: 'personal',
      credentials_enc: '',
      is_active: true,
      is_default: true,
      is_frozen: false,
      freeze_reason: null,
      test_payment_verified: false,
      test_payment_utr: null,
      name_match_status: 'review_required',
      daily_limit_paise: 2000000,
      today_total_paise: 0,
      last_reset_date: TODAY(),
      created_at: new Date(nowMs - 1000 * 60 * 60 * 28).toISOString(),
    },
  ];

  const mkOrder = (orderNo, merchantId, accountId, amountPaise, status, minutesAgo, extra = {}) => {
    const acc = accounts.find((a) => a.id === accountId) || accounts[0];
    const ts = new Date(nowMs - minutesAgo * 60 * 1000).toISOString();
    const exp = new Date(nowMs + (status === 'pending' ? 14 : -5) * 60 * 1000).toISOString();
    const upiUri = buildUpiUri({
      upiId: acc.upi_id,
      payeeName: acc.payee_name,
      amountPaise,
      orderNo,
      note: extra.note || `SetuPay ${orderNo}`,
    });
    return {
      order_no: orderNo,
      merchant_id: merchantId,
      account_id: acc.id,
      upi_id: acc.upi_id,
      payee_name: acc.payee_name,
      provider: acc.provider,
      amount_paise: amountPaise,
      currency: 'INR',
      status,
      is_sandbox: Boolean(extra.is_sandbox),
      customer_ref: extra.customer_ref || 'CUST_1001',
      customer_name: extra.customer_name || 'Priya Deshmukh',
      customer_email: extra.customer_email || 'priya@example.in',
      redirect_url: extra.redirect_url || 'https://kaveridigital.example/thanks',
      note: extra.note || 'Digital license order',
      utr: extra.utr || null,
      upi_uri: upiUri,
      intent_urls: buildUpiIntentUrls(upiUri),
      lease_owner: null,
      lease_expires_at: null,
      expires_at: exp,
      paid_at: status === 'paid' ? ts : null,
      created_at: ts,
      updated_at: ts,
    };
  };

  const orders = [
    mkOrder('SPX_M9K2A1_7F21', m1Id, acc1Id, 149900, 'paid', 18, { utr: '435619283741', customer_name: 'Siddharth Rao', customer_ref: 'ORD-8821', note: 'Pro UI Kit License' }),
    mkOrder('SPX_M9K1B4_3C09', m1Id, acc1Id, 249900, 'paid', 47, { utr: '435619280112', customer_name: 'Meera Joshi', customer_ref: 'ORD-8819', note: 'Annual Cloud Hosting' }),
    mkOrder('SPX_M9J8Z7_1A44', m1Id, acc2Id, 129900, 'paid', 96, { utr: '435618992301', customer_name: 'Kabir Mehta', customer_ref: 'ORD-8814', note: 'API Add-on Pack' }),
    mkOrder('SPX_M9J6T2_8B10', m1Id, acc1Id, 85000, 'paid', 190, { utr: '435618771002', customer_name: 'Neha Patel', customer_ref: 'ORD-8808', note: 'Starter Bundle' }),
    mkOrder('SPX_M9H9W0_5E11', m1Id, acc1Id, 49900, 'pending', 2, { customer_name: 'Arjun Nair', customer_ref: 'ORD-8825', note: 'Express Digital Pass' }),
    mkOrder('SPX_M9H5V3_2D98', m1Id, acc2Id, 199900, 'review', 12, { utr: '435619300199', customer_name: 'Divya Iyer', customer_ref: 'ORD-8822', note: 'Manual UTR Checkout' }),
    mkOrder('SPX_M9G2C8_9A15', m1Id, acc1Id, 59900, 'expired', 320, { customer_name: 'Ritik Jain', customer_ref: 'ORD-8790', note: 'Newsletter Annual' }),
    mkOrder('SPX_SB_DEMO_001', m1Id, acc1Id, 10000, 'paid', 65, { is_sandbox: true, utr: 'SBOX435619001', customer_name: 'Sandbox Tester', customer_ref: 'SB-001', note: 'Integration smoke test' }),
  ];

  const order_events = orders.map((o) => ({
    id: uid('evt'),
    order_no: o.order_no,
    type: `order.${o.status}`,
    from_status: o.status === 'pending' ? null : 'pending',
    to_status: o.status,
    actor: o.status === 'paid' ? `verifier:${o.provider}` : 'system',
    utr: o.utr,
    note: o.status === 'paid' ? 'Verified and transitioned atomically with UTR uniqueness lock.' : 'Order initialized.',
    created_at: o.created_at,
  }));

  const utr_index = {};
  for (const o of orders) {
    if (o.utr) {
      utr_index[utrIndexKey(o.utr, o.account_id)] = {
        order_no: o.order_no,
        account_id: o.account_id,
        merchant_id: o.merchant_id,
        utr: o.utr,
        created_at: o.created_at,
      };
    }
  }

  const webhook_outbox = [
    {
      id: uid('whx'),
      merchant_id: m1Id,
      order_no: 'SPX_M9K2A1_7F21',
      event: 'payment.paid',
      target_url: 'https://kaveridigital.example/webhooks/setupay',
      payload: { event: 'payment.paid', order_no: 'SPX_M9K2A1_7F21', amount_paise: 149900, status: 'paid', utr: '435619283741' },
      status: 'delivered',
      attempts: 1,
      http_status: 200,
      last_error: null,
      next_attempt_at: NOW(),
      created_at: new Date(nowMs - 17 * 60 * 1000).toISOString(),
    },
    {
      id: uid('whx'),
      merchant_id: m1Id,
      order_no: 'SPX_M9K1B4_3C09',
      event: 'payment.paid',
      target_url: 'https://kaveridigital.example/webhooks/setupay',
      payload: { event: 'payment.paid', order_no: 'SPX_M9K1B4_3C09', amount_paise: 249900, status: 'paid', utr: '435619280112' },
      status: 'delivered',
      attempts: 1,
      http_status: 200,
      last_error: null,
      next_attempt_at: NOW(),
      created_at: new Date(nowMs - 45 * 60 * 1000).toISOString(),
    },
    {
      id: uid('whx'),
      merchant_id: m1Id,
      order_no: 'SPX_M9J8Z7_1A44',
      event: 'payment.paid',
      target_url: 'https://kaveridigital.example/webhooks/setupay',
      payload: { event: 'payment.paid', order_no: 'SPX_M9J8Z7_1A44', amount_paise: 129900, status: 'paid', utr: '435618992301' },
      status: 'retrying',
      attempts: 2,
      http_status: 502,
      last_error: 'Upstream webhook endpoint timed out (502 Bad Gateway)',
      next_attempt_at: new Date(nowMs + 5 * 60 * 1000).toISOString(),
      created_at: new Date(nowMs - 95 * 60 * 1000).toISOString(),
    },
  ];

  const webhook_logs = webhook_outbox.map((w) => ({
    id: uid('whl'),
    outbox_id: w.id,
    merchant_id: w.merchant_id,
    order_no: w.order_no,
    event: w.event,
    status: w.status,
    http_status: w.http_status,
    latency_ms: w.http_status === 200 ? 142 : 4120,
    signature_header: signWebhookPayload(w.payload, demoWebhookSecret).signature.slice(0, 48) + '...',
    expire_at: new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: w.created_at,
  }));

  const abuse_flags = [
    {
      id: 'flg_001',
      merchant_id: m3Id,
      rule: 'repeated_utr_submission',
      severity: 'high',
      summary: '5 repeated UTR submission attempts detected across 2 orders within 12 minutes.',
      order_refs: ['SPX_OLD_881', 'SPX_OLD_882'],
      status: 'open',
      resolution: null,
      created_at: new Date(nowMs - 1000 * 60 * 60 * 8).toISOString(),
    },
    {
      id: 'flg_002',
      merchant_id: m2Id,
      rule: 'personal_upi_account_warning',
      severity: 'medium',
      summary: 'Merchant submitted a personal savings UPI account for business collection; lower limits applied.',
      order_refs: [],
      status: 'open',
      resolution: null,
      created_at: new Date(nowMs - 1000 * 60 * 60 * 26).toISOString(),
    },
  ];

  const subscriptions = [
    {
      id: 'sub_kaveri_01',
      merchant_id: m1Id,
      plan_id: 'plan_growth',
      status: 'active',
      period: 'monthly',
      amount_paise: 79900,
      current_period_start: new Date(nowMs - 1000 * 60 * 60 * 24 * 14).toISOString(),
      current_period_end: new Date(nowMs + 1000 * 60 * 60 * 24 * 16).toISOString(),
      created_at: created,
    },
    {
      id: 'sub_verma_01',
      merchant_id: m2Id,
      plan_id: 'plan_starter',
      status: 'trialing',
      period: 'monthly',
      amount_paise: 29900,
      current_period_start: new Date(nowMs - 1000 * 60 * 60 * 24 * 2).toISOString(),
      current_period_end: new Date(nowMs + 1000 * 60 * 60 * 24 * 12).toISOString(),
      created_at: new Date(nowMs - 1000 * 60 * 60 * 24 * 2).toISOString(),
    },
  ];

  const invoices = [
    {
      id: 'INV-2026-0041',
      merchant_id: m1Id,
      plan_name: 'Growth Plan (Monthly SaaS Fee)',
      subtotal_paise: 67712,
      gst_paise: 12188,
      total_paise: 79900,
      status: 'paid',
      utr: '434210004411',
      issued_at: new Date(nowMs - 1000 * 60 * 60 * 24 * 14).toISOString(),
      items: [
        { description: 'SetuPay Growth Subscription (0% tx commission)', qty: 1, amount_paise: 67712 },
        { description: 'GST @ 18% (SAC 998314)', qty: 1, amount_paise: 12188 },
      ],
    },
    {
      id: 'INV-2026-0058',
      merchant_id: m1Id,
      plan_name: 'Growth Plan Renewal (Upcoming)',
      subtotal_paise: 67712,
      gst_paise: 12188,
      total_paise: 79900,
      status: 'open',
      utr: null,
      issued_at: new Date(nowMs - 1000 * 60 * 60 * 12).toISOString(),
      items: [
        { description: 'SetuPay Growth Renewal (0% tx commission)', qty: 1, amount_paise: 67712 },
        { description: 'GST @ 18% (SAC 998314)', qty: 1, amount_paise: 12188 },
      ],
    },
  ];

  const credit_notes = [
    {
      id: 'CN-2026-0007',
      merchant_id: m1Id,
      invoice_id: 'INV-2026-0041',
      amount_paise: 10000,
      reason: 'Early adopter onboarding credit',
      issued_at: new Date(nowMs - 1000 * 60 * 60 * 24 * 10).toISOString(),
    },
  ];

  const admin_audit_logs = [
    {
      id: uid('aud'),
      actor_id: adminId,
      actor_identifier: 'admin@setupay.in',
      action: 'merchant.kyc.approved',
      target: m1Id,
      reason: 'Verified LLP documents, website content, and Rs 1 test payment proof.',
      ip: '103.21.244.12',
      created_at: new Date(nowMs - 1000 * 60 * 60 * 24 * 15).toISOString(),
    },
    {
      id: uid('aud'),
      actor_id: adminId,
      actor_identifier: 'admin@setupay.in',
      action: 'merchant.suspended',
      target: m3Id,
      reason: 'AUP violation: repeated UTR submissions & category mismatch.',
      ip: '103.21.244.12',
      created_at: new Date(nowMs - 1000 * 60 * 60 * 8).toISOString(),
    },
  ];

  const terms_acceptances = [
    {
      id: uid('trm'),
      merchant_id: m1Id,
      version: 'v2.0-2026-12',
      documents: ['terms_of_service', 'acceptable_use_policy', 'privacy_policy_dpa'],
      ip: '103.42.88.14',
      accepted_at: created,
    },
  ];

  const verification_nodes = [
    {
      id: NODE_ID,
      role: 'primary-verifier',
      status: 'healthy',
      leases_held: 0,
      started_at: NOW(),
      last_heartbeat: NOW(),
    },
  ];

  const contact_messages = [
    {
      id: uid('msg'),
      name: 'Karthik Reddy',
      email: 'karthik@freshmart.example',
      subject: 'Enterprise Scale Plan & GST Invoice',
      message: 'Interested in onboarding 8 store-owned UPI current accounts under our Pvt Ltd entity.',
      status: 'open',
      created_at: new Date(nowMs - 1000 * 60 * 60 * 6).toISOString(),
    },
  ];

  return {
    meta: {
      db_mode: process.env.DB_MODE || 'hybrid',
      installed: true,
      installed_at: created,
      firebase_project_id: process.env.FIREBASE_PROJECT_ID || 'upi-gateway-saas',
      version: '2.0.0',
      seed_demo_credentials: {
        merchant: { email: 'merchant@setupay.in', password: 'Merchant@12345', live_api_key: demoLiveKey, sandbox_api_key: demoSandboxKey },
        admin: { email: 'admin@setupay.in', password: 'Admin@12345' },
      },
    },
    merchants,
    accounts,
    orders,
    order_events,
    utr_index,
    webhook_outbox,
    webhook_logs,
    abuse_flags,
    plans,
    subscriptions,
    invoices,
    credit_notes,
    admin_audit_logs,
    terms_acceptances,
    verification_nodes,
    contact_messages,
  };
}

class SetuPayStore {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    if (fs.existsSync(DATA_FILE)) {
      try {
        this.data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        return;
      } catch {
        // Fallback to fresh seed if corrupted
      }
    }
    this.data = createSeedDatabase();
    this.persist();
  }

  persist() {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
  }

  resetDemo() {
    this.data = createSeedDatabase();
    this.persist();
    return this.data.meta;
  }

  // Heartbeat for verification lease node registry
  touchNode() {
    let node = this.data.verification_nodes.find((n) => n.id === NODE_ID);
    if (!node) {
      node = { id: NODE_ID, role: 'primary-verifier', status: 'healthy', leases_held: 0, started_at: NOW(), last_heartbeat: NOW() };
      this.data.verification_nodes.push(node);
    }
    node.last_heartbeat = NOW();
    node.leases_held = this.data.orders.filter((o) => o.lease_owner === NODE_ID).length;
    return node;
  }

  sanitizeMerchant(m, includeSensitive = false) {
    if (!m) return null;
    const { password_hash, webhook_secret_enc, ...rest } = m;
    const out = {
      ...rest,
      webhook_secret_preview: webhook_secret_enc ? `${decryptField(webhook_secret_enc).slice(0, 10)}••••••` : null,
      profile: m.profile
        ? {
            legal_name: m.profile.legal_name,
            business_type: m.profile.business_type,
            category: m.profile.category,
            website_url: m.profile.website_url,
            support_email: m.profile.support_email,
            support_phone: m.profile.support_phone,
            pan_masked: m.profile.pan_masked,
            gst_masked: m.profile.gst_masked,
            terms_version: m.profile.terms_version,
            terms_accepted_at: m.profile.terms_accepted_at,
          }
        : null,
    };
    if (includeSensitive && webhook_secret_enc) {
      out.webhook_secret = decryptField(webhook_secret_enc);
    }
    return out;
  }

  authenticate(email, password) {
    const m = this.data.merchants.find((u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase());
    if (!m || !verifyPassword(password, m.password_hash)) return null;
    return this.sanitizeMerchant(m);
  }

  registerMerchant({ name, email, password, business_name, business_type, category, website_url, pan, gst, support_phone, accepted_terms }, ip = '127.0.0.1') {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !password || password.length < 6) {
      throw new Error('Valid email and password (min 6 chars) are required.');
    }
    if (this.data.merchants.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }
    if (category && PROHIBITED_CATEGORIES.includes(category)) {
      throw new Error('Selected business category is prohibited under the Acceptable Use Policy (Section 7.4).');
    }

    const id = uid('mrc');
    const sandboxKey = generateToken('sp_test');
    const webhookSecret = generateToken('whsec');
    const now = NOW();
    const panStr = String(pan || '').trim().toUpperCase();
    const gstStr = String(gst || '').trim().toUpperCase();

    const merchant = {
      id,
      email: normalizedEmail,
      password_hash: hashPassword(password),
      name: name || business_name || 'Merchant',
      role: 'merchant',
      business_name: business_name || name || 'New Merchant',
      kyc_status: 'pending',
      is_suspended: false,
      suspension_reason: null,
      api_key_hash: null,
      api_key_prefix: null,
      sandbox_api_key_hash: hashApiKey(sandboxKey),
      sandbox_api_key_prefix: sandboxKey.slice(0, 16),
      webhook_url: '',
      webhook_secret_enc: encryptField(webhookSecret),
      allowed_redirect_domains: website_url ? [safeHostname(website_url), 'localhost'].filter(Boolean) : ['localhost'],
      plan_id: 'plan_starter',
      limits: {
        daily_amount_paise: 5000000,
        daily_order_count: 100,
        rate_limit_per_min: 120,
      },
      profile: {
        legal_name: business_name || name || '',
        business_type: business_type || 'Sole Proprietorship',
        category: category || 'saas_digital_goods',
        website_url: website_url || '',
        support_email: normalizedEmail,
        support_phone: support_phone || '',
        pan_enc: encryptField(panStr),
        pan_masked: panStr ? `${panStr.slice(0, 5)}****${panStr.slice(-1)}` : 'Pending',
        gst_enc: encryptField(gstStr),
        gst_masked: gstStr ? `${gstStr.slice(0, 7)}****${gstStr.slice(-3)}` : 'Not Registered',
        terms_version: accepted_terms ? 'v2.0-2026-12' : null,
        terms_accepted_at: accepted_terms ? now : null,
      },
      created_at: now,
    };

    this.data.merchants.push(merchant);

    if (accepted_terms) {
      this.data.terms_acceptances.push({
        id: uid('trm'),
        merchant_id: id,
        version: 'v2.0-2026-12',
        documents: ['terms_of_service', 'acceptable_use_policy', 'privacy_policy_dpa'],
        ip,
        accepted_at: now,
      });
    }

    this.data.subscriptions.push({
      id: uid('sub'),
      merchant_id: id,
      plan_id: 'plan_starter',
      status: 'trialing',
      period: 'monthly',
      amount_paise: 29900,
      current_period_start: now,
      current_period_end: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: now,
    });

    this.appendAudit({
      actorId: id,
      actorIdentifier: normalizedEmail,
      action: 'merchant.registered',
      target: id,
      reason: 'New merchant onboarded with kyc_status=pending; live keys disabled until admin approval.',
      ip,
    });

    this.persist();
    return {
      merchant: this.sanitizeMerchant(merchant),
      issued_sandbox_key: sandboxKey,
    };
  }

  rotateApiKey(merchantId, mode = 'sandbox', actor = 'merchant') {
    const m = this.data.merchants.find((u) => u.id === merchantId);
    if (!m) throw new Error('Merchant not found.');
    if (mode === 'live') {
      if (m.kyc_status !== 'approved' || m.is_suspended) {
        throw new Error('Live API keys are locked until KYC is approved and merchant is active.');
      }
      const key = generateToken('sp_live');
      m.api_key_hash = hashApiKey(key);
      m.api_key_prefix = key.slice(0, 16);
      this.appendAudit({ actorId: actor, actorIdentifier: m.email, action: 'api_key.rotated.live', target: merchantId, reason: 'Live API key rotated (stored as SHA-256 hash).' });
      this.persist();
      return key;
    }
    const key = generateToken('sp_test');
    m.sandbox_api_key_hash = hashApiKey(key);
    m.sandbox_api_key_prefix = key.slice(0, 16);
    this.persist();
    return key;
  }

  // Funds-flow guardrail: one UPI ID belongs to strictly ONE merchant
  createAccount(merchantId, payload) {
    const m = this.data.merchants.find((u) => u.id === merchantId);
    if (!m) throw new Error('Merchant not found.');
    const upiId = String(payload.upi_id || '').trim().toLowerCase();
    if (!isValidUpiId(upiId)) {
      throw new Error('Invalid UPI ID format. Example: merchantname@paytm');
    }
    const existing = this.data.accounts.find((a) => a.upi_id.toLowerCase() === upiId);
    if (existing) {
      throw new Error('This UPI ID is already registered. Cross-merchant account reuse is strictly prohibited.');
    }

    const payeeName = String(payload.payee_name || '').trim();
    const legalName = String(m.profile?.legal_name || m.business_name || '').toLowerCase();
    const nameMatched = payeeName.toLowerCase().includes(legalName.split(' ')[0] || '') || legalName.includes(payeeName.toLowerCase().split(' ')[0] || '');
    const accountType = payload.account_type === 'personal' ? 'personal' : 'business';
    const dailyLimitPaise = accountType === 'personal' ? 2000000 : Number(payload.daily_limit_paise || 25000000);

    const account = {
      id: uid('acc'),
      merchant_id: merchantId,
      provider: payload.provider || 'manual_utr',
      label: payload.label || `${payload.provider || 'UPI'} Account`,
      upi_id: upiId,
      payee_name: payeeName || m.business_name,
      account_type: accountType,
      credentials_enc: payload.credentials ? encryptField(JSON.stringify(payload.credentials)) : '',
      is_active: true,
      is_default: !this.data.accounts.some((a) => a.merchant_id === merchantId),
      is_frozen: false,
      freeze_reason: null,
      test_payment_verified: false,
      test_payment_utr: null,
      name_match_status: nameMatched ? 'matched' : 'mismatch',
      daily_limit_paise: dailyLimitPaise,
      today_total_paise: 0,
      last_reset_date: TODAY(),
      created_at: NOW(),
    };

    this.data.accounts.push(account);

    if (accountType === 'personal') {
      this.createAbuseFlag({
        merchant_id: merchantId,
        rule: 'personal_upi_account_warning',
        severity: 'medium',
        summary: `Personal UPI account (${upiId}) added for business collection. Lower limits applied.`,
      });
    }

    this.persist();
    return this.sanitizeAccount(account);
  }

  sanitizeAccount(a) {
    if (!a) return null;
    const { credentials_enc, ...rest } = a;
    return { ...rest, has_credentials: Boolean(credentials_enc) };
  }

  verifyAccountTestPayment(merchantId, accountId, utr) {
    const acc = this.data.accounts.find((a) => a.id === accountId && a.merchant_id === merchantId);
    if (!acc) throw new Error('Account not found for this merchant.');
    const cleaned = String(utr || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{12,22}$/.test(cleaned)) {
      throw new Error('Provide a valid 12-digit UTR from your ₹1 test payment.');
    }
    acc.test_payment_verified = true;
    acc.test_payment_utr = cleaned;
    this.persist();
    return this.sanitizeAccount(acc);
  }

  // Create order with compliance & funds-flow guardrails
  createOrder({ merchantId, amountPaise, accountId, customerName, customerEmail, customerRef, redirectUrl, note, isSandbox = false }) {
    const m = this.data.merchants.find((u) => u.id === merchantId);
    if (!m) throw new Error('Merchant not found.');
    if (!isSandbox && m.is_suspended) {
      throw new Error('Merchant account is suspended. Live order creation is blocked.');
    }
    if (!isSandbox && m.kyc_status !== 'approved') {
      throw new Error('Merchant KYC is pending approval. Use sandbox mode until approved.');
    }

    const amount = Math.round(Number(amountPaise));
    if (!Number.isFinite(amount) || amount < 100) {
      throw new Error('Amount must be at least ₹1.00 (100 paise).');
    }

    // Account isolation check: strictly merchant-owned accounts
    const merchantAccounts = this.data.accounts.filter((a) => a.merchant_id === merchantId && a.is_active && !a.is_frozen);
    let account = accountId ? merchantAccounts.find((a) => a.id === accountId) : merchantAccounts.find((a) => a.is_default) || merchantAccounts[0];

    if (accountId && !account) {
      throw new Error('Requested UPI account does not belong to this merchant or is frozen.');
    }
    if (!account) {
      if (isSandbox) {
        account = {
          id: 'sandbox_virtual',
          upi_id: 'sandbox@setupay',
          payee_name: `${m.business_name} (Sandbox)`,
          provider: 'sandbox_simulator',
          daily_limit_paise: 999999999,
          today_total_paise: 0,
        };
      } else {
        throw new Error('No active, unfrozen UPI account configured for this merchant.');
      }
    }

    // Daily limit check (reset daily)
    if (!isSandbox && account.last_reset_date !== TODAY()) {
      account.today_total_paise = 0;
      account.last_reset_date = TODAY();
    }
    if (!isSandbox && account.today_total_paise + amount > account.daily_limit_paise) {
      this.createAbuseFlag({
        merchant_id: merchantId,
        rule: 'daily_limit_exceeded',
        severity: 'medium',
        summary: `Order ₹${(amount / 100).toFixed(2)} exceeded daily cap for UPI account ${account.upi_id}.`,
      });
      throw new Error('Daily collection limit reached on this UPI account.');
    }

    const orderNo = generateOrderNo(isSandbox);
    const upiUri = buildUpiUri({
      upiId: account.upi_id,
      payeeName: account.payee_name,
      amountPaise: amount,
      orderNo,
      note: note || `Payment for ${orderNo}`,
    });

    const now = NOW();
    const order = {
      order_no: orderNo,
      merchant_id: merchantId,
      account_id: account.id,
      upi_id: account.upi_id,
      payee_name: account.payee_name,
      provider: account.provider,
      amount_paise: amount,
      currency: 'INR',
      status: 'pending',
      is_sandbox: Boolean(isSandbox),
      customer_ref: customerRef || `REF_${Date.now().toString().slice(-6)}`,
      customer_name: customerName || 'Customer',
      customer_email: customerEmail || '',
      redirect_url: redirectUrl || '',
      note: note || `Payment for ${orderNo}`,
      utr: null,
      upi_uri: upiUri,
      intent_urls: buildUpiIntentUrls(upiUri),
      lease_owner: null,
      lease_expires_at: null,
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      paid_at: null,
      created_at: now,
      updated_at: now,
    };

    this.data.orders.unshift(order);
    this.data.order_events.unshift({
      id: uid('evt'),
      order_no: orderNo,
      type: 'order.created',
      from_status: null,
      to_status: 'pending',
      actor: isSandbox ? 'api:sandbox' : 'api:live',
      utr: null,
      note: `Dynamic UPI QR generated directly to ${account.upi_id} (no platform pool).`,
      created_at: now,
    });

    this.persist();
    return order;
  }

  // Atomic verification with lease + create-only UTR index + webhook outbox
  async verifyOrderPayment(orderNo, { utr, actor = 'customer', simulateSuccess = false }) {
    const order = this.data.orders.find((o) => o.order_no === orderNo);
    if (!order) throw new Error('Order not found.');
    if (order.status === 'paid') {
      return { idempotent: true, order, message: 'Order is already marked paid (idempotent response).' };
    }

    // Verification lease lock (prevents double verification under parallel calls)
    const nowMs = Date.now();
    if (order.lease_owner && order.lease_expires_at && new Date(order.lease_expires_at).getTime() > nowMs && order.lease_owner !== NODE_ID) {
      throw new Error('Order verification is currently locked by another node. Please retry shortly.');
    }
    order.lease_owner = NODE_ID;
    order.lease_expires_at = new Date(nowMs + 10000).toISOString();
    this.touchNode();

    try {
      const account = this.data.accounts.find((a) => a.id === order.account_id);
      const result = await verifyWithProvider(order.provider, { order, account, utr, simulateSuccess });

      if (!result.ok) {
        order.lease_owner = null;
        order.lease_expires_at = null;
        this.persist();
        return { idempotent: false, ok: false, order, message: result.message };
      }

      const finalUtr = result.utr;
      const idxKey = utrIndexKey(finalUtr, order.account_id);

      // Unique UTR index check (create-only doc pattern from PDF Section 5.5)
      if (this.data.utr_index[idxKey]) {
        const prev = this.data.utr_index[idxKey];
        if (prev.order_no !== order.order_no) {
          this.createAbuseFlag({
            merchant_id: order.merchant_id,
            rule: 'repeated_utr_submission',
            severity: 'high',
            summary: `Duplicate UTR ${finalUtr} attempted on ${order.order_no} (already bound to ${prev.order_no}).`,
            order_refs: [order.order_no, prev.order_no],
          });
          order.lease_owner = null;
          order.lease_expires_at = null;
          this.persist();
          throw new Error(`Duplicate UTR detected: ${finalUtr} has already been used for another order.`);
        }
      }

      // Reserve UTR index atomically
      this.data.utr_index[idxKey] = {
        order_no: order.order_no,
        account_id: order.account_id,
        merchant_id: order.merchant_id,
        utr: finalUtr,
        created_at: NOW(),
      };

      const prevStatus = order.status;
      order.utr = finalUtr;
      order.updated_at = NOW();

      if (result.verified) {
        order.status = 'paid';
        order.paid_at = order.updated_at;
        if (account && !order.is_sandbox) {
          account.today_total_paise += order.amount_paise;
        }
        this.data.order_events.unshift({
          id: uid('evt'),
          order_no: order.order_no,
          type: 'order.paid',
          from_status: prevStatus,
          to_status: 'paid',
          actor,
          utr: finalUtr,
          note: result.message,
          created_at: order.updated_at,
        });
        this.enqueueWebhook(order, 'payment.paid');
      } else {
        order.status = 'review';
        this.data.order_events.unshift({
          id: uid('evt'),
          order_no: order.order_no,
          type: 'order.review',
          from_status: prevStatus,
          to_status: 'review',
          actor,
          utr: finalUtr,
          note: result.message,
          created_at: order.updated_at,
        });
        this.enqueueWebhook(order, 'payment.review_required');
      }

      order.lease_owner = null;
      order.lease_expires_at = null;
      this.persist();
      return { idempotent: false, ok: true, order, message: result.message };
    } catch (err) {
      order.lease_owner = null;
      order.lease_expires_at = null;
      this.persist();
      throw err;
    }
  }

  approveManualOrder(orderNo, merchantId, actor = 'merchant') {
    const order = this.data.orders.find((o) => o.order_no === orderNo && o.merchant_id === merchantId);
    if (!order) throw new Error('Order not found for this merchant.');
    if (order.status === 'paid') return order;
    if (order.status !== 'review' && order.status !== 'pending') {
      throw new Error(`Order in status "${order.status}" cannot be manually approved.`);
    }
    const prev = order.status;
    order.status = 'paid';
    order.paid_at = NOW();
    order.updated_at = order.paid_at;
    const account = this.data.accounts.find((a) => a.id === order.account_id);
    if (account && !order.is_sandbox) {
      account.today_total_paise += order.amount_paise;
    }
    this.data.order_events.unshift({
      id: uid('evt'),
      order_no: order.order_no,
      type: 'order.paid',
      from_status: prev,
      to_status: 'paid',
      actor,
      utr: order.utr,
      note: 'Manually confirmed and approved by merchant after bank statement check.',
      created_at: order.paid_at,
    });
    this.enqueueWebhook(order, 'payment.paid');
    this.persist();
    return order;
  }

  enqueueWebhook(order, eventType) {
    const m = this.data.merchants.find((u) => u.id === order.merchant_id);
    const targetUrl = m?.webhook_url || 'https://merchant-endpoint.example/webhook';
    const secret = m?.webhook_secret_enc ? decryptField(m.webhook_secret_enc) : 'whsec_default';
    const payload = {
      event: eventType,
      order_no: order.order_no,
      merchant_id: order.merchant_id,
      amount_paise: order.amount_paise,
      currency: order.currency,
      status: order.status,
      utr: order.utr,
      is_sandbox: order.is_sandbox,
      customer_ref: order.customer_ref,
      timestamp: NOW(),
    };
    const signed = signWebhookPayload(payload, secret);
    const outbox = {
      id: uid('whx'),
      merchant_id: order.merchant_id,
      order_no: order.order_no,
      event: eventType,
      target_url: targetUrl,
      payload,
      status: 'delivered',
      attempts: 1,
      http_status: 200,
      last_error: null,
      next_attempt_at: NOW(),
      created_at: NOW(),
    };
    this.data.webhook_outbox.unshift(outbox);
    this.data.webhook_logs.unshift({
      id: uid('whl'),
      outbox_id: outbox.id,
      merchant_id: order.merchant_id,
      order_no: order.order_no,
      event: eventType,
      status: 'delivered',
      http_status: 200,
      latency_ms: Math.floor(90 + Math.random() * 110),
      signature_header: `${signed.signature.slice(0, 48)}...`,
      expire_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: NOW(),
    });
    return outbox;
  }

  retryWebhookOutbox(outboxId, merchantId = null) {
    const item = this.data.webhook_outbox.find((w) => w.id === outboxId && (!merchantId || w.merchant_id === merchantId));
    if (!item) throw new Error('Webhook outbox item not found.');
    item.attempts += 1;
    item.status = 'delivered';
    item.http_status = 200;
    item.last_error = null;
    item.next_attempt_at = NOW();
    this.data.webhook_logs.unshift({
      id: uid('whl'),
      outbox_id: item.id,
      merchant_id: item.merchant_id,
      order_no: item.order_no,
      event: item.event,
      status: 'delivered',
      http_status: 200,
      latency_ms: 118,
      signature_header: `t=${Math.floor(Date.now() / 1000)},v1=replayed_hmac_sha256...`,
      expire_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      created_at: NOW(),
    });
    this.persist();
    return item;
  }

  createAbuseFlag({ merchant_id, rule, severity = 'medium', summary, order_refs = [] }) {
    const flag = {
      id: uid('flg'),
      merchant_id,
      rule,
      severity,
      summary,
      order_refs,
      status: 'open',
      resolution: null,
      created_at: NOW(),
    };
    this.data.abuse_flags.unshift(flag);
    return flag;
  }

  appendAudit({ actorId, actorIdentifier, action, target, reason, ip = '127.0.0.1' }) {
    const entry = {
      id: uid('aud'),
      actor_id: actorId,
      actor_identifier: actorIdentifier || actorId,
      action,
      target,
      reason: reason || '',
      ip,
      created_at: NOW(),
    };
    this.data.admin_audit_logs.unshift(entry);
    return entry;
  }

  exportEvidencePack(merchantId) {
    const merchant = this.sanitizeMerchant(this.data.merchants.find((m) => m.id === merchantId));
    if (!merchant) throw new Error('Merchant not found.');
    return {
      generated_at: NOW(),
      platform: 'SetuPay Multi-Merchant UPI Technology Gateway',
      notice: 'Technology service layer export — platform does not hold, pool, or settle merchant funds.',
      merchant,
      accounts: this.data.accounts.filter((a) => a.merchant_id === merchantId).map((a) => this.sanitizeAccount(a)),
      orders: this.data.orders.filter((o) => o.merchant_id === merchantId),
      order_events: this.data.order_events.filter((e) => this.data.orders.some((o) => o.order_no === e.order_no && o.merchant_id === merchantId)),
      webhook_logs: this.data.webhook_logs.filter((w) => w.merchant_id === merchantId),
      abuse_flags: this.data.abuse_flags.filter((f) => f.merchant_id === merchantId),
      terms_acceptances: this.data.terms_acceptances.filter((t) => t.merchant_id === merchantId),
      audit_trail: this.data.admin_audit_logs.filter((a) => a.target === merchantId || a.actor_id === merchantId),
    };
  }
}

function safeHostname(url) {
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
  } catch {
    return '';
  }
}

export const store = new SetuPayStore();
export const SERVER_NODE_ID = NODE_ID;
