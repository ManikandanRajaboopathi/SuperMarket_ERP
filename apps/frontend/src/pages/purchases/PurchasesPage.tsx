import { useEffect, useRef, useState } from 'react';
import { History, Plus, Truck } from 'lucide-react';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';
import {
  adjustStockForPurchase,
  adjustStockForReturn,
  generateSupplierCode,
  loadPurchaseReturns,
  loadPurchases,
  loadSupplierPayments,
  loadSuppliers,
  savePurchaseReturns,
  savePurchases,
  saveSupplierPayments,
  saveSuppliers,
} from '../../services/purchaseService';
import {
  PurchaseInvoice,
  PurchaseReturn,
  Supplier,
  SupplierPayment,
} from '../../types/purchase';
import { NewPurchaseTab } from './NewPurchaseTab';
import { PurchaseHistoryTab } from './PurchaseHistoryTab';
import { PurchaseReturnTab } from './PurchaseReturnTab';
import { SupplierFormModal } from './SupplierFormModal';
import { SupplierManagementTab } from './SupplierManagementTab';
import { SupplierPaymentsTab } from './SupplierPaymentsTab';

type PurchaseTab = 'new' | 'history' | 'suppliers' | 'returns' | 'payments';

interface PurchasesPageProps {
  defaultTab?: PurchaseTab;
}

export function PurchasesPage({ defaultTab = 'new' }: PurchasesPageProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => loadSuppliers());
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>(() => loadPurchases());
  const [returns, setReturns] = useState<PurchaseReturn[]>(() => loadPurchaseReturns());
  const [payments, setPayments] = useState<SupplierPayment[]>(() => loadSupplierPayments());
  const [activeTab, setActiveTab] = useState<PurchaseTab>(defaultTab);
  const [editingInvoice, setEditingInvoice] = useState<PurchaseInvoice | null>(null);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const tabRefs = useRef<Record<PurchaseTab, HTMLButtonElement | null>>({
    new: null,
    history: null,
    suppliers: null,
    returns: null,
    payments: null,
  });
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeTab]);

  useEffect(() => saveSuppliers(suppliers), [suppliers]);
  useEffect(() => savePurchases(purchases), [purchases]);
  useEffect(() => savePurchaseReturns(returns), [returns]);
  useEffect(() => saveSupplierPayments(payments), [payments]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const today = new Date().toISOString().slice(0, 10);
  const totalPurchasesAmt = purchases.reduce((s, p) => s + p.grandTotal, 0);
  const todaysPurchasesAmt = purchases
    .filter((p) => p.purchaseDate === today)
    .reduce((s, p) => s + p.grandTotal, 0);
  const pendingPaymentsAmt = suppliers.reduce((s, sup) => s + sup.outstandingAmount, 0);

  const handleConfirmPurchase = (invoice: PurchaseInvoice, isEdit: boolean) => {
    if (isEdit) {
      setPurchases((prev) => prev.map((p) => (p.id === invoice.id ? invoice : p)));
      setEditingInvoice(null);
      showToast(`Updated purchase invoice ${invoice.invoiceNumber}.`);
    } else {
      setPurchases((prev) => [invoice, ...prev]);
      adjustStockForPurchase(invoice);
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === invoice.supplierId
            ? {
                ...s,
                totalPurchase: s.totalPurchase + invoice.grandTotal,
                outstandingAmount: s.outstandingAmount + invoice.balanceAmount,
              }
            : s
        )
      );
      showToast(`Confirmed ${invoice.invoiceNumber} and updated central stock.`);
    }
    setShowPurchaseModal(false);
    setActiveTab('history');
  };

  const handleSaveReturn = (ret: PurchaseReturn) => {
    setReturns((prev) => [ret, ...prev]);
    adjustStockForReturn(ret);
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === ret.supplierId
          ? { ...s, outstandingAmount: Math.max(0, s.outstandingAmount - ret.totalReturnAmount) }
          : s
      )
    );
    showToast(`Saved return ${ret.returnNumber} and reduced stock.`);
  };

  const handleRecordPayment = (payment: SupplierPayment) => {
    setPayments((prev) => [payment, ...prev]);
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === payment.supplierId
          ? { ...s, outstandingAmount: Math.max(0, s.outstandingAmount - payment.amount) }
          : s
      )
    );
    showToast(`Recorded payment ${payment.receiptNumber} for ${payment.supplierName}.`);
  };

  return (
    <div className="container-fluid px-0">
      {notice && (
        <div className="alert alert-success py-2 small mb-3" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {notice}
        </div>
      )}

      {/* Top Header */}
      <div className="bis-card p-3 p-md-4 mb-3">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
          <div>
            <h1 className="h4 fw-bold mb-1" style={{ color: '#02311F' }}>
              Purchase &amp; Supplier Management
            </h1>
            <p className="text-secondary small mb-0">
              Manage store purchases, suppliers, returns, and payments.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <ActionTriggerButton
              label="Purchase History"
              icon={<History size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={() => setActiveTab('history')}
            />
            <ActionTriggerButton
              label="Add Supplier"
              icon={<Truck size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={() => {
                setEditingSupplier(null);
                setShowSupplierModal(true);
              }}
            />
            <ActionTriggerButton
              label="New Purchase"
              icon={<Plus size={15} strokeWidth={2} />}
              variant="primary"
              onTrigger={() => {
                setEditingInvoice(null);
                setShowPurchaseModal(true);
              }}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-xl-3">
          <div
            className="bis-card p-3 d-flex align-items-center gap-3 text-white border-0 position-relative overflow-hidden"
            style={{ background: 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)' }}
          >
            <span className="fs-2 lh-1">🛒</span>
            <div>
              <div className="text-white-50 small">Total Purchases</div>
              <div className="h5 fw-bold mb-0">₹{totalPurchasesAmt.toFixed(0)}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">📅</span>
            <div>
              <div className="text-secondary small">Today&apos;s Purchases</div>
              <div className="h5 fw-bold mb-0">₹{todaysPurchasesAmt.toFixed(0)}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">💳</span>
            <div>
              <div className="text-secondary small">Pending Payments</div>
              <div className="h5 fw-bold mb-0 text-danger">₹{pendingPaymentsAmt.toFixed(0)}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">🚚</span>
            <div>
              <div className="text-secondary small">Total Suppliers</div>
              <div className="h5 fw-bold mb-0">{suppliers.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mb-2">
        <div className="bis-segmented-tabs" role="tablist">
          <span
            className="bis-pill-indicator"
            style={{ width: pillStyle.width, transform: `translateX(${pillStyle.left}px)` }}
          />
          {(
            [
              { id: 'new', label: 'New Purchase', icon: 'bi-cart-plus-fill' },
              { id: 'history', label: 'Purchase History', icon: 'bi-clock-history' },
              { id: 'suppliers', label: 'Suppliers', icon: 'bi-truck' },
              { id: 'returns', label: 'Purchase Return', icon: 'bi-arrow-return-left' },
              { id: 'payments', label: 'Supplier Payments', icon: 'bi-cash-stack' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`bis-segmented-tab ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <i className={`bi ${t.icon} me-2`} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div key={activeTab} className="bis-tab-panel">
        {activeTab === 'new' && (
          <NewPurchaseTab
            suppliers={suppliers}
            existingPurchases={purchases}
            editingInvoice={editingInvoice}
            onCancelEdit={() => setEditingInvoice(null)}
            onConfirmPurchase={handleConfirmPurchase}
          />
        )}
        {activeTab === 'history' && (
          <PurchaseHistoryTab
            purchases={purchases}
            suppliers={suppliers}
            onEditPurchase={(inv) => {
              setEditingInvoice(inv);
              setActiveTab('new');
            }}
          />
        )}
        {activeTab === 'suppliers' && (
          <SupplierManagementTab
            suppliers={suppliers}
            purchases={purchases}
            payments={payments}
            onAddSupplier={() => {
              setEditingSupplier(null);
              setShowSupplierModal(true);
            }}
            onEditSupplier={(s) => {
              setEditingSupplier(s);
              setShowSupplierModal(true);
            }}
            onToggleActive={(s) => {
              setSuppliers((prev) =>
                prev.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x))
              );
              showToast(`Supplier "${s.name}" ${s.active ? 'deactivated' : 'activated'}.`);
            }}
          />
        )}
        {activeTab === 'returns' && (
          <PurchaseReturnTab
            purchases={purchases}
            returns={returns}
            onSaveReturn={handleSaveReturn}
          />
        )}
        {activeTab === 'payments' && (
          <SupplierPaymentsTab
            suppliers={suppliers}
            payments={payments}
            onRecordPayment={handleRecordPayment}
          />
        )}
      </div>

      {/* New Purchase Popup Modal */}
      {showPurchaseModal && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
                <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
                  {editingInvoice ? `Edit Purchase (${editingInvoice.invoiceNumber})` : 'New Purchase Entry'}
                </h5>
                <button
                  type="button"
                  onClick={() => {
                    setShowPurchaseModal(false);
                    setEditingInvoice(null);
                  }}
                  aria-label="Close"
                  className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
                >
                  <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
                </button>
              </div>
              <div className="modal-body" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
                <NewPurchaseTab
                  suppliers={suppliers}
                  existingPurchases={purchases}
                  editingInvoice={editingInvoice}
                  onCancelEdit={() => {
                    setShowPurchaseModal(false);
                    setEditingInvoice(null);
                  }}
                  onConfirmPurchase={handleConfirmPurchase}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <SupplierFormModal
        show={showSupplierModal}
        editingSupplier={editingSupplier}
        onClose={() => {
          setShowSupplierModal(false);
          setEditingSupplier(null);
        }}
        onSave={(data) => {
          if (editingSupplier) {
            setSuppliers((prev) =>
              prev.map((s) => (s.id === editingSupplier.id ? { ...s, ...data } : s))
            );
            showToast(`Updated supplier "${data.name}".`);
          } else {
            const newSup: Supplier = {
              ...data,
              id: `sup-${Date.now()}`,
              code: generateSupplierCode(suppliers),
              outstandingAmount: data.openingBalance,
              totalPurchase: 0,
              createdAt: new Date().toISOString(),
            };
            setSuppliers((prev) => [newSup, ...prev]);
            showToast(`Added supplier "${data.name}".`);
          }
          setShowSupplierModal(false);
          setEditingSupplier(null);
        }}
      />
    </div>
  );
}
