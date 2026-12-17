export type PosPaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';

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
  paymentMethod: string;
  amountReceived: number;
  changeAmount: number;
  paymentReference?: string;
  status: 'Completed';
}

export interface HeldBill {
  id: string;
  holdNumber: string;
  heldAt: string;
  reason?: string;
  customerId: string;
  customerName: string;
  items: CartItem[];
  billDiscount: number;
}
