import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Globe,
  ReceiptIndianRupee,
  CreditCard,
  ShieldCheck,
  Users,
  AlertTriangle,
  Database,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Code2,
} from 'lucide-react';
import { SetuPayLogo } from './IconsAndLogo.jsx';
import { Avatar, InfoButton, ThemeToggle } from './UI.jsx';
import { findSectionGuide } from '../lib/sectionGuides.js';
import { useApp } from '../context/AppContext.jsx';

export function PublicLayout({ children }) {
  const { user } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <SetuPayLogo size={32} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <a href="/#how-it-works" className="text-[var(--text-muted)] hover:text-[var(--text)] transition">How it works</a>
            <a href="/#pricing" className="text-[var(--text-muted)] hover:text-[var(--text)] transition">Pricing</a>
            <Link to="/docs" className="text-[var(--text-muted)] hover:text-[var(--text)] transition">Integration Code</Link>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn btn-primary !py-2 !px-4 !text-sm">
                Open Dashboard
                <ArrowUpRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost !py-2 !px-3.5 !text-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary !py-2 !px-4 !text-sm">Register Website</Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="btn btn-secondary !p-2">
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-2">
            <Link to="/docs" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-medium text-[var(--text)]">Integration Code</Link>
            <div className="flex gap-2 pt-2">
              {user ? (
                <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)} className="btn btn-primary w-full">Open Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn btn-secondary flex-1">Log in</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="btn btn-primary flex-1">Register</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <SetuPayLogo size={24} />
            <span>• Direct-to-UPI payments. 0% commission.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/docs" className="hover:text-[var(--text)]">API Guide</Link>
            <Link to="/terms" className="hover:text-[var(--text)]">Terms</Link>
            <Link to="/privacy" className="hover:text-[var(--text)]">Privacy</Link>
            <Link to="/contact" className="hover:text-[var(--text)]">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Super clean 4-item navigation for merchants — zero clutter!
const merchantNav = [
  { to: '/dashboard', label: 'Home', icon: Home, end: true },
  { to: '/dashboard/setup', label: 'My Website & UPI', icon: Globe },
  { to: '/dashboard/orders', label: 'Payments', icon: ReceiptIndianRupee },
  { to: '/dashboard/billing', label: 'Plan & Bills', icon: CreditCard },
  { to: '/docs', label: 'Code & Guide', icon: Code2 },
];

const adminNav = [
  { to: '/admin', label: 'Overview', icon: ShieldCheck, end: true },
  { to: '/admin/merchants', label: 'Websites & KYC', icon: Users },
  { to: '/admin/orders', label: 'All Payments', icon: ReceiptIndianRupee },
  { to: '/admin/abuse', label: 'Risk Alerts', icon: AlertTriangle },
  { to: '/admin/health', label: 'Firebase Health', icon: Database },
];

export function DashboardLayout({ mode = 'merchant', title, subtitle, actions, children }) {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navItems = mode === 'admin' ? adminNav : merchantNav;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border)]">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <SetuPayLogo size={30} subtitle={mode === 'admin' ? 'Owner' : 'Direct UPI'} />
        </Link>
        <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden btn btn-ghost !p-1.5">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)] font-semibold'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                }`
              }
            >
              <Icon size={18} strokeWidth={2} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {user?.role === 'admin' && (
          <div className="pt-4 mt-4 border-t border-[var(--border)]">
            <Link
              to={mode === 'admin' ? '/dashboard' : '/admin'}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--info)] bg-[var(--info-soft)]"
            >
              <ShieldCheck size={15} />
              <span>{mode === 'admin' ? 'Merchant View' : 'Owner Admin Panel'}</span>
            </Link>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-[var(--border)]">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[var(--surface-2)]">
          <Avatar name={user?.name || 'SP'} size={34} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[var(--text)] truncate">{user?.name}</div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">{user?.email}</div>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-ghost !p-1.5" title="Log out">
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] bg-[var(--surface)] h-full border-r border-[var(--border)] z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden btn btn-secondary !p-2">
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text)] truncate">{title}</h1>
                <InfoButton title={title} guide={findSectionGuide(title)} />
              </div>
              {subtitle && <p className="text-xs text-[var(--text-muted)] truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            {actions}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
