import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';

// SetuPay Web SDK configuration (Project: upi-gateway-saas)
const firebaseConfig = {
  apiKey: 'AIzaSyCR6g7ulQ9G_U0xbgILlwR49a1hYnWv0T8',
  authDomain: 'upi-gateway-saas.firebaseapp.com',
  projectId: 'upi-gateway-saas',
  storageBucket: 'upi-gateway-saas.firebasestorage.app',
  messagingSenderId: '946346031313',
  appId: '1:946346031313:web:4bcc5d43b69d17a2c66df0',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function firebaseGoogleSignIn() {
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export async function firebaseEmailSignIn(email, password) {
  const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export async function firebaseEmailSignUp(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}
