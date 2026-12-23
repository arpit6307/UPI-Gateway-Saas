import crypto from 'node:crypto';

const rawKey = process.env.APP_KEY || 'setupay-local-dev-key-change-in-production-32bytes';
const ENC_KEY = crypto.createHash('sha256').update(rawKey).digest();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function hashApiKey(apiKey) {
  return sha256(`setupay-key:${apiKey}`);
}

export function utrIndexKey(utr, accountId) {
  return sha256(`${String(utr).trim().toUpperCase()}::${String(accountId).trim()}`);
}

export function encryptField(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptField(payload) {
  if (!payload || !String(payload).includes(':')) return '';
  try {
    const [ivHex, tagHex, encHex] = String(payload).split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENC_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

export function signWebhookPayload(payloadObj, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const body = JSON.stringify(payloadObj);
  const signedContent = `${timestamp}.${body}`;
  const signature = crypto.createHmac('sha256', secret).update(signedContent).digest('hex');
  return {
    timestamp,
    signature: `t=${timestamp},v1=${signature}`,
    rawBody: body,
  };
}

export function generateOrderNo(sandbox = false) {
  const prefix = sandbox ? 'SPX_SB' : 'SPX';
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}_${ts}_${rnd}`;
}

export function generateToken(prefix = 'sk_live') {
  return `${prefix}_${crypto.randomBytes(20).toString('hex')}`;
}
