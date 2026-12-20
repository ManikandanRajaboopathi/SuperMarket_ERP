import { SalesReturnRecord } from '../types/salesReturn';
import { StockTransaction } from '../types/purchase';
import {
  loadStockMap,
  loadStockTransactions,
  saveStockMap,
  saveStockTransactions,
} from './purchaseService';

const SALES_RETURNS_KEY = 'yaazhi_sales_returns_v1';

// Read-pure: absent key stays absent and never seeds demo returns; stored history is preserved.
export function loadSalesReturns(): SalesReturnRecord[] {
  try {
    const raw = localStorage.getItem(SALES_RETURNS_KEY);
    return raw ? (JSON.parse(raw) as SalesReturnRecord[]) : [];
  } catch {
    return [];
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
      type: isResalable ? 'SALE_RETURN_IN' : 'SALE_RETURN_DAMAGED',
      quantityChange: isResalable ? item.returnQty : 0,
      referenceNumber: record.returnNumber,
    });
  }

  saveStockMap(stockMap);
  saveStockTransactions([...newTx, ...txList]);
  saveSalesReturns([record, ...existing]);

  return { success: true };
}
