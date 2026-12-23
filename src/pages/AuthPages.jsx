import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, KeyRound, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/Layouts.jsx';
import { SetuPayLogo } from '../components/IconsAndLogo.jsx';
import { useApp } from '../context/AppContext.jsx';
import { firebaseGoogleSignIn, firebaseEmailSignIn, firebaseEmailSignUp } from '../lib/firebase.js';

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.27a12 12 0 0 0 0 10.82l4.01-3.11z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z" />
    </svg>
  );
}

export function LoginPage() {
  const { login, loginWithFirebaseToken, notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // Primary: real Firebase Email/Password authentication
      const fb = await firebaseEmailSignIn(email, password);
      const res = await loginWithFirebaseToken(fb.idToken);
      notify(`Welcome back, ${res.user.name}!`);
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (fbErr) {
      // Secondary: backend password hash check for accounts registered via KYC form
      try {
        const user = await login(email, password);
        notify(`Welcome back, ${user.name}!`);
        navigate(user.role === 'admin' ? '/admin' : '/dashboard');
      } catch {
        setError(fbErr.message || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setError('');
    try {
      const fb = await firebaseGoogleSignIn();
      const res = await loginWithFirebaseToken(fb.idToken);
      notify(`Signed in with Google (${res.user.email})!`);
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Confirm Google provider is enabled in Firebase Console.');
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="card-3d p-7 space-y-5">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <SetuPayLogo size={40} showWordmark={false} />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">Sign in to SetuPay</h1>
            <p className="text-xs text-[var(--text-muted)]">Secure login via Google or Email/Password (Firebase Auth).</p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading}
            className="btn btn-secondary w-full !py-2.5"
          >
            <GoogleIcon />
            {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span>or email</span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-medium">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Work Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@company.in" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="Enter password" required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full !py-2.5">
              <KeyRound size={15} />
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--text-muted)]">
            New merchant?{' '}
            <Link to="/register" className="font-semibold text-[var(--brand)] hover:underline">
              Complete KYC-Lite Onboarding
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function RegisterPage() {
  const { register, loginWithFirebaseToken, notify } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    business_name: '',
    business_type: 'Sole Proprietorship',
    category: 'saas_digital_goods',
    website_url: '',
    pan: '',
    gst: '',
    support_phone: '',
    accepted_terms: true,
  });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleGoogle() {
    setGoogleLoading(true);
    setError('');
    try {
      const fb = await firebaseGoogleSignIn();
      const res = await loginWithFirebaseToken(fb.idToken, { business_name: form.business_name || undefined });
      notify('Signed up with Google! Complete your UPI account in the dashboard.');
      navigate('/dashboard', { state: { sandboxKey: res.issued_sandbox_key } });
    } catch (err) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.accepted_terms) {
      setError('You must accept the Terms of Service, AUP, and Privacy Policy.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Best-effort mirror to Firebase Email/Password Auth
      try {
        await firebaseEmailSignUp(form.email, form.password, form.name);
      } catch {
        // Continue cleanly even if Firebase Email provider isn't toggled yet
      }
      const res = await register(form);
      notify('Account created! Live keys remain locked until admin KYC review.');
      navigate('/dashboard', { state: { sandboxKey: res.issued_sandbox_key } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="card-3d p-7 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              <ShieldCheck size={14} /> Section 7 • Merchant Onboarding
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">Create Merchant Account</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Sign up with Google or Email/Password. PAN/GST fields are encrypted at rest with <code className="font-mono text-xs">APP_KEY</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading}
            className="btn btn-secondary w-full !py-2.5"
          >
            <GoogleIcon />
            {googleLoading ? 'Connecting to Google…' : 'Quick Sign Up with Google'}
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span>or complete full KYC-lite form</span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-medium">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name *</label>
                <input className="input" value={form.name} onChange={(e) => update('name', e.target.value)} required placeholder="Priya Sharma" />
              </div>
              <div>
                <label className="label">Work Email *</label>
                <input type="email" className="input" value={form.email} onChange={(e) => update('email', e.target.value)} required placeholder="you@company.in" />
              </div>
              <div>
                <label className="label">Password *</label>
                <input type="password" className="input" value={form.password} onChange={(e) => update('password', e.target.value)} required placeholder="Min 6 characters" />
              </div>
              <div>
                <label className="label">Support Phone</label>
                <input className="input" value={form.support_phone} onChange={(e) => update('support_phone', e.target.value)} placeholder="+91 98XXXXXX10" />
              </div>
              <div>
                <label className="label">Legal / Business Name *</label>
                <input className="input" value={form.business_name} onChange={(e) => update('business_name', e.target.value)} required placeholder="Acme Digital LLP" />
              </div>
              <div>
                <label className="label">Business Type</label>
                <select className="input" value={form.business_type} onChange={(e) => update('business_type', e.target.value)}>
                  <option>Sole Proprietorship</option>
                  <option>LLP</option>
                  <option>Private Limited</option>
                  <option>Individual Creator</option>
                </select>
              </div>
              <div>
                <label className="label">Business Category (AUP Check)</label>
                <select className="input" value={form.category} onChange={(e) => update('category', e.target.value)}>
                  <option value="saas_digital_goods">SaaS / Digital Goods</option>
                  <option value="ecommerce_retail">E-Commerce / Retail</option>
                  <option value="education_coaching">Education / Courses</option>
                  <option value="services_agency">Agency / Services</option>
                </select>
              </div>
              <div>
                <label className="label">Website / App URL</label>
                <input className="input" value={form.website_url} onChange={(e) => update('website_url', e.target.value)} placeholder="https://yourbrand.in" />
              </div>
              <div>
                <label className="label">PAN (Encrypted)</label>
                <input className="input font-mono uppercase" value={form.pan} onChange={(e) => update('pan', e.target.value)} placeholder="ABCDE1234F" />
              </div>
              <div>
                <label className="label">GSTIN (Optional, Encrypted)</label>
                <input className="input font-mono uppercase" value={form.gst} onChange={(e) => update('gst', e.target.value)} placeholder="27ABCDE1234F1Z5" />
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={form.accepted_terms}
                onChange={(e) => update('accepted_terms', e.target.checked)}
                className="mt-0.5 accent-emerald-600"
              />
              <span>
                I accept the <Link to="/terms" className="text-[var(--brand)] font-semibold underline">Terms of Service</Link>,{' '}
                <Link to="/aup" className="text-[var(--brand)] font-semibold underline">Acceptable Use Policy</Link>, and{' '}
                <Link to="/privacy" className="text-[var(--brand)] font-semibold underline">Privacy / DPDP Processing Terms</Link>. I confirm all UPI accounts I add belong strictly to my own business.
              </span>
            </label>

            <button type="submit" disabled={loading} className="btn btn-primary w-full !py-3">
              {loading ? 'Submitting KYC-Lite Profile…' : 'Create Account & Enter Sandbox'}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} className="text-[var(--success)]" /> Versioned Consent Logged</span>
            <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} className="text-[var(--success)]" /> Firebase Auth Ready</span>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
