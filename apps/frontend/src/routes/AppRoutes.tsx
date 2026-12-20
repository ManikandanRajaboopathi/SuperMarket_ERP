import type { ReactElement } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { InventoryPage } from '../pages/inventory/InventoryPage';
import { BillingPage } from '../pages/billing/BillingPage';
import { SalesPage } from '../pages/sales/SalesPage';
import { SalesReturnsPage } from '../pages/returns/SalesReturnsPage';
import { CustomersPage } from '../pages/customers/CustomersPage';
import { ProductsPage } from '../pages/products/ProductsPage';
import { PurchasesPage } from '../pages/purchases/PurchasesPage';
import { SuppliersPage } from '../pages/suppliers/SuppliersPage';
import { SettingsPage } from '../pages/settings/SettingsPage';
import { useFeatureConfig } from '../services/featureConfigService';

function RequirePosBilling({ children }: { children: ReactElement }) {
  const config = useFeatureConfig();
  if (!config.posBillingEnabled) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function FoundationHomePage() {
  return (
    <div className="container-fluid px-0">
      <div className="bis-card p-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <h1 className="h4 fw-bold mb-1">Billing &amp; Inventory Management System</h1>
            <p className="text-secondary mb-0">
              Project foundation initialized with React, TypeScript, Vite, Bootstrap 5.3, and React
              Router.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <Link to="/login" className="btn btn-primary btn-sm">
              Open Login Page
            </Link>
            <span className="badge text-bg-light border text-secondary px-3 py-2">
              v1.0.0 Foundation
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<FoundationHomePage />} />
        <Route path="billing" element={<RequirePosBilling><BillingPage /></RequirePosBilling>} />
        <Route path="sales" element={<SalesPage />} />
        <Route path="returns" element={<SalesReturnsPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/purchases" element={<PurchasesPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
