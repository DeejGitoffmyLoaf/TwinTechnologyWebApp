/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { AppDataProvider } from './context/AppDataContext';
import { LandingPage } from './pages/LandingPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { RequestJobPage } from './pages/RequestJobPage';
import { PortalPage } from './pages/PortalPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminOrdersPage } from './pages/AdminOrdersPage';
import { AdminOrderDetailPage } from './pages/AdminOrderDetailPage';
import { FieldOpsPage } from './pages/FieldOpsPage';
import { AdminClientsPage } from './pages/AdminClientsPage';
import { AdminClientDetailPage } from './pages/AdminClientDetailPage';
import { AdminReviewsPage } from './pages/AdminReviewsPage';
import { AdminRetainersPage } from './pages/AdminRetainersPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';

export default function App() {
  const [gmpQuotaBanner, setGmpQuotaBanner] = useState(false);

  useEffect(() => {
    const onQuota = () => setGmpQuotaBanner(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppDataProvider>
          {gmpQuotaBanner && (
            <div
              role="alert"
              className="sticky top-0 z-[60] bg-amber-950/95 border-b border-amber-500/40 text-amber-100 px-4 py-2.5 text-xs flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  The shared Google Maps Platform demo quota has been reached. To restore interactive
                  maps, supply a billing-enabled Maps API key via{' '}
                  <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGmpQuotaBanner(false)}
                aria-label="Dismiss maps quota notice"
                className="text-amber-300 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <BrowserRouter>
            <Routes>
              {/* Public Website & Lead Engine */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/reviews" element={<ReviewsPage />} />
              <Route path="/request-job" element={<RequestJobPage />} />

              {/* Magic-Link Client Portal */}
              <Route path="/portal/:token" element={<PortalPage />} />

              {/* Admin Command Center, CRM, Reviews & Field Ops */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/orders" element={<AdminOrdersPage />} />
              <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="/admin/orders/:id/field" element={<FieldOpsPage />} />
              <Route path="/admin/clients" element={<AdminClientsPage />} />
              <Route path="/admin/clients/:id" element={<AdminClientDetailPage />} />
              <Route path="/admin/reviews" element={<AdminReviewsPage />} />
              <Route path="/admin/retainers" element={<AdminRetainersPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AppDataProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
