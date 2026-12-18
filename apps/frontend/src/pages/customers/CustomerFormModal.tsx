import React, { useEffect, useState } from 'react';
import { CustomerProfile, CustomerStatus, CustomerType } from '../../types/customer';
import { isDuplicateMobile, validateMobileNumber } from '../../services/customerService';

interface CustomerFormModalProps {
  show: boolean;
  editingCustomer: CustomerProfile | null;
  existingCustomers: CustomerProfile[];
  onClose: () => void;
  onSave: (customer: CustomerProfile) => void;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  show,
  editingCustomer,
  existingCustomers,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [email, setEmail] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('Individual');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstin, setGstin] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [creditLimit, setCreditLimit] = useState('5000');
  const [status, setStatus] = useState<CustomerStatus>('Active');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingCustomer) {
      setName(editingCustomer.name);
      setMobile(editingCustomer.mobile);
      setAlternateMobile(editingCustomer.alternateMobile || '');
      setEmail(editingCustomer.email || '');
      setCustomerType(editingCustomer.customerType || 'Individual');
      setAddress(editingCustomer.address || '');
      setCity(editingCustomer.city || 'Chennai');
      setState(editingCustomer.state || 'Tamil Nadu');
      setPincode(editingCustomer.pincode || '');
      setBusinessName(editingCustomer.businessName || '');
      setGstin(editingCustomer.gstin || '');
      setOpeningBalance(String(editingCustomer.openingBalance ?? 0));
      setCreditLimit(String(editingCustomer.creditLimit ?? 5000));
      setStatus(editingCustomer.status || 'Active');
      setNotes(editingCustomer.notes || '');
    } else {
      setName('');
      setMobile('');
      setAlternateMobile('');
      setEmail('');
      setCustomerType('Individual');
      setAddress('');
      setCity('Chennai');
      setState('Tamil Nadu');
      setPincode('');
      setBusinessName('');
      setGstin('');
      setOpeningBalance('0');
      setCreditLimit('5000');
      setStatus('Active');
      setNotes('');
    }
    setError('');
  }, [editingCustomer, show]);

  if (!show) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Customer Name is required.');
      return;
    }
    if (!validateMobileNumber(mobile)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (isDuplicateMobile(existingCustomers, mobile, editingCustomer?.id)) {
      setError('A customer with this mobile number already exists.');
      return;
    }

    onSave({
      id: editingCustomer?.id || `cust-${Date.now()}`,
      name: name.trim(),
      mobile: mobile.trim(),
      alternateMobile: alternateMobile.trim() || undefined,
      email: email.trim() || undefined,
      customerType,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim() || undefined,
      pincode: pincode.trim() || undefined,
      businessName: businessName.trim() || undefined,
      gstin: gstin.trim() || undefined,
      openingBalance: Number(openingBalance) || 0,
      creditLimit: Number(creditLimit) || 0,
      status,
      notes: notes.trim() || undefined,
      createdAt: editingCustomer?.createdAt || new Date().toISOString(),
      loyaltyPoints: editingCustomer?.loyaltyPoints ?? 0,
    });
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1060 }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <form onSubmit={handleSubmit} className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <h6 className="modal-title fw-bold" style={{ color: '#02311F' }}>
              {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
            </h6>
            <button type="button" className="bis-modal-close-btn" onClick={onClose}>
              <i className="bi bi-x-lg" />
            </button>
          </div>
          <div className="modal-body">
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <label className="form-label small text-muted mb-1">Customer Name *</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label small text-muted mb-1">Mobile Number *</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  required
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">Alternate Mobile (Optional)</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={alternateMobile}
                  onChange={(e) => setAlternateMobile(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">Email (Optional)</label>
                <input
                  type="email"
                  className="form-control bis-input-31"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">Customer Type</label>
                <select
                  className="form-select bis-input-31"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                >
                  <option value="Individual">Individual</option>
                  <option value="Business">Business</option>
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label small text-muted mb-1">Address (Optional)</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small text-muted mb-1">City</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small text-muted mb-1">Pincode</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-muted mb-1">Opening Balance (₹)</label>
                <input
                  type="number"
                  className="form-control bis-input-31"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-muted mb-1">Credit Limit (₹)</label>
                <input
                  type="number"
                  className="form-control bis-input-31"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer border-top">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm btn-success">
              Save Customer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
