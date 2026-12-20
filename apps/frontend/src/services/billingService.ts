import { CartItem, Customer, HeldBill, SalesInvoice, WALK_IN_ID } from '../types/billing';
import { StockTransaction } from '../types/purchase';
import {
  loadStockMap,
  loadStockTransactions,
  saveStockMap,
  saveStockTransactions,
} from './purchaseService';

const CUSTOMERS_KEY = 'yaazhi_customers_v1';
const SALES_KEY = 'yaazhi_sales_v1';
const HELD_KEY = 'yaazhi_held_bills_v1';

// System record required by POS; kept in memory when storage is absent or empty.
export const WALK_IN_CUSTOMER: Customer = { id: WALK_IN_ID, name: 'Walk-in Customer', mobile: '-' };

// Loaders are read-pure: an absent key stays absent (never seeded from here) and an
// intentionally empty dataset stays empty. Existing stored records are never rewritten.
export function loadCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) return [WALK_IN_CUSTOMER];
    const list = JSON.parse(raw) as Customer[];
    if (!Array.isArray(list)) return [WALK_IN_CUSTOMER];
    return list.some((c) => c.id === WALK_IN_ID) ? list : [WALK_IN_CUSTOMER, ...list];
  } catch {
    return [WALK_IN_CUSTOMER];
  }
}

export function saveCustomers(customers: Customer[]): void {
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

export function loadSales(): SalesInvoice[] {
  try {
    const raw = localStorage.getItem(SALES_KEY);
    return raw ? (JSON.parse(raw) as SalesInvoice[]) : [];
  } catch {
    return [];
  }
}

export function saveSales(sales: SalesInvoice[]): void {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

export function loadHeldBills(): HeldBill[] {
  try {
    const raw = localStorage.getItem(HELD_KEY);
    return raw ? (JSON.parse(raw) as HeldBill[]) : [];
  } catch {
    return [];
  }
}

export function saveHeldBills(held: HeldBill[]): void {
  localStorage.setItem(HELD_KEY, JSON.stringify(held));
}

export function generateSalesInvoiceNumber(existing: SalesInvoice[]): string {
  return `INV-${existing.length + 1001}`;
}

// Prototype only: retain POS line taxes, discount the line totals, then round once to rupees.
export function calculateBill(items: CartItem[], discount: number, mode: HeldBill['discountType']) {
  const preDiscount = items.reduce((sum, item) => sum + item.itemTotal, 0);
  const maxDiscount = mode === 'percent' ? 100 : Number(preDiscount.toFixed(2));
  const valid = Number.isFinite(discount) && discount >= 0 && discount <= maxDiscount;
  const amount = mode === 'percent' ? preDiscount * discount / 100 : discount;
  const billDiscount = valid ? Number(amount.toFixed(2)) : 0;
  const raw = Math.max(0, preDiscount - billDiscount);
  const grandTotal = Math.round(raw);
  return {
    valid: valid && Number.isFinite(grandTotal),
    subtotal: Number(items.reduce((s, i) => s + i.quantity * i.sellingPrice, 0).toFixed(2)),
    itemDiscount: Number(items.reduce((s, i) => s + i.discount, 0).toFixed(2)),
    gstAmount: Number(items.reduce((s, i) => s + i.taxAmount, 0).toFixed(2)),
    billDiscount,
    grandTotal,
    roundOff: Number((grandTotal - raw).toFixed(2)),
    totalItems: items.length,
    totalQuantity: Number(items.reduce((s, i) => s + i.quantity, 0).toFixed(3)),
  };
}

export function validSaleQuantity(quantity: number, unit: string): boolean {
  if (!Number.isFinite(quantity) || quantity <= 0) return false;
  return ['Kg', 'Gram', 'Litre'].includes(unit)
    ? Number(quantity.toFixed(3)) === quantity
    : Number.isInteger(quantity);
}

export function completeSaleTransaction(invoice: SalesInvoice): {
  success: boolean;
  message?: string;
} {
  const stock = loadStockMap();
  if (!invoice.items.length) return { success: false, message: 'Cart is empty.' };
  for (const item of invoice.items) {
    if (!validSaleQuantity(item.quantity, item.unit)) {
      return { success: false, message: `Invalid quantity for ${item.productName}.` };
    }
    const avail = stock[item.productId] ?? 0;
    if (!Number.isFinite(avail) || item.quantity > avail) {
      return {
        success: false,
        message: `Insufficient stock for ${item.productName} (Available: ${avail}).`,
      };
    }
    // Validate subsequent lines against the remaining quantity before writing anything.
    stock[item.productId] = Number((avail - item.quantity).toFixed(3));
  }

  const txs = loadStockTransactions();
  const newTxs: StockTransaction[] = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const item of invoice.items) {
    newTxs.push({
      id: `tx-${Date.now()}-${item.productId}`,
      productId: item.productId,
      productName: item.productName,
      type: 'SALE_OUT',
      quantityChange: -item.quantity,
      referenceNumber: invoice.invoiceNumber,
      date: today,
    });
  }

  try {
    saveStockMap(stock);
  } catch {
    // A failed first setItem leaves storage unchanged. Later failures must propagate.
    return { success: false, message: 'Could not save stock. Check browser storage before retrying.' };
  }
  saveStockTransactions([...newTxs, ...txs]);

  const sales = loadSales();
  saveSales([invoice, ...sales]);

  return { success: true };
}
