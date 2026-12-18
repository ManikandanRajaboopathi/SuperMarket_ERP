import { loadStockMap, loadStockTransactions, saveStockMap, saveStockTransactions } from './purchaseService';
import { StockTransaction } from '../types/purchase';

export interface ExpiryBatch {
  id: string;
  productId: string;
  productName: string;
  batchNumber: string;
  purchaseInvoiceNumber: string;
  supplierName: string;
  mfgDate: string;
  expiryDate: string;
  quantity: number;
}

export interface StockTransferRecord {
  id: string;
  referenceNumber: string;
  sourceLocation: string;
  destinationLocation: string;
  productId: string;
  productName: string;
  quantity: number;
  date: string;
  status: 'Completed' | 'Pending';
}

const BATCHES_KEY = 'yaazhi_expiry_batches_v1';
const TRANSFERS_KEY = 'yaazhi_stock_transfers_v1';

export function loadExpiryBatches(): ExpiryBatch[] {
  try {
    const raw = localStorage.getItem(BATCHES_KEY);
    return raw ? (JSON.parse(raw) as ExpiryBatch[]) : [];
  } catch {
    return [];
  }
}

export function saveExpiryBatches(batches: ExpiryBatch[]): void {
  localStorage.setItem(BATCHES_KEY, JSON.stringify(batches));
}

export function loadStockTransfers(): StockTransferRecord[] {
  try {
    const raw = localStorage.getItem(TRANSFERS_KEY);
    return raw ? (JSON.parse(raw) as StockTransferRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveStockTransfers(transfers: StockTransferRecord[]): void {
  localStorage.setItem(TRANSFERS_KEY, JSON.stringify(transfers));
}

export function recordManualStockChange(params: {
  productId: string;
  productName: string;
  delta: number;
  type: StockTransaction['type'];
  referenceNumber: string;
}): { success: boolean; message?: string } {
  const stock = loadStockMap();
  const current = stock[params.productId] || 0;
  const updated = current + params.delta;

  if (updated < 0) {
    return {
      success: false,
      message: `Insufficient stock for ${params.productName} (Available: ${current}).`,
    };
  }

  stock[params.productId] = updated;
  saveStockMap(stock);

  const txs = loadStockTransactions();
  const newTx: StockTransaction = {
    id: `tx-${Date.now()}-${params.productId}`,
    productId: params.productId,
    productName: params.productName,
    type: params.type,
    quantityChange: params.delta,
    referenceNumber: params.referenceNumber,
    date: new Date().toISOString().slice(0, 10),
  };
  saveStockTransactions([newTx, ...txs]);

  return { success: true };
}
