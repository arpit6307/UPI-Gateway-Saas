import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { ToastBanner } from './components/UI.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { CheckoutPage } from './pages/CheckoutPage.jsx';
import { DocsPage } from './pages/DocsPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { ContactPage, LegalPage } from './pages/LegalAndContactPages.jsx';
import { InstallerPage } from './pages/InstallerPage.jsx';
import { WebsiteSetupPage } from './pages/WebsiteSetupPage.jsx';
import {
  MerchantDashboardPage,
  MerchantVerificationPage,
  MerchantOrdersPage,
  MerchantAccountsPage,
  MerchantWebhooksPage,
  MerchantBillingPage,
  MerchantSettingsPage,
} from './pages/MerchantPages.jsx';
import {
  AdminOverviewPage,
  AdminMerchantsPage,
  AdminOrdersPage,
  AdminAbuseFlagsPage,
  AdminAuditLogsPage,
  AdminSystemHealthPage,
  AdminMessagesPage,
  AdminStyleGuidePage,
} from './pages/AdminPages.jsx';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-muted)]">
        Loading SetuPay session…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/pay/:orderNo" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/aup" element={<LegalPage type="aup" />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/installer" element={<InstallerPage />} />

          {/* Merchant App */}
          <Route path="/dashboard" element={<ProtectedRoute><MerchantDashboardPage /></ProtectedRoute>} />
          <Route path="/dashboard/setup" element={<ProtectedRoute><WebsiteSetupPage /></ProtectedRoute>} />
          <Route path="/dashboard/verification" element={<ProtectedRoute><MerchantVerificationPage /></ProtectedRoute>} />
          <Route path="/dashboard/orders" element={<ProtectedRoute><MerchantOrdersPage /></ProtectedRoute>} />
          <Route path="/dashboard/accounts" element={<ProtectedRoute><MerchantAccountsPage /></ProtectedRoute>} />
          <Route path="/dashboard/webhooks" element={<ProtectedRoute><MerchantWebhooksPage /></ProtectedRoute>} />
          <Route path="/dashboard/billing" element={<ProtectedRoute><MerchantBillingPage /></ProtectedRoute>} />
          <Route path="/dashboard/settings" element={<ProtectedRoute><MerchantSettingsPage /></ProtectedRoute>} />

          {/* Admin Console */}
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminOverviewPage /></ProtectedRoute>} />
          <Route path="/admin/merchants" element={<ProtectedRoute adminOnly><AdminMerchantsPage /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute adminOnly><AdminOrdersPage /></ProtectedRoute>} />
          <Route path="/admin/abuse" element={<ProtectedRoute adminOnly><AdminAbuseFlagsPage /></ProtectedRoute>} />
          <Route path="/admin/audit" element={<ProtectedRoute adminOnly><AdminAuditLogsPage /></ProtectedRoute>} />
          <Route path="/admin/health" element={<ProtectedRoute adminOnly><AdminSystemHealthPage /></ProtectedRoute>} />
          <Route path="/admin/messages" element={<ProtectedRoute adminOnly><AdminMessagesPage /></ProtectedRoute>} />
          <Route path="/admin/style-guide" element={<ProtectedRoute adminOnly><AdminStyleGuidePage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastBanner />
      </BrowserRouter>
    </AppProvider>
  );
}
