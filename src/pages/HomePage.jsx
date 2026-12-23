import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Globe, Wallet, Code2, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/Layouts.jsx';
import { Hero3DIllustration } from '../components/IconsAndLogo.jsx';
import { apiFetch } from '../lib/api.js';
import { formatINR } from '../lib/format.js';

export function HomePage() {
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    apiFetch('/api/plans')
      .then((res) => setPlans(res.plans || []))
      .catch(() => {});
  }, []);

  const steps = [
    {
      num: '1',
      icon: Globe,
      title: 'Register Your Website',
      desc: 'Sign up with Google or Email and enter your website name & URL.',
    },
    {
      num: '2',
      icon: Wallet,
      title: 'Add Your Own UPI ID',
      desc: 'Enter your Paytm / PhonePe / Bank UPI ID. Money goes straight to you.',
    },
    {
      num: '3',
      icon: Code2,
      title: 'Paste Code & Get Paid',
      desc: 'Copy your API Key & 1 short code snippet to show a live QR checkout.',
    },
  ];

  return (
    <PublicLayout>
      {/* Clean Minimal Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[var(--brand-soft)] text-[var(--brand)]">
            <ShieldCheck size={14} />
            Direct to Your UPI • 0% Commission
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[var(--text)]">
            Accept UPI payments
            <br />
            on your website
            <span className="text-[var(--brand)]">.</span>
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-muted)] max-w-md leading-relaxed">
            Register your website, add your own UPI ID, and start accepting payments directly into your bank account in minutes. Simple, safe, and zero fees per order.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/register" className="btn btn-primary !px-6 !py-3 !text-sm">
              Register Your Website
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn btn-secondary !px-5 !py-3 !text-sm">
              Sign In
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Hero3DIllustration />
        </div>
      </section>

      {/* Simple 3-Step Flow */}
      <section id="how-it-works" className="border-y border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
              How it works
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-2">
              Three simple steps — no complicated setup.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div key={s.num} className="card-3d p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                    <s.icon size={21} />
                  </div>
                  <span className="text-xs font-extrabold text-[var(--text-muted)]">STEP {s.num}</span>
                </div>
                <h3 className="text-base font-bold text-[var(--text)]">{s.title}</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Simple Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
            Simple flat pricing
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-2">
            Keep 100% of every customer payment. Pay only a small monthly fee.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const popular = plan.slug === 'growth';
            return (
              <div
                key={plan.id}
                className={`card-3d p-6 flex flex-col justify-between ${popular ? 'ring-2 ring-[var(--brand)]' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[var(--text)]">{plan.name}</h3>
                    {popular && (
                      <span className="badge bg-[var(--brand-soft)] text-[var(--brand)]">Popular</span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-[var(--text)]">{formatINR(plan.monthly_paise)}</span>
                    <span className="text-sm text-[var(--text-muted)]">/month</span>
                  </div>
                  <div className="text-xs font-semibold text-[var(--success)] mt-1">0% transaction fee</div>

                  <ul className="mt-5 space-y-2.5 text-sm text-[var(--text-muted)]">
                    {plan.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check size={15} className="text-[var(--brand)] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to="/register" className={`btn mt-6 w-full ${popular ? 'btn-primary' : 'btn-secondary'}`}>
                  Get Started
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
