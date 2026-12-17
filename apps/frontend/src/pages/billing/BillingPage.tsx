import React, { useEffect, useState } from 'react';
import { loadCategories, loadProducts } from '../../services/productService';
import {
  completeSaleTransaction,
  generateSalesInvoiceNumber,
  loadCustomers,
  loadHeldBills,
  loadSales,
  saveCustomers,
  saveHeldBills,
} from '../../services/billingService';
import { CartItem, Customer, HeldBill, SalesInvoice } from '../../types/billing';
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

function readStockMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem('yaazhi_inventory_stock_v1');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const BillingPage: React.FC<BillingPageProps> = ({ initialTab = 'pos' }) => {
  const [activeTab, setActiveTab] = useState<BillingTabKey>(initialTab);
  const [products, setProducts] = useState(() => loadProducts());
  const [categories] = useState(() => loadCategories());
  const [stockMap, setStockMap] = useState<Record<string, number>>(() => readStockMap());
  const [customers, setCustomers] = useState<Customer[]>(() => loadCustomers());
  const [sales, setSales] = useState<SalesInvoice[]>(() => loadSales());
  const [heldBills, setHeldBills] = useState<HeldBill[]>(() => loadHeldBills());

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('CUST-WALKIN');
  const [billDiscount, setBillDiscount] = useState<number>(0);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<SalesInvoice | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const showToast = (type: 'success' | 'danger', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshData = () => {
    setProducts(loadProducts());
    setStockMap(readStockMap());
    setSales(loadSales());
    setHeldBills(loadHeldBills());
  };

  // Totals for PaymentModal
  const subtotal = cart.reduce((s, i) => s + i.sellingPrice * i.quantity, 0);
  const itemDiscountTotal = cart.reduce((s, i) => s + i.discount, 0);
  const afterItemDiscount = Math.max(0, subtotal - itemDiscountTotal);
  const billDiscountAmount = Math.min(afterItemDiscount, Math.max(0, billDiscount));
  const gstAmount = cart.reduce((s, i) => s + i.taxAmount, 0);
  const exclusiveGst = cart
    .filter((i) => i.taxType === 'Exclusive')
    .reduce((s, i) => s + i.taxAmount, 0);
  const rawGrandTotal = Math.max(0, afterItemDiscount - billDiscountAmount + exclusiveGst);
  const grandTotal = Math.round(rawGrandTotal);
  const roundOff = grandTotal - rawGrandTotal;
  const totalDiscount = itemDiscountTotal + billDiscountAmount;

  const handleAddCustomer = (newCust: Customer) => {
    const updated = [...customers, newCust];
    setCustomers(updated);
    saveCustomers(updated);
    setSelectedCustomerId(newCust.id);
    showToast('success', `Customer "${newCust.name}" added.`);
  };

  const handleHoldBill = (reason?: string) => {
    if (cart.length === 0) return;
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const held: HeldBill = {
      id: `HOLD-${Date.now().toString().slice(-5)}`,
      holdNumber: `HLD-${Date.now().toString().slice(-4)}`,
      heldAt: new Date().toISOString(),
      customerId: selectedCustomerId,
      customerName: cust ? cust.name : 'Walk-in Customer',
      items: cart,
      billDiscount,
      reason,
    };
    const updated = [held, ...heldBills];
    setHeldBills(updated);
    saveHeldBills(updated);
    setCart([]);
    setBillDiscount(0);
    setSelectedCustomerId('CUST-WALKIN');
    showToast('success', `Bill ${held.holdNumber} placed on hold (stock unchanged).`);
  };

  const handleResumeBill = (bill: HeldBill) => {
    setCart(bill.items);
    setSelectedCustomerId(bill.customerId || 'CUST-WALKIN');
    setBillDiscount(bill.billDiscount || 0);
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

  const handleConfirmPayment = (payment: {
    paymentMethod: string;
    amountReceived: number;
    changeAmount: number;
    reference?: string;
  }) => {
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const invoice: SalesInvoice = {
      id: `INV-${Date.now()}`,
      invoiceNumber: generateSalesInvoiceNumber(sales),
      dateTime: new Date().toISOString(),
      cashierName: 'Cashier 1',
      customerId: cust?.id || 'CUST-WALKIN',
      customerName: cust?.name || 'Walk-in Customer',
      customerMobile: cust?.mobile,
      items: cart,
      totalItems: cart.length,
      totalQuantity: cart.reduce((s, i) => s + i.quantity, 0),
      subtotal,
      itemDiscount: itemDiscountTotal,
      billDiscount: billDiscountAmount,
      gstAmount,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      roundOff,
      grandTotal,
      paymentMethod: payment.paymentMethod,
      amountReceived: payment.amountReceived,
      changeAmount: payment.changeAmount,
      paymentReference: payment.reference,
      status: 'Completed',
    };

    const result = completeSaleTransaction(invoice);
    if (!result.success) {
      showToast('danger', result.message || 'Failed to complete sale.');
      return;
    }

    setShowPaymentModal(false);
    setCart([]);
    setBillDiscount(0);
    setSelectedCustomerId('CUST-WALKIN');
    refreshData();
    setActiveInvoice(invoice);
    showToast('success', `Invoice ${invoice.invoiceNumber} completed & stock updated.`);
  };

  const tabs: { key: BillingTabKey; label: string; icon: string }[] = [
    { key: 'pos', label: 'POS Billing', icon: 'bi-upc-scan' },
    { key: 'held', label: `Held Bills (${heldBills.length})`, icon: 'bi-pause-circle' },
    { key: 'history', label: 'Sales History', icon: 'bi-receipt' },
    { key: 'summary', label: 'Sales Summary', icon: 'bi-bar-chart-line' },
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

      {activeTab === 'pos' && (
        <PosBillingTab
          products={products}
          categories={categories}
          stockMap={stockMap}
          customers={customers}
          cart={cart}
          setCart={setCart}
          selectedCustomerId={selectedCustomerId}
          setSelectedCustomerId={setSelectedCustomerId}
          billDiscount={billDiscount}
          setBillDiscount={setBillDiscount}
          onAddCustomer={handleAddCustomer}
          onHoldBill={handleHoldBill}
          onProceedPayment={() => setShowPaymentModal(true)}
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
        show={showPaymentModal}
        grandTotal={grandTotal}
        discountTotal={totalDiscount}
        gstAmount={gstAmount}
        onClose={() => setShowPaymentModal(false)}
        onConfirm={handleConfirmPayment}
      />

      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
