export type CustomerType = 'Individual' | 'Business';
export type CustomerStatus = 'Active' | 'Inactive';

export interface CustomerProfile {
  id: string;
  name: string;
  mobile: string;
  alternateMobile?: string;
  email?: string;
  customerType?: CustomerType;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  businessName?: string;
  gstin?: string;
  businessAddress?: string;
  openingBalance?: number;
  creditLimit?: number;
  notes?: string;
  status?: CustomerStatus;
  createdAt?: string;
  loyaltyPoints?: number;
}

export interface CustomerPaymentRecord {
  id: string;
  customerId: string;
  customerName: string;
  paymentDate: string;
  invoiceNumber?: string;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  amount: number;
  transactionReference?: string;
  notes?: string;
}
