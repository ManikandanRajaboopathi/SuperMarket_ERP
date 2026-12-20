import { Customer, HeldBill, SalesInvoice, WALK_IN_ID } from '../types/billing';
import { Product } from '../types/product';
import { SalesReturnRecord } from '../types/salesReturn';
import { StockTransaction } from '../types/purchase';
import { saveCustomers, saveHeldBills, saveSales } from './billingService';
import { saveProducts } from './productService';
import { saveStockMap, saveStockTransactions } from './purchaseService';
import { saveSalesReturns } from './salesReturnService';

const PRODUCTS_KEY = 'yaazhi_products_v4';
const CUSTOMERS_KEY = 'yaazhi_customers_v1';
const SALES_KEY = 'yaazhi_sales_v1';
const HELD_KEY = 'yaazhi_held_bills_v1';
const SALES_RETURNS_KEY = 'yaazhi_sales_returns_v1';
const STOCK_KEY = 'yaazhi_stock_v1';
const STOCK_TX_KEY = 'yaazhi_stock_tx_v1';

// Occupied operational keys refuse a seed. Categories, supplier/purchase data, batches
// and transfers are never written by this helper.
const GUARDED_KEYS = [
  PRODUCTS_KEY,
  CUSTOMERS_KEY,
  SALES_KEY,
  HELD_KEY,
  SALES_RETURNS_KEY,
  STOCK_KEY,
  STOCK_TX_KEY,
];

export interface DemoDataset {
  products: Product[];
  stockMap: Record<string, number>;
  stockTransactions: StockTransaction[];
  customers: Customer[];
  sales: SalesInvoice[];
  heldBills: HeldBill[];
  salesReturns: SalesReturnRecord[];
}

// Vite replaces import.meta.env.DEV at build time (false in production). Outside Vite
// (test bundles) the access throws and is treated as non-development.
function isDevRuntime(): boolean {
  try {
    return import.meta.env.DEV === true;
  } catch {
    return false;
  }
}

function readKey(key: string): unknown {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function keyHasData(key: string): boolean {
  const value = readKey(key);
  if (value === null) return false;
  if (Array.isArray(value)) {
    if (key === CUSTOMERS_KEY) {
      // The canonical walk-in record alone is not user data.
      return value.some(
        (c: { id?: string }) => typeof c?.id === 'string' && c.id !== WALK_IN_ID,
      );
    }
    return value.length > 0;
  }
  if (value && typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

// Pure builder: every sale/return/held item resolves to a demo product and stock is
// derived from the movement ledger so StockBalance == Σ StockMovement holds.
export function buildDemoData(): DemoDataset {
  const today = new Date().toISOString();
  const todayDate = today.slice(0, 10);

  const products: Product[] = [
    {
      id: 'demo-toor-dal-1kg',
      name: 'Premium Toor Dal 1kg',
      sku: 'YSS-DEMO-001',
      barcode: '8901999000011',
      categoryId: 'cat-1',
      unit: 'Piece',
      purchasePrice: 140,
      sellingPrice: 165,
      mrp: 175,
      gstRate: 0,
      taxType: 'Inclusive',
      minStockLevel: 5,
      active: true,
      createdAt: today,
    },
    {
      id: 'demo-sunflower-oil-1l',
      name: 'Sunflower Oil 1L',
      sku: 'YSS-DEMO-002',
      barcode: '8901999000028',
      categoryId: 'cat-5',
      unit: 'Piece',
      purchasePrice: 130,
      sellingPrice: 150,
      mrp: 160,
      gstRate: 0,
      taxType: 'Inclusive',
      minStockLevel: 5,
      active: true,
      createdAt: today,
    },
    {
      id: 'demo-milk-500ml',
      name: 'Fresh Milk 500ml',
      sku: 'YSS-DEMO-003',
      barcode: '8901999000035',
      categoryId: 'cat-2',
      unit: 'Piece',
      purchasePrice: 26,
      sellingPrice: 30,
      mrp: 32,
      gstRate: 0,
      taxType: 'Inclusive',
      minStockLevel: 10,
      active: true,
      createdAt: today,
    },
    {
      id: 'demo-chai-250g',
      name: 'Masala Chai 250g',
      sku: 'YSS-DEMO-004',
      barcode: '8901999000042',
      categoryId: 'cat-2',
      unit: 'Piece',
      purchasePrice: 90,
      sellingPrice: 110,
      mrp: 120,
      gstRate: 0,
      taxType: 'Inclusive',
      minStockLevel: 5,
      active: true,
      createdAt: today,
    },
  ];

  const customers: Customer[] = [
    { id: WALK_IN_ID, name: 'Walk-in Customer', mobile: '-' },
    { id: 'cust-demo-1', name: 'Arun Kumar', mobile: '9876501111' },
    { id: 'cust-demo-2', name: 'Divya Sri', mobile: '9876502222' },
  ];

  const stockTransactions: StockTransaction[] = [
    { id: 'tx-demo-p1', productId: 'demo-toor-dal-1kg', productName: 'Premium Toor Dal 1kg', type: 'PURCHASE_IN', quantityChange: 20, referenceNumber: 'PUR-DEMO-1001', date: todayDate },
    { id: 'tx-demo-p2', productId: 'demo-sunflower-oil-1l', productName: 'Sunflower Oil 1L', type: 'PURCHASE_IN', quantityChange: 15, referenceNumber: 'PUR-DEMO-1001', date: todayDate },
    { id: 'tx-demo-p3', productId: 'demo-milk-500ml', productName: 'Fresh Milk 500ml', type: 'PURCHASE_IN', quantityChange: 24, referenceNumber: 'PUR-DEMO-1001', date: todayDate },
    { id: 'tx-demo-p4', productId: 'demo-chai-250g', productName: 'Masala Chai 250g', type: 'PURCHASE_IN', quantityChange: 10, referenceNumber: 'PUR-DEMO-1001', date: todayDate },
    { id: 'tx-demo-s1', productId: 'demo-toor-dal-1kg', productName: 'Premium Toor Dal 1kg', type: 'SALE_OUT', quantityChange: -2, referenceNumber: 'INV-DEMO-1001', date: todayDate },
    { id: 'tx-demo-s2', productId: 'demo-sunflower-oil-1l', productName: 'Sunflower Oil 1L', type: 'SALE_OUT', quantityChange: -1, referenceNumber: 'INV-DEMO-1002', date: todayDate },
    { id: 'tx-demo-s3', productId: 'demo-milk-500ml', productName: 'Fresh Milk 500ml', type: 'SALE_OUT', quantityChange: -2, referenceNumber: 'INV-DEMO-1002', date: todayDate },
    { id: 'tx-demo-r1', productId: 'demo-toor-dal-1kg', productName: 'Premium Toor Dal 1kg', type: 'SALE_RETURN_IN', quantityChange: 1, referenceNumber: 'RET-DEMO-1001', date: todayDate },
  ];

  const stockMap: Record<string, number> = {};
  for (const tx of stockTransactions) {
    stockMap[tx.productId] = (stockMap[tx.productId] || 0) + tx.quantityChange;
  }

  const sales: SalesInvoice[] = [
    {
      id: 'INV-DEMO-1001',
      invoiceNumber: 'INV-DEMO-1001',
      dateTime: today,
      customerId: 'cust-demo-1',
      customerName: 'Arun Kumar',
      customerMobile: '9876501111',
      cashierName: 'Cashier 1',
      items: [
        { productId: 'demo-toor-dal-1kg', productName: 'Premium Toor Dal 1kg', sku: 'YSS-DEMO-001', barcode: '8901999000011', unit: 'Piece', quantity: 2, sellingPrice: 165, discount: 0, gstRate: 0, taxType: 'Inclusive', taxAmount: 0, itemTotal: 330 },
      ],
      totalItems: 1,
      totalQuantity: 2,
      subtotal: 330,
      itemDiscount: 0,
      billDiscount: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      roundOff: 0,
      grandTotal: 330,
      paymentMethod: 'Cash',
      amountReceived: 500,
      changeAmount: 170,
      status: 'Completed',
    },
    {
      id: 'INV-DEMO-1002',
      invoiceNumber: 'INV-DEMO-1002',
      dateTime: today,
      customerId: WALK_IN_ID,
      customerName: 'Walk-in Customer',
      cashierName: 'Cashier 1',
      items: [
        { productId: 'demo-sunflower-oil-1l', productName: 'Sunflower Oil 1L', sku: 'YSS-DEMO-002', barcode: '8901999000028', unit: 'Piece', quantity: 1, sellingPrice: 150, discount: 0, gstRate: 0, taxType: 'Inclusive', taxAmount: 0, itemTotal: 150 },
        { productId: 'demo-milk-500ml', productName: 'Fresh Milk 500ml', sku: 'YSS-DEMO-003', barcode: '8901999000035', unit: 'Piece', quantity: 2, sellingPrice: 30, discount: 0, gstRate: 0, taxType: 'Inclusive', taxAmount: 0, itemTotal: 60 },
      ],
      totalItems: 2,
      totalQuantity: 3,
      subtotal: 210,
      itemDiscount: 0,
      billDiscount: 10,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      roundOff: 0,
      grandTotal: 200,
      paymentMethod: 'UPI',
      amountReceived: 200,
      changeAmount: 0,
      paymentReference: 'UPI-DEMO-2026',
      status: 'Completed',
    },
  ];

  const heldBills: HeldBill[] = [
    {
      id: 'HOLD-DEMO-1',
      holdNumber: 'HLD-DEMO-1',
      heldAt: today,
      reason: 'Customer picking up extra items',
      customerId: WALK_IN_ID,
      customerName: 'Walk-in Customer',
      items: [
        { productId: 'demo-chai-250g', productName: 'Masala Chai 250g', sku: 'YSS-DEMO-004', barcode: '8901999000042', unit: 'Piece', quantity: 2, sellingPrice: 110, discount: 0, gstRate: 0, taxType: 'Inclusive', taxAmount: 0, itemTotal: 220 },
      ],
      billDiscount: 0,
    },
  ];

  const salesReturns: SalesReturnRecord[] = [
    {
      id: 'RET-DEMO-1001',
      returnNumber: 'RET-DEMO-1001',
      returnDate: today,
      originalInvoiceId: 'INV-DEMO-1001',
      originalInvoiceNumber: 'INV-DEMO-1001',
      originalInvoiceDate: today,
      customerId: 'cust-demo-1',
      customerName: 'Arun Kumar',
      customerMobile: '9876501111',
      cashierName: 'Cashier 1',
      items: [
        { productId: 'demo-toor-dal-1kg', productName: 'Premium Toor Dal 1kg', sku: 'YSS-DEMO-001', barcode: '8901999000011', unit: 'Piece', originalQty: 2, previouslyReturnedQty: 0, returnQty: 1, originalSellingPrice: 165, originalDiscount: 0, gstRate: 0, taxType: 'Inclusive', taxAdjustment: 0, returnAmount: 165, reason: 'Customer Changed Mind', condition: 'Good / Resalable' },
      ],
      totalReturnValue: 165,
      refundAmount: 165,
      refundMethod: 'Cash Refund',
      refundStatus: 'Completed',
      refundDate: todayDate,
      refundNotes: 'Demo seed record',
    },
  ];

  return { products, stockMap, stockTransactions, customers, sales, heldBills, salesReturns };
}

export function installDemoData(): { success: boolean; message: string } {
  if (!isDevRuntime()) {
    return { success: false, message: 'Demo data is available only in development builds.' };
  }
  const occupied = GUARDED_KEYS.filter(keyHasData);
  if (occupied.length > 0) {
    return {
      success: false,
      message: `Refusing to seed: existing data in ${occupied.join(', ')}. Nothing was changed.`,
    };
  }

  const demo = buildDemoData();
  saveProducts(demo.products);
  saveStockTransactions(demo.stockTransactions);
  saveStockMap(demo.stockMap);
  saveCustomers(demo.customers);
  saveSales(demo.sales);
  saveHeldBills(demo.heldBills);
  saveSalesReturns(demo.salesReturns);

  return { success: true, message: 'Demo data installed (development only).' };
}
