import React, { useEffect, useState } from 'react';
import { loadProducts } from '../../services/productService';
import { loadSales } from '../../services/billingService';
import {
  confirmSalesReturnTransaction,
  loadSalesReturns,
} from '../../services/salesReturnService';
import { useFeatureConfig } from '../../services/featureConfigService';
import { SalesReturnRecord } from '../../types/salesReturn';
import { SalesInvoice } from '../../types/billing';
import { ReturnDashboardTab } from './ReturnDashboardTab';
import { CreateReturnTab } from './CreateReturnTab';
import { ReturnHistoryTab } from './ReturnHistoryTab';
import { ExchangeTab } from './ExchangeTab';
import { ReturnReceiptModal } from './ReturnReceiptModal';

type ReturnTabKey = 'dashboard' | 'create' | 'history' | 'exchange';

export const SalesReturnsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReturnTabKey>('dashboard');
  const config = useFeatureConfig();
  const [returns, setReturns] = useState<SalesReturnRecord[]>(() => loadSalesReturns());
  const [sales, setSales] = useState<SalesInvoice[]>(() => loadSales());
  const [products] = useState(() => loadProducts());
  const [activeReceipt, setActiveReceipt] = useState<SalesReturnRecord | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);

  const showToast = (type: 'success' | 'danger', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshAll = () => {
    setReturns(loadSalesReturns());
    setSales(loadSales());
  };

  const handleConfirmReturn = (record: SalesReturnRecord) => {
    const res = confirmSalesReturnTransaction(record);
    if (!res.success) {
      showToast('danger', res.message || 'Failed to confirm sales return.');
      return;
    }
    refreshAll();
    setActiveReceipt(record);
    setActiveTab('history');
    showToast('success', `Sales Return ${record.returnNumber} confirmed & inventory updated.`);
  };

  const handleExchangeComplete = (record: SalesReturnRecord, newInvoice: SalesInvoice) => {
    const res = confirmSalesReturnTransaction(record);
    if (!res.success) {
      showToast('danger', res.message || 'Exchange return failed.');
      return;
    }
    refreshAll();
    setActiveReceipt(record);
    setActiveTab('history');
    showToast(
      'success',
      `Exchange completed: Return ${record.returnNumber} & Invoice ${newInvoice.invoiceNumber}.`,
    );
  };

  const allTabs: { key: ReturnTabKey; label: string; icon: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
    { key: 'create', label: 'Create Return', icon: 'bi-plus-circle' },
    { key: 'history', label: 'Return History', icon: 'bi-clock-history' },
    { key: 'exchange', label: 'Exchange', icon: 'bi-arrow-left-right' },
  ];
  const tabs = config.posBillingEnabled
    ? allTabs
    : allTabs.filter((t) => t.key !== 'create' && t.key !== 'exchange');

  useEffect(() => {
    if (!config.posBillingEnabled && (activeTab === 'create' || activeTab === 'exchange')) {
      setActiveTab('dashboard');
    }
  }, [config.posBillingEnabled, activeTab]);

  const activeIndex = tabs.findIndex((t) => t.key === activeTab);

  return (
    <div className="container-fluid px-2 px-md-3 py-3">
      {toast && (
        <div
          className={`alert alert-${toast.type} shadow-sm position-fixed top-0 end-0 m-3`}
          style={{ zIndex: 2000, minWidth: '280px' }}
        >
          {toast.text}
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#02311F' }}>
            Sales Return & Refund Management
          </h4>
          <small className="text-muted">
            Process customer returns, condition-based stock updates, refunds & exchanges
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
        <ReturnDashboardTab
          returns={returns}
          onCreateReturn={() => setActiveTab('create')}
          onViewHistory={() => setActiveTab('history')}
          onViewReceipt={(r) => setActiveReceipt(r)}
          canCreate={config.posBillingEnabled}
        />
      )}

      {activeTab === 'create' && (
        <CreateReturnTab
          sales={sales}
          returns={returns}
          onConfirmReturn={handleConfirmReturn}
        />
      )}

      {activeTab === 'history' && (
        <ReturnHistoryTab
          returns={returns}
          onViewReceipt={(r) => setActiveReceipt(r)}
        />
      )}

      {activeTab === 'exchange' && (
        <ExchangeTab
          sales={sales}
          products={products}
          returns={returns}
          onExchangeComplete={handleExchangeComplete}
        />
      )}

      <ReturnReceiptModal record={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
};
