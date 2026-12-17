export type ReturnReason =
  | 'Damaged Product'
  | 'Expired Product'
  | 'Wrong Product'
  | 'Quality Issue'
  | 'Customer Changed Mind'
  | 'Other';

export type ProductCondition =
  | 'Good / Resalable'
  | 'Damaged'
  | 'Expired'
  | 'Opened / Used';

export type RefundMethod =
  | 'Cash Refund'
  | 'UPI Refund'
  | 'Card Refund'
  | 'Bank Transfer'
  | 'Store Credit';

export type RefundStatus =
  | 'Completed'
  | 'Pending'
  | 'Partially Refunded'
  | 'Rejected';

export interface SalesReturnItem {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  unit: string;
  originalQty: number;
  previouslyReturnedQty: number;
  returnQty: number;
  originalSellingPrice: number;
  originalDiscount: number;
  gstRate: number;
  taxType: 'Inclusive' | 'Exclusive';
  taxAdjustment: number;
  returnAmount: number;
  reason: ReturnReason;
  condition: ProductCondition;
  notes?: string;
}

export interface SalesReturnRecord {
  id: string;
  returnNumber: string;
  returnDate: string;
  originalInvoiceId: string;
  originalInvoiceNumber: string;
  originalInvoiceDate: string;
  customerId: string;
  customerName: string;
  customerMobile?: string;
  cashierName: string;
  items: SalesReturnItem[];
  totalReturnValue: number;
  refundAmount: number;
  refundMethod: RefundMethod;
  refundStatus: RefundStatus;
  transactionReference?: string;
  refundDate: string;
  refundNotes?: string;
  exchangeLinkedInvoiceNumber?: string;
}
