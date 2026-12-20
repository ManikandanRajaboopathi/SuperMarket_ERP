import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { loadCategories, loadProducts } from '../../services/productService';
import { loadStockMap } from '../../services/purchaseService';
import {
  calculateBill,
  completeSaleTransaction,
  generateSalesInvoiceNumber,
  loadCustomers,
  loadHeldBills,
  loadSales,
  saveCustomers,
  saveHeldBills,
} from '../../services/billingService';
import { CartItem, Customer, HeldBill, PosPaymentMethod, SalesInvoice, WALK_IN_ID } from '../../types/billing';
import {
  setActiveCheckoutActive,
  useFeatureConfig,
} from '../../services/featureConfigService';
import { PosBillingTab } from './PosBillingTab';
import { HeldBillsTab } from './HeldBillsTab';
import { SalesHistoryTab } from './SalesHistoryTab';
import { SalesSummaryTab } from './SalesSummaryTab';
import { PaymentModal } from './PaymentModal';
import { InvoiceModal } from './InvoiceModal';

type BillingTabKey = 'pos' | 'held' | 'history' | 'summary';

interface BillingPageProps {
  initialTab?: BillingTabKey;
}

const CART_KEY = 'yaazhi_pos_cart_v1';

export const BillingPage: React.FC<BillingPageProps> = ({ initialTab = 'pos' }) => {
  const [activeTab, setActiveTab] = useState<BillingTabKey>(initialTab);
  const config = useFeatureConfig();
  const [products, setProducts] = useState(() => loadProducts());
  const [categories] = useState(() => loadCategories());
  const [stockMap, setStockMap] = useState(loadStockMap);
  const [customers, setCustomers] = useState<Customer[]>(() => loadCustomers());
  const [sales, setSales] = useState<SalesInvoice[]>(() => loadSales());
  const [heldBills, setHeldBills] = useState<HeldBill[]>(() => loadHeldBills());

  // The active checkout survives navigation (sessionStorage) so leaving the page
  // never silently discards an unresolved cart, and Settings can block disabling POS.
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = sessionStorage.getItem(CART_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(WALK_IN_ID);
  const customerOptions = [
    { id: WALK_IN_ID, name: 'Walk-in Customer', mobile: '-' },
    ...customers.filter((c) => c.id.toLowerCase() !== WALK_IN_ID),
  ];
  const [billDiscount, setBillDiscount] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  // Single mounted POS only. Keep a completed or uncertain attempt locked.
  const checkoutLocked = useRef(true);
  const [activeInvoice, setActiveInvoice] = useState<SalesInvoice | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const refreshStock = () => setStockMap(loadStockMap());
    window.addEventListener('focus', refreshStock);
    window.addEventListener('storage', refreshStock);
    return () => {
      window.removeEventListener('focus', refreshStock);
      window.removeEventListener('storage', refreshStock);
    };
  }, []);

  useEffect(() => {
    setActiveCheckoutActive(cart.length > 0);
  }, [cart]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Storage unavailable — the cart stays in memory for this mount only.
    }
  }, [cart]);

  useEffect(() => {
    if (config.posBillingEnabled) return;
    if (activeTab === 'held') {
      setActiveTab(cart.length > 0 ? 'pos' : 'history');
    } else if (activeTab === 'pos' && cart.length === 0) {
      setActiveTab('history');
    }
  }, [config.posBillingEnabled, activeTab, cart.length]);

  const showToast = (type: 'success' | 'danger', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshData = () => {
    setProducts(loadProducts());
    setStockMap(loadStockMap());
    setSales(loadSales());
    setHeldBills(loadHeldBills());
  };

  const totals = calculateBill(cart, billDiscount, discountType);
  const { gstAmount, grandTotal } = totals;

  const handleAddCustomer = (newCust: Customer) => {
    const updated = [...customers, newCust];
    setCustomers(updated);
    saveCustomers(updated);
    setSelectedCustomerId(newCust.id);
    showToast('success', `Customer "${newCust.name}" added.`);
  };

  const handleHoldBill = (reason?: string) => {
    if (!cart.length || !totals.valid || showPaymentModal) return;
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const held: HeldBill = {
      id: `HOLD-${Date.now().toString().slice(-5)}`,
      holdNumber: `HLD-${Date.now().toString().slice(-4)}`,
      heldAt: new Date().toISOString(),
      customerId: selectedCustomerId,
      customerName: cust ? cust.name : 'Walk-in Customer',
      items: cart,
      billDiscount,
      discountType,
      reason,
    };
    const updated = [held, ...heldBills];
    setHeldBills(updated);
    saveHeldBills(updated);
    setCart([]);
    setBillDiscount(0);
    setDiscountType('fixed');
    setSelectedCustomerId(WALK_IN_ID);
    showToast('success', `Bill ${held.holdNumber} placed on hold (stock unchanged).`);
  };

  const handleResumeBill = (bill: HeldBill) => {
    setStockMap(loadStockMap());
    setCart(bill.items);
    setSelectedCustomerId(!bill.customerId || bill.customerId.toLowerCase() === WALK_IN_ID
      ? WALK_IN_ID : bill.customerId);
    setBillDiscount(bill.billDiscount ?? 0);
    setDiscountType(bill.discountType ?? 'fixed');
    const remaining = heldBills.filter((b) => b.id !== bill.id);
    setHeldBills(remaining);
    saveHeldBills(remaining);
    setActiveTab('pos');
    showToast('success', `Resumed held bill ${bill.holdNumber}.`);
  };

  const handleDeleteHeldBill = (id: string) => {
    const remaining = heldBills.filter((b) => b.id !== id);
    setHeldBills(remaining);
    saveHeldBills(remaining);
    showToast('success', `Deleted held bill ${id}.`);
  };

  const openPayment = () => {
    if (showPaymentModal || uncertain || !totals.valid || grandTotal <= 0 || !cart.length) return;
    checkoutLocked.current = false;
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = (payment: {
    paymentMethod: PosPaymentMethod;
    amountReceived: number;
    changeAmount: number;
    reference?: string;
  }) => {
    if (checkoutLocked.current || !showPaymentModal || !totals.valid || grandTotal <= 0 || !cart.length) return;
    checkoutLocked.current = true;
    flushSync(() => setProcessing(true));
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const invoice: SalesInvoice = {
      id: `INV-${Date.now()}`,
      invoiceNumber: generateSalesInvoiceNumber(sales),
      dateTime: new Date().toISOString(),
      cashierName: 'Cashier 1',
      customerId: cust?.id || WALK_IN_ID,
      customerName: cust?.name || 'Walk-in Customer',
      customerMobile: cust?.mobile,
      items: cart,
      totalItems: totals.totalItems,
      totalQuantity: totals.totalQuantity,
      subtotal: totals.subtotal,
      itemDiscount: totals.itemDiscount,
      billDiscount: totals.billDiscount,
      gstAmount,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      roundOff: totals.roundOff,
      grandTotal,
      paymentMethod: payment.paymentMethod,
      amountReceived: payment.amountReceived,
      changeAmount: payment.changeAmount,
      paymentReference: payment.reference,
      status: 'Completed',
    };

    try {
      const result = completeSaleTransaction(invoice);
      if (!result.success) {
        // Known rejection before any stock or invoice write.
        checkoutLocked.current = false;
        setStockMap(loadStockMap());
        showToast('danger', result.message || 'Failed to complete sale.');
        return;
      }
    } catch {
      // Separate localStorage writes can partially succeed. Never automatically retry.
      setUncertain(true);
      setShowPaymentModal(false);
      setStockMap(loadStockMap());
      return;
    } finally {
      setProcessing(false);
    }

    setShowPaymentModal(false);
    setCart([]);
    setBillDiscount(0);
    setDiscountType('fixed');
    setSelectedCustomerId(WALK_IN_ID);
    refreshData();
    setActiveInvoice(invoice);
    showToast('success', `Invoice ${invoice.invoiceNumber} completed & stock updated.`);
  };

  const checkoutBlocked = !config.posBillingEnabled && cart.length > 0;
  const posVisible = config.posBillingEnabled || cart.length > 0;

  const tabs: { key: BillingTabKey; label: string; icon: string }[] = [
    ...(posVisible
      ? [{ key: 'pos' as BillingTabKey, label: 'POS Billing', icon: 'bi-upc-scan' }]
      : []),
    ...(config.posBillingEnabled
      ? [
          {
            key: 'held' as BillingTabKey,
            label: `Held Bills (${heldBills.length})`,
            icon: 'bi-pause-circle',
          },
        ]
      : []),
    { key: 'history' as BillingTabKey, label: 'Sales History', icon: 'bi-receipt' },
    { key: 'summary' as BillingTabKey, label: 'Sales Summary', icon: 'bi-bar-chart-line' },
  ];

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
            POS Billing & Sales Management
          </h4>
          <small className="text-muted">
            Fast barcode billing, split payments, held bills & centralized stock deduction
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

      {uncertain && (
        <div role="alert" className="alert alert-danger">
          Checkout may be partially saved. Do not retry. Reconcile stock, movements and invoices before continuing.
        </div>
      )}
      {checkoutBlocked && (
        <div role="alert" className="alert alert-warning">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          POS billing has been disabled in Settings. This active checkout is preserved — hold (F4)
          or clear (F8) the cart to resolve it. New sales are blocked until it is resolved.
        </div>
      )}
      {activeTab === 'pos' && !uncertain && (
        <PosBillingTab
          products={products}
          categories={categories}
          stockMap={stockMap}
          customers={customerOptions}
          cart={cart}
          setCart={setCart}
          selectedCustomerId={selectedCustomerId}
          setSelectedCustomerId={setSelectedCustomerId}
          billDiscount={billDiscount}
          discountType={discountType}
          setDiscountType={setDiscountType}
          totals={totals}
          paymentOpen={showPaymentModal}
          setBillDiscount={setBillDiscount}
          onAddCustomer={handleAddCustomer}
          onHoldBill={handleHoldBill}
          onProceedPayment={openPayment}
          barcodeRequired={config.barcodeRequired}
          checkoutBlocked={checkoutBlocked}
        />
      )}

      {activeTab === 'held' && (
        <HeldBillsTab
          heldBills={heldBills}
          onResumeBill={handleResumeBill}
          onDeleteHeldBill={handleDeleteHeldBill}
        />
      )}

      {activeTab === 'history' && (
        <SalesHistoryTab sales={sales} onViewInvoice={(inv) => setActiveInvoice(inv)} />
      )}

      {activeTab === 'summary' && (
        <SalesSummaryTab sales={sales} onViewInvoice={(inv) => setActiveInvoice(inv)} />
      )}

      <PaymentModal
        processing={processing}
        show={showPaymentModal}
        grandTotal={grandTotal}
        discountTotal={totals.itemDiscount + totals.billDiscount}
        gstAmount={gstAmount}
        onClose={() => {
          if (processing) return;
          checkoutLocked.current = true;
          setShowPaymentModal(false);
        }}
        onConfirm={handleConfirmPayment}
      />

      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
