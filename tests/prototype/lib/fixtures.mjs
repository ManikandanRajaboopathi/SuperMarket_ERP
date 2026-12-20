// Deterministic fixtures for the permanent Phase 00B prototype suites.
// All data is written through the bundled service API (same public entry
// points the application uses) so fixtures and app share one storage format.

export const KEYS = {
  config: 'yaazhi_feature_config_v1',
  cart: 'yaazhi_pos_cart_v1',
  products: 'yaazhi_products_v4',
  categories: 'yaazhi_categories_v1',
  customers: 'yaazhi_customers_v1',
  sales: 'yaazhi_sales_v1',
  held: 'yaazhi_held_bills_v1',
  stock: 'yaazhi_stock_v1',
  stockTx: 'yaazhi_stock_tx_v1',
  returns: 'yaazhi_sales_returns_v1',
  suppliers: 'yaazhi_suppliers_v1',
  purchases: 'yaazhi_purchases_v1',
  supplierPayments: 'yaazhi_supplier_payments_v1',
  purchaseReturns: 'yaazhi_purchase_returns_v1',
  customerProfiles: 'yaazhi_customer_profiles_v1',
  customerPayments: 'yaazhi_customer_payments_v1',
  expiryBatches: 'yaazhi_expiry_batches_v1',
  stockTransfers: 'yaazhi_stock_transfers_v1',
  user: 'yaazhi_user',
};

const T0 = '2026-12-01T10:00:00.000Z';
const D0 = '2026-12-01';

/** Products covering counted/measured units, GST rates and stock levels. */
export const PRODUCTS = [
  {
    id: 'sent-pc',
    name: 'Sentinel PC',
    sku: 'SENT-PC',
    barcode: '8800000000999',
    categoryId: 'cat-1',
    unit: 'Piece',
    purchasePrice: 60,
    sellingPrice: 100,
    mrp: 110,
    gstRate: 0,
    taxType: 'Inclusive',
    minStockLevel: 2,
    active: true,
    createdAt: T0,
  },
  {
    id: 'fix-rice-1kg',
    name: 'Sona Masoori Rice 1kg',
    sku: 'FIX-RIC-1',
    barcode: '8800000000111',
    categoryId: 'cat-1',
    unit: 'Kg',
    purchasePrice: 40,
    sellingPrice: 55,
    mrp: 60,
    gstRate: 0,
    taxType: 'Inclusive',
    minStockLevel: 5,
    active: true,
    createdAt: T0,
  },
  {
    id: 'fix-milk-500',
    name: 'Fresh Milk 500ml',
    sku: 'FIX-MLK-1',
    barcode: '8800000000222',
    categoryId: 'cat-2',
    unit: 'Piece',
    purchasePrice: 22,
    sellingPrice: 30,
    mrp: 32,
    gstRate: 0,
    taxType: 'Inclusive',
    minStockLevel: 10,
    active: true,
    createdAt: T0,
  },
  {
    id: 'fix-soap',
    name: 'Herbal Soap 100g',
    sku: 'FIX-SOP-1',
    barcode: '8800000000333',
    categoryId: 'cat-4',
    unit: 'Piece',
    purchasePrice: 30,
    sellingPrice: 45,
    mrp: 50,
    gstRate: 18,
    taxType: 'Inclusive',
    minStockLevel: 4,
    active: true,
    createdAt: T0,
  },
  {
    id: 'fix-out-of-stock',
    name: 'Out Of Stock Item',
    sku: 'FIX-OOS-1',
    barcode: '8800000000444',
    categoryId: 'cat-3',
    unit: 'Piece',
    purchasePrice: 10,
    sellingPrice: 20,
    mrp: 25,
    gstRate: 0,
    taxType: 'Inclusive',
    minStockLevel: 1,
    active: true,
    createdAt: T0,
  },
];

export const STOCK = {
  'sent-pc': 10,
  'fix-rice-1kg': 8,
  'fix-milk-500': 12,
  'fix-soap': 6,
  'fix-out-of-stock': 0,
};

export const SUPPLIERS = [
  {
    id: 'sup-fixture',
    code: 'SUP-001',
    name: 'Fixture Supplies Co',
    mobile: '9000000001',
    city: 'Chennai',
    gstin: '33AAAAA0000A1Z5',
    outstandingAmount: 0,
    totalPurchase: 0,
    createdAt: T0,
  },
];

/** A historical invoice used for read-only invoice and filter assertions. */
export const HISTORICAL_SALE = {
  id: 'INV-PC-HIST-1',
  invoiceNumber: 'PC-HIST-1',
  dateTime: T0,
  customerId: 'cust-walkin',
  customerName: 'Walk-in Customer',
  cashierName: 'Cashier 1',
  items: [
    {
      productId: 'fix-milk-500',
      productName: 'Fresh Milk 500ml',
      sku: 'FIX-MLK-1',
      barcode: '8800000000222',
      unit: 'Piece',
      quantity: 5,
      sellingPrice: 50,
      discount: 0,
      gstRate: 0,
      taxType: 'Inclusive',
      taxAmount: 0,
      itemTotal: 250,
    },
  ],
  totalItems: 1,
  totalQuantity: 5,
  subtotal: 250,
  itemDiscount: 0,
  billDiscount: 0,
  gstAmount: 0,
  cgst: 0,
  sgst: 0,
  roundOff: 0,
  grandTotal: 250,
  paymentMethod: 'Cash',
  amountReceived: 300,
  changeAmount: 50,
  status: 'Completed',
};

/** Legacy-tender historical invoice (uppercase enum) for filter assertions. */
export const LEGACY_SALE = {
  ...HISTORICAL_SALE,
  id: 'INV-PC-LEGACY-1',
  invoiceNumber: 'PC-LEGACY-1',
  paymentMethod: 'CASH',
  amountReceived: 100,
  changeAmount: 0,
};

export const HISTORICAL_RETURN = {
  id: 'RET-PC-HIST-1',
  returnNumber: 'RET-PC-HIST-1',
  returnDate: D0,
  originalInvoiceId: 'INV-PC-HIST-1',
  originalInvoiceNumber: 'PC-HIST-1',
  originalInvoiceDate: T0,
  customerId: 'cust-walkin',
  customerName: 'Walk-in Customer',
  cashierName: 'Cashier 1',
  items: [
    {
      productId: 'fix-milk-500',
      productName: 'Fresh Milk 500ml',
      sku: 'FIX-MLK-1',
      barcode: '8800000000222',
      unit: 'Piece',
      originalQty: 5,
      previouslyReturnedQty: 0,
      returnQty: 1,
      originalSellingPrice: 50,
      originalDiscount: 0,
      gstRate: 0,
      taxType: 'Inclusive',
      gstAdjustment: 0,
      returnAmount: 50,
      reason: 'Customer Changed Mind',
      condition: 'Good / Resalable',
    },
  ],
  totalReturnValue: 50,
  refundAmount: 50,
  refundMethod: 'Cash Refund',
  refundStatus: 'Completed',
  refundDate: D0,
  refundNotes: 'historical fixture',
};

export const HELD_FIXTURE = {
  id: 'HOLD-PC-1',
  holdNumber: 'HLD-PC-1',
  heldAt: T0,
  customerId: 'cust-walkin',
  customerName: 'Walk-in Customer',
  reason: 'Customer returning shortly',
  items: [
    {
      productId: 'fix-soap',
      productName: 'Herbal Soap 100g',
      sku: 'FIX-SOP-1',
      barcode: '8800000000333',
      unit: 'Piece',
      quantity: 2,
      sellingPrice: 45,
      discount: 0,
      gstRate: 18,
      taxType: 'Inclusive',
      taxAmount: 13.78,
      itemTotal: 107,
    },
  ],
  billDiscount: 2,
  discountType: 'fixed',
};

const STOCK_TX_FIXTURES = [
  {
    id: 'tx-fix-in-1',
    productId: 'fix-milk-500',
    productName: 'Fresh Milk 500ml',
    type: 'PURCHASE_IN',
    quantityChange: 20,
    referenceNumber: 'PUR-FIX-1001',
    date: D0,
  },
  {
    id: 'tx-fix-out-1',
    productId: 'fix-milk-500',
    productName: 'Fresh Milk 500ml',
    type: 'SALE_OUT',
    quantityChange: -8,
    referenceNumber: 'PC-HIST-1',
    date: D0,
  },
  {
    id: 'tx-fix-ret-1',
    productId: 'fix-milk-500',
    productName: 'Fresh Milk 500ml',
    type: 'SALE_RETURN_IN',
    quantityChange: 1,
    referenceNumber: 'RET-PC-HIST-1',
    date: D0,
  },
  {
    id: 'tx-fix-dmg-1',
    productId: 'fix-soap',
    productName: 'Herbal Soap 100g',
    type: 'SALE_RETURN_DAMAGED',
    quantityChange: 0,
    referenceNumber: 'RET-PC-DAMAGE-1',
    date: D0,
  },
  {
    id: 'tx-fix-adj-out',
    productId: 'sent-pc',
    productName: 'Sentinel PC',
    type: 'ADJUSTMENT_OUT',
    quantityChange: -1,
    referenceNumber: 'ADJ-FIX-1',
    date: D0,
  },
];

/** Stored batch/transfer rows must survive even though their UI is hidden. */
export const HIDDEN_BATCHES = [
  {
    id: 'batch-fix-1',
    productId: 'fix-milk-500',
    productName: 'Fresh Milk 500ml',
    batchNumber: 'BATCH-777',
    purchaseInvoiceNumber: 'PUR-FIX-1001',
    supplierName: 'Fixture Supplies Co',
    mfgDate: D0,
    expiryDate: '2027-06-01',
    quantity: 5,
  },
];

export const HIDDEN_TRANSFERS = [
  {
    id: 'transfer-fix-1',
    referenceNumber: 'TRF-FIX-1',
    sourceLocation: 'Main Store',
    destinationLocation: 'Annexe',
    productId: 'fix-soap',
    productName: 'Herbal Soap 100g',
    quantity: 2,
    date: D0,
    status: 'Completed',
  },
];

/** Page-side source that installs the full deterministic fixture set. */
export const SEED_FIXTURES_SOURCE = `(() => {
  const products = ${JSON.stringify(PRODUCTS)};
  const stock = ${JSON.stringify(STOCK)};
  const suppliers = ${JSON.stringify(SUPPLIERS)};
  const sales = ${JSON.stringify([HISTORICAL_SALE, LEGACY_SALE])};
  const returns = ${JSON.stringify([HISTORICAL_RETURN])};
  const held = ${JSON.stringify([HELD_FIXTURE])};
  const txs = ${JSON.stringify(STOCK_TX_FIXTURES)};
  const batches = ${JSON.stringify(HIDDEN_BATCHES)};
  const transfers = ${JSON.stringify(HIDDEN_TRANSFERS)};

  svc.saveProducts(products);
  svc.saveStockMap(stock);
  svc.saveStockTransactions(txs);
  svc.saveSuppliers(suppliers);
  svc.saveSales(sales);
  svc.saveSalesReturns(returns);
  svc.saveHeldBills(held);
  svc.saveExpiryBatches(batches);
  svc.saveStockTransfers(transfers);
  return true;
})()`;

/** Snapshot of every guarded operational key, for byte-identical preservation checks. */
export const SNAPSHOT_SOURCE = `(() => {
  const keys = ${JSON.stringify([
    KEYS.products,
    KEYS.customers,
    KEYS.sales,
    KEYS.held,
    KEYS.returns,
    KEYS.stock,
    KEYS.stockTx,
    KEYS.suppliers,
    KEYS.purchases,
    KEYS.expiryBatches,
    KEYS.stockTransfers,
  ])};
  const out = {};
  for (const k of keys) out[k] = localStorage.getItem(k);
  return JSON.stringify(out);
})()`;
