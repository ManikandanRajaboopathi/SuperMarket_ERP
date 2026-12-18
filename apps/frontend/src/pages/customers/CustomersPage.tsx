import React, { useState } from 'react';
import { loadSales } from '../../services/billingService';
import { loadSalesReturns } from '../../services/salesReturnService';
import {
  loadCustomerPayments,
  loadCustomerProfiles,
  saveCustomerPayments,
  saveCustomerProfiles,
} from '../../services/customerService';
import { CustomerPaymentRecord, CustomerProfile } from '../../types/customer';
import { CustomerDashboardTab } from './CustomerDashboardTab';
import { CustomerListTab } from './CustomerListTab';
import { CustomerReportsTab } from './CustomerReportsTab';
import { CustomerFormModal } from './CustomerFormModal';
import { CustomerProfileModal } from './CustomerProfileModal';
import { CustomerImportModal } from './CustomerImportModal';

type CustomerTabKey = 'dashboard' | 'list' | 'reports';

export const CustomersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CustomerTabKey>('dashboard');
  const [customers, setCustomers] = useState<CustomerProfile[]>(() => loadCustomerProfiles());
  const [payments, setPayments] = useState<CustomerPaymentRecord[]>(() => loadCustomerPayments());
  const [sales] = useState(() => loadSales());
  const [returns] = useState(() => loadSalesReturns());

  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerProfile | null>(null);
  const [profileCustomer, setProfileCustomer] = useState<CustomerProfile | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveCustomer = (cust: CustomerProfile) => {
    const exists = customers.some((c) => c.id === cust.id);
    const updated = exists
      ? customers.map((c) => (c.id === cust.id ? cust : c))
      : [...customers, cust];
    setCustomers(updated);
    saveCustomerProfiles(updated);
    setShowForm(false);
    setEditingCustomer(null);
    notify(`Customer "${cust.name}" saved.`);
  };

  const handleToggleStatus = (cust: CustomerProfile) => {
    const nextStatus: CustomerProfile['status'] =
      cust.status === 'Inactive' ? 'Active' : 'Inactive';
    const updated = customers.map((c) =>
      c.id === cust.id ? { ...c, status: nextStatus } : c,
    );
    setCustomers(updated);
    saveCustomerProfiles(updated);
    notify(`Customer "${cust.name}" marked ${nextStatus}.`);
  };

  const handleRecordPayment = (payment: CustomerPaymentRecord) => {
    const updatedPayments = [payment, ...payments];
    setPayments(updatedPayments);
    saveCustomerPayments(updatedPayments);

    const updatedCustomers = customers.map((c) =>
      c.id === payment.customerId
        ? { ...c, openingBalance: Math.max(0, (c.openingBalance || 0) - payment.amount) }
        : c,
    );
    setCustomers(updatedCustomers);
    saveCustomerProfiles(updatedCustomers);
    if (profileCustomer?.id === payment.customerId) {
      setProfileCustomer(
        updatedCustomers.find((c) => c.id === payment.customerId) || null,
      );
    }
    notify(`Payment of ₹${payment.amount.toFixed(2)} recorded.`);
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Name', 'Mobile', 'Email', 'City', 'Outstanding', 'Status'];
    const rows = customers.map((c) => [
      c.id,
      `"${c.name}"`,
      c.mobile,
      c.email || '',
      c.city || '',
      (c.openingBalance || 0).toFixed(2),
      c.status || 'Active',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaazhi-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { key: CustomerTabKey; label: string; icon: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
    { key: 'list', label: `Customer List (${customers.length})`, icon: 'bi-people' },
    { key: 'reports', label: 'Reports', icon: 'bi-bar-chart' },
  ];

  const activeIndex = tabs.findIndex((t) => t.key === activeTab);

  return (
    <div className="container-fluid px-2 px-md-3 py-3">
      {toast && (
        <div
          className="alert alert-success shadow-sm position-fixed top-0 end-0 m-3"
          style={{ zIndex: 2000 }}
        >
          {toast}
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#02311F' }}>
            Customer Management
          </h4>
          <small className="text-muted">
            Manage store customers, purchase history, outstanding balances & POS integration
          </small>
        </div>

        <div
          className="bis-segmented-tabs"
          style={{ '--tab-count': tabs.length, '--active-index': activeIndex } as React.CSSProperties}
        >
          <div className="bis-pill-indicator" />
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`bis-segmented-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <i className={`bi ${tab.icon} me-1`} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <CustomerDashboardTab
          customers={customers}
          sales={sales}
          payments={payments}
          onAddCustomer={() => {
            setEditingCustomer(null);
            setShowForm(true);
          }}
          onImportCustomers={() => setShowImport(true)}
          onExportCustomers={handleExportCsv}
          onViewReports={() => setActiveTab('reports')}
          onViewProfile={(c) => setProfileCustomer(c)}
        />
      )}

      {activeTab === 'list' && (
        <CustomerListTab
          customers={customers}
          sales={sales}
          onViewProfile={(c) => setProfileCustomer(c)}
          onEditCustomer={(c) => {
            setEditingCustomer(c);
            setShowForm(true);
          }}
          onToggleStatus={handleToggleStatus}
        />
      )}

      {activeTab === 'reports' && (
        <CustomerReportsTab customers={customers} sales={sales} />
      )}

      <CustomerFormModal
        show={showForm}
        editingCustomer={editingCustomer}
        existingCustomers={customers}
        onClose={() => {
          setShowForm(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
      />

      <CustomerProfileModal
        customer={profileCustomer}
        sales={sales}
        returns={returns}
        payments={payments}
        onClose={() => setProfileCustomer(null)}
        onRecordPayment={handleRecordPayment}
      />

      <CustomerImportModal
        show={showImport}
        existingCustomers={customers}
        onClose={() => setShowImport(false)}
        onImport={(newList) => {
          const updated = [...customers, ...newList];
          setCustomers(updated);
          saveCustomerProfiles(updated);
          notify(`Imported ${newList.length} customers.`);
        }}
      />
    </div>
  );
};
