import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

// Load .env cleanly on Node 20+/24+ without external dotenv package
if (fs.existsSync(ENV_PATH) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(ENV_PATH);
  } catch {
    // ignore if already loaded
  }
}

let app = null;
let firestoreDb = null;
let authClient = null;
let initError = null;

function resolveCredPath() {
  const raw = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (raw) {
    const abs = path.isAbsolute(raw) ? raw : path.resolve(ROOT_DIR, raw);
    if (fs.existsSync(abs)) return abs;
  }
  const fallback = path.resolve(ROOT_DIR, 'server/secrets/firebase-service-account.json');
  if (fs.existsSync(fallback)) return fallback;
  return null;
}

export function initFirebaseAdmin() {
  if (app) return { app, db: firestoreDb, auth: authClient, connected: true, projectId: app.options.projectId };

  let serviceAccount = null;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } catch (err) {
      initError = `Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err.message}`;
      return { app: null, db: null, auth: null, connected: false, error: initError };
    }
  } else {
    const credPath = resolveCredPath();
    if (!credPath) {
      initError = 'Service account JSON not found';
      return { app: null, db: null, auth: null, connected: false, error: initError };
    }
    serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  }

  try {
    app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert(serviceAccount),
          projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id,
        });
    firestoreDb = getFirestore(app);
    authClient = getAuth(app);
    initError = null;
    console.log(`Firebase Admin SDK connected -> project: ${serviceAccount.project_id}`);
    return { app, db: firestoreDb, auth: authClient, connected: true, projectId: serviceAccount.project_id };
  } catch (err) {
    initError = err.message;
    console.error('Firebase Admin init warning:', err.message);
    return { app: null, db: null, auth: null, connected: false, error: err.message };
  }
}

export function getFirebaseStatus() {
  if (!app) initFirebaseAdmin();
  return {
    connected: Boolean(firestoreDb),
    projectId: app?.options?.projectId || process.env.FIREBASE_PROJECT_ID || 'upi-gateway-saas',
    securityRules: 'deny-all-client-access (Admin SDK only)',
    authEnabled: Boolean(authClient),
    error: initError,
  };
}

export function getFirestoreDb() {
  if (!firestoreDb) initFirebaseAdmin();
  return firestoreDb;
}

export function getFirebaseAuth() {
  if (!authClient) initFirebaseAdmin();
  return authClient;
}

/**
 * Best-effort async mirror to Cloud Firestore for Hybrid SQL + Firestore mode.
 */
export async function syncDocToFirestore(collectionPath, docId, payload) {
  const db = getFirestoreDb();
  if (!db || !docId) return false;
  try {
    await db
      .collection(collectionPath)
      .doc(String(docId))
      .set({ ...payload, _synced_at: new Date().toISOString() }, { merge: true });
    return true;
  } catch (err) {
    console.warn(`Firestore sync warning (${collectionPath}/${docId}):`, err.message);
    return false;
  }
}
