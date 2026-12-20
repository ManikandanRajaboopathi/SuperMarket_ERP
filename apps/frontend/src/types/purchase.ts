export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Credit';
export type PaymentStatus = 'Paid' | 'Partially Paid' | 'Unpaid';

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  mobile: string;
  alternateNumber?: string;
  email?: string;
  gstin?: string;
  pan?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  openingBalance: number;
  outstandingAmount: number;
  totalPurchase: number;
  paymentTerms?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  unit: string;
  quantity: number;
  purchasePrice: number;
  discount: number;
  gstRate: number;
  taxAmount: number;
  totalAmount: number;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  supplierInvoiceNumber: string;
  purchaseDate: string;
  dueDate: string;
  items: PurchaseItem[];
  subtotal: number;
  itemDiscount: number;
  additionalDiscount: number;
  gstAmount: number;
  additionalCharges: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface PurchaseReturnItem {
  productId: string;
  productName: string;
  sku: string;
  returnQty: number;
  purchasePrice: number;
  gstRate: number;
  returnAmount: number;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  purchaseInvoiceId: string;
  purchaseInvoiceNumber: string;
  supplierId: string;
  supplierName: string;
  returnDate: string;
  reason: string;
  items: PurchaseReturnItem[];
  totalReturnAmount: number;
  createdAt: string;
}

export interface SupplierPayment {
  id: string;
  receiptNumber: string;
  supplierId: string;
  supplierName: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface StockTransaction {
  id: string;
  productId: string;
  productName: string;
  type: 'PURCHASE_IN' | 'PURCHASE_RETURN_OUT' | 'SALE_OUT' | 'SALE_RETURN_IN'
    | 'SALE_RETURN_DAMAGED' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT';
  quantityChange: number;
  referenceNumber: string;
  date: string;
}
