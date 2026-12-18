import { FormEvent, useState } from 'react';
import { Printer } from 'lucide-react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { PaymentMethod, Supplier, SupplierPayment } from '../../types/purchase';

interface SupplierPaymentsTabProps {
  suppliers: Supplier[];
  payments: SupplierPayment[];
  onRecordPayment: (payment: SupplierPayment) => void;
}

const METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

export function SupplierPaymentsTab({
  suppliers,
  payments,
  onRecordPayment,
}: SupplierPaymentsTabProps) {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const selectedSupplier = suppliers.find((s) => s.id === supplierId) || null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount) || 0;
    if (!selectedSupplier || numAmount <= 0) return;

    onRecordPayment({
      id: `pay-${Date.now()}`,
      receiptNumber: `PAY-${payments.length + 501}`,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      paymentDate,
      amount: numAmount,
      paymentMethod,
      reference: reference.trim(),
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    });
    setAmount('');
    setReference('');
    setNotes('');
  };

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-5">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Record Supplier Payment
          </h6>
          <form onSubmit={handleSubmit}>
            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">Supplier</label>
              <CustomSelect
                value={supplierId}
                onChange={setSupplierId}
                options={[
                  { value: '', label: 'Select Supplier' },
                  ...suppliers.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </div>

            {selectedSupplier && (
              <div className="p-2 bg-light rounded border small mb-2 d-flex justify-content-between">
                <span className="text-secondary">Outstanding Balance:</span>
                <strong className="text-danger">
                  ₹{selectedSupplier.outstandingAmount.toFixed(2)}
                </strong>
              </div>
            )}

            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label small text-secondary mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  className="form-control form-control-sm"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="col-6">
                <label className="form-label small text-secondary mb-1">Payment Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
            </div>

            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label small text-secondary mb-1">Payment Method</label>
                <CustomSelect
                  value={paymentMethod}
                  onChange={(val) => setPaymentMethod(val as PaymentMethod)}
                  options={METHODS.map((m) => ({ value: m, label: m }))}
                />
              </div>
              <div className="col-6">
                <label className="form-label small text-secondary mb-1">Transaction Ref</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="UTR / Ref #"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label small text-secondary mb-1">Notes</label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Optional notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-sm btn-primary bis-ai-btn w-100">
              Record Payment
            </button>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-7">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Payment History
          </h6>
          {payments.length === 0 ? (
            <div className="text-center py-4 text-secondary small">No payments recorded yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Receipt #</th>
                    <th>Date</th>
                    <th>Supplier</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th className="text-end">Print</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pm) => (
                    <tr key={pm.id}>
                      <td className="font-monospace fw-semibold">{pm.receiptNumber}</td>
                      <td>{pm.paymentDate}</td>
                      <td className="fw-semibold">{pm.supplierName}</td>
                      <td>{pm.paymentMethod}</td>
                      <td className="fw-bold text-success">₹{pm.amount.toFixed(2)}</td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm bis-table-action-btn"
                          title="Print Receipt"
                          onClick={() => window.print()}
                        >
                          <Printer size={14} strokeWidth={1.8} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
