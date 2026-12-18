import { SalesReturnRecord } from '../types/salesReturn';
import { StockTransaction } from '../types/purchase';
import {
  loadStockMap,
  loadStockTransactions,
  saveStockMap,
  saveStockTransactions,
} from './purchaseService';

const SALES_RETURNS_KEY = 'yaazhi_sales_returns_v1';

const todayIso = new Date().toISOString();

const DEFAULT_SALES_RETURNS: SalesReturnRecord[] = [
  {
    id: 'RET-DEMO-1',
    returnNumber: 'RET-2026-0001',
    returnDate: todayIso,
    originalInvoiceId: 'INV-DEMO-1001',
    originalInvoiceNumber: 'INV-2026-0001',
    originalInvoiceDate: todayIso,
    customerId: 'cust-1',
    customerName: 'Karthik Raja',
    customerMobile: '9876543210',
    cashierName: 'Cashier 1',
    items: [
      {
        productId: 'prod-oil-1l',
        productName: 'Pure Sunflower Oil 1L',
        sku: 'YSS-OIL-006',
        barcode: '8901001000067',
        unit: 'Litre',
        originalQty: 2,
        previouslyReturnedQty: 0,
        returnQty: 1,
        originalSellingPrice: 165,
        originalDiscount: 5,
        gstRate: 5,
        taxType: 'Inclusive',
        taxAdjustment: 7.62,
        returnAmount: 160,
        reason: 'Damaged Product',
        condition: 'Damaged',
        notes: 'Seal slightly leaking',
      },
    ],
    totalReturnValue: 160,
    refundAmount: 160,
    refundMethod: 'Cash Refund',
    refundStatus: 'Completed',
    refundDate: todayIso.slice(0, 10),
    refundNotes: 'Refunded in cash at counter 1',
  },
];

export function loadSalesReturns(): SalesReturnRecord[] {
  try {
    const raw = localStorage.getItem(SALES_RETURNS_KEY);
    if (!raw) {
      localStorage.setItem(SALES_RETURNS_KEY, JSON.stringify(DEFAULT_SALES_RETURNS));
      return DEFAULT_SALES_RETURNS;
    }
    return JSON.parse(raw) as SalesReturnRecord[];
  } catch {
    return DEFAULT_SALES_RETURNS;
  }
}

export function saveSalesReturns(records: SalesReturnRecord[]): void {
  localStorage.setItem(SALES_RETURNS_KEY, JSON.stringify(records));
}

export function generateReturnNumber(existing: SalesReturnRecord[]): string {
  const year = new Date().getFullYear();
  const next = existing.length + 1;
  return `RET-${year}-${String(next).padStart(4, '0')}`;
}

export function getPreviouslyReturnedQty(
  returns: SalesReturnRecord[],
  invoiceNumber: string,
  productId: string,
): number {
  return returns
    .filter((r) => r.originalInvoiceNumber === invoiceNumber && r.refundStatus !== 'Rejected')
    .reduce((sum, r) => {
      const match = r.items.find((i) => i.productId === productId);
      return sum + (match ? match.returnQty : 0);
    }, 0);
}

export function confirmSalesReturnTransaction(
  record: SalesReturnRecord,
): { success: boolean; message?: string } {
  const existing = loadSalesReturns();
  if (existing.some((r) => r.returnNumber === record.returnNumber)) {
    return { success: false, message: `Duplicate return number ${record.returnNumber}.` };
  }

  const stockMap = loadStockMap();
  const txList = loadStockTransactions();
  const newTx: StockTransaction[] = [];

  for (const item of record.items) {
    if (item.returnQty <= 0) continue;
    const prevStock = stockMap[item.productId] ?? 0;

    // Only Good / Resalable goes back into sellable stock
    const isResalable = item.condition === 'Good / Resalable';
    const updatedStock = isResalable ? prevStock + item.returnQty : prevStock;
    if (isResalable) {
      stockMap[item.productId] = updatedStock;
    }

    newTx.push({
      id: `TX-RET-${Date.now()}-${item.productId}`,
      date: record.returnDate,
      productId: item.productId,
      productName: item.productName,
      type: (isResalable ? 'PURCHASE_IN' : 'PURCHASE_RETURN_OUT') as StockTransaction['type'],
      quantityChange: isResalable ? item.returnQty : 0,
      referenceNumber: record.returnNumber,
    });
  }

  saveStockMap(stockMap);
  saveStockTransactions([...newTx, ...txList]);
  saveSalesReturns([record, ...existing]);

  return { success: true };
}
