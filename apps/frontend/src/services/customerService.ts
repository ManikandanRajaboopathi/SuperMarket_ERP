import { CustomerPaymentRecord, CustomerProfile } from '../types/customer';
import { loadCustomers, saveCustomers } from './billingService';

const CUSTOMER_PAYMENTS_KEY = 'yaazhi_customer_payments_v1';

const DEFAULT_PAYMENTS: CustomerPaymentRecord[] = [
  {
    id: 'CPAY-1001',
    customerId: 'cust-1',
    customerName: 'Karthik Raja',
    paymentDate: new Date().toISOString().slice(0, 10),
    invoiceNumber: 'INV-2026-0001',
    paymentMethod: 'UPI',
    amount: 645,
    transactionReference: 'UPI-849201948',
    notes: 'Full bill settlement',
  },
];

export function loadCustomerProfiles(): CustomerProfile[] {
  const base = loadCustomers();
  return base.map((c) => ({
    ...c,
    customerType: (c as CustomerProfile).customerType || 'Individual',
    status: (c as CustomerProfile).status || 'Active',
    city: (c as CustomerProfile).city || 'Chennai',
    state: (c as CustomerProfile).state || 'Tamil Nadu',
    openingBalance: (c as CustomerProfile).openingBalance ?? 0,
    creditLimit: (c as CustomerProfile).creditLimit ?? 5000,
    createdAt: (c as CustomerProfile).createdAt || new Date().toISOString(),
    loyaltyPoints: (c as CustomerProfile).loyaltyPoints ?? 0,
  }));
}

export function saveCustomerProfiles(profiles: CustomerProfile[]): void {
  saveCustomers(profiles);
}

export function loadCustomerPayments(): CustomerPaymentRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOMER_PAYMENTS_KEY);
    if (!raw) {
      localStorage.setItem(CUSTOMER_PAYMENTS_KEY, JSON.stringify(DEFAULT_PAYMENTS));
      return DEFAULT_PAYMENTS;
    }
    return JSON.parse(raw) as CustomerPaymentRecord[];
  } catch {
    return DEFAULT_PAYMENTS;
  }
}

export function saveCustomerPayments(payments: CustomerPaymentRecord[]): void {
  localStorage.setItem(CUSTOMER_PAYMENTS_KEY, JSON.stringify(payments));
}

export function validateMobileNumber(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(mobile.trim());
}

export function isDuplicateMobile(
  customers: CustomerProfile[],
  mobile: string,
  excludeId?: string,
): boolean {
  const clean = mobile.trim();
  if (!clean || clean === '-') return false;
  return customers.some((c) => c.id !== excludeId && c.mobile.trim() === clean);
}
