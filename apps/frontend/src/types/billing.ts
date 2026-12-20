export const WALK_IN_ID = 'cust-walkin';

export const SINGLE_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'] as const;
export const POS_METHODS = [...SINGLE_METHODS, 'Cash + UPI'] as const;
export type PosPaymentMethod = typeof POS_METHODS[number];

const legacyMethods = new Map<string, PosPaymentMethod>([
  ['CASH', 'Cash'], ['CARD', 'Card'], ['BANK_TRANSFER', 'Bank Transfer'], ['SPLIT', 'Cash + UPI'],
]);

// Display/filter only. Do not migrate historical invoices on read.
export function paymentLabel(method: string): string {
  return legacyMethods.get(method) ?? method;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  gstin?: string;
}

export interface CartItem {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  unit: string;
  quantity: number;
  sellingPrice: number;
  discount: number;
  gstRate: number;
  taxType: 'Inclusive' | 'Exclusive';
  taxAmount: number;
  itemTotal: number;
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  dateTime: string;
  customerId: string;
  customerName: string;
  customerMobile?: string;
  cashierName: string;
  items: CartItem[];
  totalItems: number;
  totalQuantity: number;
  subtotal: number;
  itemDiscount: number;
  billDiscount: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  roundOff: number;
  grandTotal: number;
  paymentMethod: PosPaymentMethod | 'Store Credit' | 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'SPLIT';
  amountReceived: number;
  changeAmount: number;
  paymentReference?: string;
  status: 'Completed';
}

export interface HeldBill {
  discountType?: 'fixed' | 'percent';
  id: string;
  holdNumber: string;
  heldAt: string;
  reason?: string;
  customerId: string;
  customerName: string;
  items: CartItem[];
  billDiscount: number;
}
