import { FormEvent, useEffect, useState } from 'react';
import { Supplier } from '../../types/purchase';

interface SupplierFormModalProps {
  show: boolean;
  editingSupplier: Supplier | null;
  onClose: () => void;
  onSave: (data: Omit<Supplier, 'id' | 'code' | 'outstandingAmount' | 'totalPurchase' | 'createdAt'>) => void;
}

export function SupplierFormModal({
  show,
  editingSupplier,
  onClose,
  onSave,
}: SupplierFormModalProps) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [mobile, setMobile] = useState('');
  const [alternateNumber, setAlternateNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState('Net 15 Days');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);

  useEffect(() => {
    if (!show) return;
    if (editingSupplier) {
      setName(editingSupplier.name);
      setContactPerson(editingSupplier.contactPerson);
      setMobile(editingSupplier.mobile);
      setAlternateNumber(editingSupplier.alternateNumber || '');
      setEmail(editingSupplier.email || '');
      setGstin(editingSupplier.gstin || '');
      setPan(editingSupplier.pan || '');
      setAddress(editingSupplier.address || '');
      setCity(editingSupplier.city || '');
      setState(editingSupplier.state || '');
      setPincode(editingSupplier.pincode || '');
      setOpeningBalance(String(editingSupplier.openingBalance || 0));
      setPaymentTerms(editingSupplier.paymentTerms || 'Net 15 Days');
      setNotes(editingSupplier.notes || '');
    } else {
      setName('');
      setContactPerson('');
      setMobile('');
      setAlternateNumber('');
      setEmail('');
      setGstin('');
      setPan('');
      setAddress('');
      setCity('');
      setState('');
      setPincode('');
      setOpeningBalance('0');
      setPaymentTerms('Net 15 Days');
      setNotes('');
    }
    setErrors({});
  }, [show, editingSupplier]);

  if (!show) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Supplier Name is required.';
    if (!mobile.trim()) nextErrors.mobile = 'Mobile Number is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      name: name.trim(),
      contactPerson: contactPerson.trim(),
      mobile: mobile.trim(),
      alternateNumber: alternateNumber.trim(),
      email: email.trim(),
      gstin: gstin.trim().toUpperCase(),
      pan: pan.trim().toUpperCase(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      openingBalance: Number(openingBalance) || 0,
      paymentTerms: paymentTerms.trim(),
      notes: notes.trim(),
      active: editingSupplier ? editingSupplier.active : true,
    });
  };

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
          <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
            <h5 className="modal-title fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: '#02311F' }}>
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-2 text-white"
                style={{
                  width: 32,
                  height: 32,
                  background: 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)',
                }}
              >
                <i className="bi bi-truck" />
              </span>
              <span>{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</span>
            </h5>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
            >
              <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="d-flex flex-column overflow-hidden">
            <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              {/* Basic Details */}
              <div className="p-3 bg-light rounded border mb-3">
                <h6 className="fw-bold mb-3 text-dark">1. Basic Details</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">
                      Supplier Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Contact Person</label>
                    <input
                      type="text"
                      className="form-control"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">
                      Mobile Number <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${errors.mobile ? 'is-invalid' : ''}`}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                    />
                    {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-medium">Alternate Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={alternateNumber}
                      onChange={(e) => setAlternateNumber(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-medium">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-medium">GSTIN</label>
                    <input
                      type="text"
                      className="form-control"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-medium">PAN Number (Optional)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={pan}
                      onChange={(e) => setPan(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Address Details */}
              <div className="p-3 bg-light rounded border mb-3">
                <h6 className="fw-bold mb-3 text-dark">2. Address Details</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fw-medium">Address</label>
                    <input
                      type="text"
                      className="form-control"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                  <div className="col-6 col-md-2">
                    <label className="form-label fw-medium">City</label>
                    <input
                      type="text"
                      className="form-control"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div className="col-6 col-md-2">
                    <label className="form-label fw-medium">State</label>
                    <input
                      type="text"
                      className="form-control"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    <label className="form-label fw-medium">Pincode</label>
                    <input
                      type="text"
                      className="form-control"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              <div className="p-3 bg-light rounded border">
                <h6 className="fw-bold mb-3 text-dark">3. Additional Details</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Opening Balance (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Payment Terms</label>
                    <input
                      type="text"
                      className="form-control"
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Notes</label>
                    <input
                      type="text"
                      className="form-control"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer bg-light py-2">
              <button
                type="button"
                className="btn btn-sm bis-ai-btn-outline"
                style={{ fontSize: '0.8125rem' }}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary bis-ai-btn"
                style={{ fontSize: '0.8125rem' }}
              >
                <i className="bi bi-check-lg me-1" />
                Save Supplier
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
