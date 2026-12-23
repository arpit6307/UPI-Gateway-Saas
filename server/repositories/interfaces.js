/**
 * Repository Interface Contracts (PDF Section 5.6 Step 1)
 * Both Hybrid SQL/Local and Full Cloud Firestore adapters implement these contracts.
 * All monetary amounts are stored as INTEGER PAISE (never floats).
 */

export const REPOSITORY_CONTRACTS = {
  MerchantRepository: [
    'findById(id)',
    'findByEmail(email)',
    'findByApiKeyHash(hash)',
    'listMerchants(filter)',
    'createMerchant(data)',
    'updateKycStatus(id, status, reviewerId, reason)',
    'suspendMerchant(id, reason, actor)',
  ],
  AccountRepository: [
    'listByMerchant(merchantId)',
    'findByUpiId(upiId)',
    'createAccount(merchantId, payload)',
    'markTestPaymentVerified(merchantId, accountId, utr)',
    'toggleFreeze(accountId, frozen, reason, actor)',
    'reserveDailyLimit(accountId, amountPaise)',
  ],
  OrderRepository: [
    'createOrder(payload)',
    'findByOrderNo(orderNo)',
    'listOrders(filter)',
    'acquireVerificationLease(orderNo, nodeId, ttlMs)',
    'markOrderPaidAtomic(orderNo, { utr, actor, provider })',
    'markOrderReviewAtomic(orderNo, { utr, actor })',
    'expireStaleOrders()',
  ],
  WebhookRepository: [
    'enqueueOutbox(order, eventType)',
    'dispatchPending()',
    'listLogsByMerchant(merchantId)',
  ],
  ComplianceRepository: [
    'createAbuseFlag(payload)',
    'listAbuseFlags(status)',
    'resolveAbuseFlag(id, resolution, actor)',
    'recordTermsAcceptance(merchantId, version, docTypes, ip)',
    'exportEvidencePack(merchantId)',
  ],
  BillingRepository: [
    'listPlans()',
    'getMerchantSubscription(merchantId)',
    'listInvoices(merchantId)',
    'recordManualBillingPayment(merchantId, invoiceId, utr)',
  ],
  AuditLogRepository: [
    'append({ actorId, actorIdentifier, action, target, reason, ip, meta })',
    'list(filter)',
  ],
};

export const FIRESTORE_COLLECTION_MAP = [
  { collection: 'merchants/{id}', replaces: 'users', notes: 'Unique email via merchants_by_email/{email}; encrypted webhook secret; plan snapshot.' },
  { collection: 'merchants/{id}/accounts/{id}', replaces: 'payment_accounts', notes: 'Merchant-owned verified UPI accounts; encrypted provider creds; today_total reset daily.' },
  { collection: 'orders/{orderNo}', replaces: 'orders', notes: 'Doc ID = public order number; amount_paise integer; lease_owner & lease_expires_at.' },
  { collection: 'orders/{orderNo}/events/{id}', replaces: '(order history)', notes: 'Immutable status transitions with timestamp and actor.' },
  { collection: 'utr_index/{sha256(utr+account)}', replaces: 'UNIQUE(utr)', notes: 'Create-only document enforcing global UTR uniqueness.' },
  { collection: 'webhook_outbox/{id}', replaces: 'webhook_outbox', notes: 'Indexed on (status, next_attempt_at); HMAC-signed dispatch.' },
  { collection: 'webhook_logs/{id}', replaces: 'webhook_logs + archive', notes: 'TTL policy on expire_at field for automatic expiry.' },
  { collection: 'verification_nodes/{id}', replaces: 'verification_nodes', notes: 'Heartbeat and process identity for lease recovery.' },
  { collection: 'admin_audit_logs/{id}', replaces: 'admin_audit_logs', notes: 'Immutable; actor identifier copied in to survive deletion.' },
  { collection: 'plans/{id}/prices & /entitlements', replaces: 'plans, plan_*', notes: 'Read-heavy SaaS catalog cached in memory.' },
  { collection: 'subscriptions/{id}/events', replaces: 'subscriptions*', notes: 'Flat SaaS subscription billing (zero tx commission).' },
  { collection: 'invoices/{id}/items & credit_notes/{id}', replaces: 'invoices*', notes: 'Nested invoice line items; totals stored in integer paise.' },
  { collection: 'merchants/{id}/profile & merchant_reviews/{id}', replaces: '(new in v2)', notes: 'KYC-lite profile, encrypted PAN/GST, review notes.' },
  { collection: 'abuse_flags/{id} & terms_acceptances/{id}', replaces: '(new in v2)', notes: 'AUP monitoring alerts and versioned consent timestamps.' },
  { collection: 'counters/{name}', replaces: 'AUTO_INCREMENT', notes: 'Sharded counters avoiding 1 write/sec hot-document limit.' },
];
