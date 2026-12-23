import { utrIndexKey } from '../lib/crypto.js';

/**
 * Cloud Firestore Repository Adapter Blueprint (PDF Section 5.2 - 5.5)
 *
 * Replaces MySQL lockForUpdate (65 places) & DB::transaction (45 places) with:
 * - Optimistic runTransaction() state transitions
 * - Create-only documents in utr_index/{sha256(utr+account)} and orders/{orderNo}
 * - Verification lease fields (lease_owner, lease_expires_at) inside transactions
 * - Atomic today_total account limit reservation
 * - Sharded counters (10 shards) to avoid the ~1 write/sec hot-document limit
 *
 * Note: Server-only Admin SDK access. firestore.rules denies all client reads/writes.
 */
export class FirestoreRepositoryAdapter {
  constructor({ projectId, useEmulator = false, db = null } = {}) {
    this.projectId = projectId || process.env.FIREBASE_PROJECT_ID || 'unconfigured';
    this.useEmulator = useEmulator || process.env.FIREBASE_USE_EMULATOR === 'true';
    this.db = db;
  }

  /**
   * Example atomic transition replacing:
   *   DB::transaction(fn() => Order::where(...)->lockForUpdate()->...)
   */
  async markOrderPaidAtomic(orderNo, { utr, accountId, actor, provider }) {
    if (!this.db) {
      throw new Error('Firestore Admin SDK client not attached. Run in DB_MODE=hybrid or configure GOOGLE_APPLICATION_CREDENTIALS.');
    }

    const orderRef = this.db.collection('orders').doc(orderNo);
    const utrRef = this.db.collection('utr_index').doc(utrIndexKey(utr, accountId));
    const eventRef = orderRef.collection('events').doc();
    const outboxRef = this.db.collection('webhook_outbox').doc();

    return this.db.runTransaction(async (tx) => {
      const [orderSnap, utrSnap] = await Promise.all([tx.get(orderRef), tx.get(utrRef)]);
      if (!orderSnap.exists) throw new Error('Order not found');
      if (utrSnap.exists) throw new Error('UTR_ALREADY_USED');

      const order = orderSnap.data();
      if (order.status === 'paid') {
        return { idempotent: true, order };
      }

      const now = new Date().toISOString();
      tx.create(utrRef, {
        order_no: orderNo,
        account_id: accountId,
        merchant_id: order.merchant_id,
        created_at: now,
      });

      tx.update(orderRef, {
        status: 'paid',
        utr,
        verified_by: provider,
        paid_at: now,
        lease_owner: null,
        lease_expires_at: null,
        updated_at: now,
      });

      tx.create(eventRef, {
        type: 'order.paid',
        from_status: order.status,
        to_status: 'paid',
        actor,
        utr,
        created_at: now,
      });

      tx.create(outboxRef, {
        merchant_id: order.merchant_id,
        order_no: orderNo,
        event: 'payment.paid',
        status: 'pending',
        attempts: 0,
        next_attempt_at: now,
        created_at: now,
      });

      return { idempotent: false, order: { ...order, status: 'paid', utr, paid_at: now } };
    });
  }

  getHealth() {
    return {
      mode: this.db ? 'connected' : 'ready_blueprint',
      projectId: this.projectId,
      emulator: this.useEmulator,
      securityRules: 'deny-all-client-access (Admin SDK only)',
    };
  }
}
