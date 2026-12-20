import { CustomerPaymentRecord, CustomerProfile } from '../types/customer';
import { loadCustomers, saveCustomers } from './billingService';

const CUSTOMER_PAYMENTS_KEY = 'yaazhi_customer_payments_v1';

// Profile defaults are display-only. Customer credit fields are hidden in 00B and
// no credit policy is assumed (no seeded limit or opening balance).
export function loadCustomerProfiles(): CustomerProfile[] {
  const base = loadCustomers();
  return base.map((c) => ({
    ...c,
    customerType: (c as CustomerProfile).customerType || 'Individual',
    status: (c as CustomerProfile).status || 'Active',
    city: (c as CustomerProfile).city || 'Chennai',
    state: (c as CustomerProfile).state || 'Tamil Nadu',
    openingBalance: (c as CustomerProfile).openingBalance ?? 0,
    creditLimit: (c as CustomerProfile).creditLimit ?? 0,
    createdAt: (c as CustomerProfile).createdAt || new Date().toISOString(),
    loyaltyPoints: (c as CustomerProfile).loyaltyPoints ?? 0,
  }));
}

export function saveCustomerProfiles(profiles: CustomerProfile[]): void {
  saveCustomers(profiles);
}

// Read-pure: absent key stays absent, empty stays empty; stored history is preserved.
export function loadCustomerPayments(): CustomerPaymentRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOMER_PAYMENTS_KEY);
    return raw ? (JSON.parse(raw) as CustomerPaymentRecord[]) : [];
  } catch {
    return [];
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
