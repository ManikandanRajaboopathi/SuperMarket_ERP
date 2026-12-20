import { FormEvent, useEffect, useState } from 'react';
import { PosPaymentMethod, SINGLE_METHODS } from '../../types/billing';

interface PaymentModalProps {
  show: boolean;
  processing: boolean;
  grandTotal: number;
  discountTotal: number;
  gstAmount: number;
  onClose: () => void;
  onConfirm: (data: {
    paymentMethod: PosPaymentMethod;
    amountReceived: number;
    changeAmount: number;
    reference?: string;
  }) => void;
}

export function PaymentModal({
  show,
  processing,
  grandTotal,
  discountTotal,
  gstAmount,
  onClose,
  onConfirm,
}: PaymentModalProps) {
  const [mode, setMode] = useState<'single' | 'split'>('single');
  const [method, setMethod] = useState<typeof SINGLE_METHODS[number]>('Cash');
  const [received, setReceived] = useState(String(grandTotal));
  const [cashSplit, setCashSplit] = useState('0');
  const [upiSplit, setUpiSplit] = useState('0');
  const [reference, setReference] = useState('');

  useEffect(() => {
    if (show) {
      setReceived(String(grandTotal));
      setCashSplit(String(grandTotal));
      setUpiSplit('0');
      setReference('');
    }
  }, [show, grandTotal]);

  if (!show) return null;

  const totalReceived =
    mode === 'single'
      ? method === 'Cash'
        ? Number(received) || 0
        : grandTotal
      : (Number(cashSplit) || 0) + (Number(upiSplit) || 0);

  const changeAmount = Math.max(0, Number((totalReceived - grandTotal).toFixed(2)));
  const isValid = Number.isFinite(totalReceived) && totalReceived >= grandTotal && grandTotal > 0
    && (mode !== 'split' || (Number(cashSplit) >= 0 && Number(upiSplit) >= 0));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || processing) return;
    onConfirm({
      paymentMethod: mode === 'split' ? 'Cash + UPI' : method,
      amountReceived: totalReceived,
      changeAmount,
      reference: reference.trim() || undefined,
    });
  };

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-md modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
          <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
            <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
              Complete Payment
            </h5>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
            >
              <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body small">
              <div className="p-3 bg-light rounded border mb-3">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary">Discount</span>
                  <span>- ₹{discountTotal.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary">GST</span>
                  <span>₹{gstAmount.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between pt-2 border-top fw-bold fs-6">
                  <span>Grand Total</span>
                  <span style={{ color: '#02311F' }}>₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="btn-group btn-group-sm w-100 mb-3">
                <button
                  type="button"
                  className={`btn ${mode === 'single' ? 'btn-primary' : 'bis-table-action-btn'}`}
                  onClick={() => setMode('single')}
                >
                  Single Payment
                </button>
                <button
                  type="button"
                  className={`btn ${mode === 'split' ? 'btn-primary' : 'bis-table-action-btn'}`}
                  onClick={() => setMode('split')}
                >
                  Split (Cash + UPI)
                </button>
              </div>

              {mode === 'single' ? (
                <>
                  <div className="row g-2 mb-3">
                    {SINGLE_METHODS.map((m) => (
                      <div key={m} className="col-6">
                        <button
                          type="button"
                          className={`btn btn-sm w-100 ${
                            method === m ? 'btn-primary' : 'bis-table-action-btn'
                          }`}
                          onClick={() => setMethod(m)}
                        >
                          {m}
                        </button>
                      </div>
                    ))}
                  </div>

                  {method === 'Cash' ? (
                    <div className="mb-2">
                      <label className="form-label text-secondary mb-1">Amount Received (₹)</label>
                      <input
                        type="number"
                        min={grandTotal}
                        step="0.01"
                        className="form-control form-control-sm fw-bold"
                        value={received}
                        onChange={(e) => setReceived(e.target.value)}
                        autoFocus
                      />
                    </div>
                  ) : (
                    <div className="mb-2">
                      <label className="form-label text-secondary mb-1">
                        Payment Reference (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="UPI Ref / Card Auth #"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label text-secondary mb-1">Cash (₹)</label>
                    <input
                      type="number"
                      min={0}
                      className="form-control form-control-sm"
                      value={cashSplit}
                      onChange={(e) => setCashSplit(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label text-secondary mb-1">UPI (₹)</label>
                    <input
                      type="number"
                      min={0}
                      className="form-control form-control-sm"
                      value={upiSplit}
                      onChange={(e) => setUpiSplit(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-between pt-2 mt-2 border-top fw-bold">
                <span>Change / Balance</span>
                <span className="text-success">₹{changeAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="modal-footer bg-light py-2">
              <button type="button" className="btn btn-sm bis-ai-btn-outline" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary bis-ai-btn"
                disabled={!isValid || processing}
              >
                <i className="bi bi-check-circle me-1" />
                Confirm &amp; Generate Bill
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
