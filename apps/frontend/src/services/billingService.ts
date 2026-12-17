import { Customer, HeldBill, SalesInvoice } from '../types/billing';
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

const DEFAULT_CUSTOMERS: Customer[] = [
  { id: 'cust-walkin', name: 'Walk-in Customer', mobile: '-' },
  { id: 'cust-1', name: 'Karthik Raja', mobile: '9876543210' },
  { id: 'cust-2', name: 'Priya Dharshini', mobile: '9840123456', gstin: '33AABCP1234F1Z5' },
  { id: 'cust-3', name: 'Senthil Kumar', mobile: '9789011223' },
];

const todayIso = new Date().toISOString();

const DEFAULT_SALES: SalesInvoice[] = [
  {
    id: 'INV-DEMO-1001',
    invoiceNumber: 'INV-2026-0001',
    dateTime: todayIso,
    customerId: 'cust-1',
    customerName: 'Karthik Raja',
    customerMobile: '9876543210',
    cashierName: 'Cashier 1',
    items: [
      {
        productId: 'prod-rice-5kg',
        productName: 'Ponni Boiled Rice 5kg',
        sku: 'YSS-RIC-001',
        barcode: '8901001000012',
        unit: 'Kg',
        quantity: 1,
        sellingPrice: 325,
        discount: 0,
        gstRate: 5,
        taxType: 'Inclusive',
        taxAmount: 15.48,
        itemTotal: 325,
      },
      {
        productId: 'prod-oil-1l',
        productName: 'Pure Sunflower Oil 1L',
        sku: 'YSS-OIL-006',
        barcode: '8901001000067',
        unit: 'Litre',
        quantity: 2,
        sellingPrice: 165,
        discount: 10,
        gstRate: 5,
        taxType: 'Inclusive',
        taxAmount: 15.24,
        itemTotal: 320,
      },
    ],
    totalItems: 2,
    totalQuantity: 3,
    subtotal: 655,
    itemDiscount: 10,
    billDiscount: 0,
    gstAmount: 30.72,
    cgst: 15.36,
    sgst: 15.36,
    roundOff: 0,
    grandTotal: 645,
    paymentMethod: 'UPI',
    amountReceived: 645,
    changeAmount: 0,
    paymentReference: 'UPI-849201948',
    status: 'Completed',
  },
  {
    id: 'INV-DEMO-1002',
    invoiceNumber: 'INV-2026-0002',
    dateTime: todayIso,
    customerId: 'cust-walkin',
    customerName: 'Walk-in Customer',
    cashierName: 'Cashier 1',
    items: [
      {
        productId: 'prod-milk-1l',
        productName: 'Fresh Full Cream Milk 1L',
        sku: 'YSS-MLK-003',
        barcode: '8901001000036',
        unit: 'Litre',
        quantity: 2,
        sellingPrice: 65,
        discount: 0,
        gstRate: 0,
        taxType: 'Inclusive',
        taxAmount: 0,
        itemTotal: 130,
      },
      {
        productId: 'prod-biscuit-200g',
        productName: 'Butter Cream Biscuits 200g',
        sku: 'YSS-BSC-004',
        barcode: '8901001000043',
        unit: 'Packet',
        quantity: 3,
        sellingPrice: 32,
        discount: 0,
        gstRate: 18,
        taxType: 'Inclusive',
        taxAmount: 14.64,
        itemTotal: 96,
      },
    ],
    totalItems: 2,
    totalQuantity: 5,
    subtotal: 226,
    itemDiscount: 0,
    billDiscount: 6,
    gstAmount: 14.64,
    cgst: 7.32,
    sgst: 7.32,
    roundOff: 0,
    grandTotal: 220,
    paymentMethod: 'Cash',
    amountReceived: 500,
    changeAmount: 280,
    status: 'Completed',
  },
  {
    id: 'INV-DEMO-1003',
    invoiceNumber: 'INV-2026-0003',
    dateTime: todayIso,
    customerId: 'cust-2',
    customerName: 'Priya Dharshini',
    customerMobile: '9840123456',
    cashierName: 'Cashier 1',
    items: [
      {
        productId: 'prod-soap-125g',
        productName: 'Herbal Bathing Soap 125g',
        sku: 'YSS-SOP-005',
        barcode: '8901001000050',
        unit: 'Piece',
        quantity: 4,
        sellingPrice: 38,
        discount: 0,
        gstRate: 18,
        taxType: 'Inclusive',
        taxAmount: 23.19,
        itemTotal: 152,
      },
    ],
    totalItems: 1,
    totalQuantity: 4,
    subtotal: 152,
    itemDiscount: 0,
    billDiscount: 0,
    gstAmount: 23.19,
    cgst: 11.59,
    sgst: 11.6,
    roundOff: 0,
    grandTotal: 152,
    paymentMethod: 'Card',
    amountReceived: 152,
    changeAmount: 0,
    paymentReference: 'CARD-4421',
    status: 'Completed',
  },
];

const DEFAULT_HELD_BILLS: HeldBill[] = [
  {
    id: 'HOLD-DEMO-1',
    holdNumber: 'HLD-1001',
    heldAt: todayIso,
    reason: 'Customer went to pick up extra items',
    customerId: 'cust-3',
    customerName: 'Senthil Kumar',
    items: [
      {
        productId: 'prod-chips-90g',
        productName: 'Masala Potato Chips 90g',
        sku: 'YSS-SNK-007',
        barcode: '',
        unit: 'Packet',
        quantity: 2,
        sellingPrice: 20,
        discount: 0,
        gstRate: 12,
        taxType: 'Inclusive',
        taxAmount: 4.29,
        itemTotal: 40,
      },
    ],
    billDiscount: 0,
  },
];

export function loadCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(DEFAULT_CUSTOMERS));
      return DEFAULT_CUSTOMERS;
    }
    return JSON.parse(raw) as Customer[];
  } catch {
    return DEFAULT_CUSTOMERS;
  }
}

export function saveCustomers(customers: Customer[]): void {
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

export function loadSales(): SalesInvoice[] {
  try {
    const raw = localStorage.getItem(SALES_KEY);
    if (!raw) {
      localStorage.setItem(SALES_KEY, JSON.stringify(DEFAULT_SALES));
      return DEFAULT_SALES;
    }
    return JSON.parse(raw) as SalesInvoice[];
  } catch {
    return DEFAULT_SALES;
  }
}

export function saveSales(sales: SalesInvoice[]): void {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

export function loadHeldBills(): HeldBill[] {
  try {
    const raw = localStorage.getItem(HELD_KEY);
    if (!raw) {
      localStorage.setItem(HELD_KEY, JSON.stringify(DEFAULT_HELD_BILLS));
      return DEFAULT_HELD_BILLS;
    }
    return JSON.parse(raw) as HeldBill[];
  } catch {
    return DEFAULT_HELD_BILLS;
  }
}

export function saveHeldBills(held: HeldBill[]): void {
  localStorage.setItem(HELD_KEY, JSON.stringify(held));
}

export function generateSalesInvoiceNumber(existing: SalesInvoice[]): string {
  return `INV-${existing.length + 1001}`;
}

export function completeSaleTransaction(invoice: SalesInvoice): {
  success: boolean;
  message?: string;
} {
  const stock = loadStockMap();
  for (const item of invoice.items) {
    const avail = stock[item.productId] || 0;
    if (item.quantity > avail) {
      return {
        success: false,
        message: `Insufficient stock for ${item.productName} (Available: ${avail}).`,
      };
    }
  }

  const txs = loadStockTransactions();
  const newTxs: StockTransaction[] = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const item of invoice.items) {
    stock[item.productId] = Number(((stock[item.productId] || 0) - item.quantity).toFixed(3));
    newTxs.push({
      id: `tx-${Date.now()}-${item.productId}`,
      productId: item.productId,
      productName: item.productName,
      type: 'PURCHASE_RETURN_OUT',
      quantityChange: -item.quantity,
      referenceNumber: invoice.invoiceNumber,
      date: today,
    });
  }

  saveStockMap(stock);
  saveStockTransactions([...newTxs, ...txs]);

  const sales = loadSales();
  saveSales([invoice, ...sales]);

  return { success: true };
}
