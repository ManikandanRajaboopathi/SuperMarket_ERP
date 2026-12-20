import {
  PurchaseInvoice,
  PurchaseReturn,
  StockTransaction,
  Supplier,
  SupplierPayment,
} from '../types/purchase';

const SUPPLIERS_KEY = 'yaazhi_suppliers_v1';
const PURCHASES_KEY = 'yaazhi_purchases_v1';
const RETURNS_KEY = 'yaazhi_purchase_returns_v1';
const PAYMENTS_KEY = 'yaazhi_supplier_payments_v1';
const STOCK_KEY = 'yaazhi_stock_v1';
const STOCK_TX_KEY = 'yaazhi_stock_tx_v1';

// Read-pure: an absent supplier key stays absent and never seeds demo suppliers.
// Supplier payables and payments keep their existing logic; stored records are untouched.
export function loadSuppliers(): Supplier[] {
  try {
    const raw = localStorage.getItem(SUPPLIERS_KEY);
    return raw ? (JSON.parse(raw) as Supplier[]) : [];
  } catch {
    return [];
  }
}

export function saveSuppliers(suppliers: Supplier[]): void {
  localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
}

export function loadPurchases(): PurchaseInvoice[] {
  try {
    const raw = localStorage.getItem(PURCHASES_KEY);
    return raw ? (JSON.parse(raw) as PurchaseInvoice[]) : [];
  } catch {
    return [];
  }
}

export function savePurchases(purchases: PurchaseInvoice[]): void {
  localStorage.setItem(PURCHASES_KEY, JSON.stringify(purchases));
}

export function loadPurchaseReturns(): PurchaseReturn[] {
  try {
    const raw = localStorage.getItem(RETURNS_KEY);
    return raw ? (JSON.parse(raw) as PurchaseReturn[]) : [];
  } catch {
    return [];
  }
}

export function savePurchaseReturns(returns: PurchaseReturn[]): void {
  localStorage.setItem(RETURNS_KEY, JSON.stringify(returns));
}

export function loadSupplierPayments(): SupplierPayment[] {
  try {
    const raw = localStorage.getItem(PAYMENTS_KEY);
    return raw ? (JSON.parse(raw) as SupplierPayment[]) : [];
  } catch {
    return [];
  }
}

export function saveSupplierPayments(payments: SupplierPayment[]): void {
  localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
}

export function loadStockMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STOCK_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function saveStockMap(map: Record<string, number>): void {
  localStorage.setItem(STOCK_KEY, JSON.stringify(map));
}

export function loadStockTransactions(): StockTransaction[] {
  try {
    const raw = localStorage.getItem(STOCK_TX_KEY);
    return raw ? (JSON.parse(raw) as StockTransaction[]) : [];
  } catch {
    return [];
  }
}

export function saveStockTransactions(txs: StockTransaction[]): void {
  localStorage.setItem(STOCK_TX_KEY, JSON.stringify(txs));
}

export function generatePurchaseInvoiceNumber(existing: PurchaseInvoice[]): string {
  const nextNum = existing.length + 1001;
  return `PUR-${nextNum}`;
}

export function generateSupplierCode(existing: Supplier[]): string {
  const nextNum = String(existing.length + 1).padStart(3, '0');
  return `SUP-${nextNum}`;
}

export function adjustStockForPurchase(invoice: PurchaseInvoice): void {
  const stock = loadStockMap();
  const txs = loadStockTransactions();
  const newTxs: StockTransaction[] = [];

  for (const item of invoice.items) {
    stock[item.productId] = (stock[item.productId] || 0) + item.quantity;
    newTxs.push({
      id: `tx-${Date.now()}-${item.productId}`,
      productId: item.productId,
      productName: item.productName,
      type: 'PURCHASE_IN',
      quantityChange: item.quantity,
      referenceNumber: invoice.invoiceNumber,
      date: invoice.purchaseDate,
    });
  }

  saveStockMap(stock);
  saveStockTransactions([...newTxs, ...txs]);
}

export function adjustStockForReturn(ret: PurchaseReturn): void {
  const stock = loadStockMap();
  const txs = loadStockTransactions();
  const newTxs: StockTransaction[] = [];

  for (const item of ret.items) {
    stock[item.productId] = Math.max(0, (stock[item.productId] || 0) - item.returnQty);
    newTxs.push({
      id: `tx-${Date.now()}-${item.productId}`,
      productId: item.productId,
      productName: item.productName,
      type: 'PURCHASE_RETURN_OUT',
      quantityChange: -item.returnQty,
      referenceNumber: ret.returnNumber,
      date: ret.returnDate,
    });
  }

  saveStockMap(stock);
  saveStockTransactions([...newTxs, ...txs]);
}
