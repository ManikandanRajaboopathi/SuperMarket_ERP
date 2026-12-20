import { useState } from 'react';
import logoImg from '../../assets/images/logo.png';
import { paymentLabel, SalesInvoice } from '../../types/billing';

interface InvoiceModalProps {
  invoice: SalesInvoice | null;
  onClose: () => void;
}

export function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm' | 'A4'>('80mm');

  if (!invoice) return null;

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
          <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
            <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
              Invoice {invoice.invoiceNumber}
            </h5>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
            >
              <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
            </button>
          </div>

          <div className="modal-body d-flex flex-column align-items-center bg-light">
            <div className="btn-group btn-group-sm mb-3">
              {(['80mm', '58mm', 'A4'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`btn ${paperSize === sz ? 'btn-primary' : 'bis-table-action-btn'}`}
                  onClick={() => setPaperSize(sz)}
                >
                  {sz} Print
                </button>
              ))}
            </div>

            <div
              className="bg-white border p-3 shadow-sm small"
              style={{
                width: paperSize === '58mm' ? 240 : paperSize === '80mm' ? 320 : '100%',
              }}
            >
              <div className="text-center border-bottom pb-2 mb-2">
                <img
                  src={logoImg}
                  alt="Yaazhi Super Store"
                  style={{ width: 90, height: 'auto', objectFit: 'contain' }}
                  className="mb-1"
                />
                <div className="fw-bold">Yaazhi Super Store</div>
                <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                  Main Road, Tamil Nadu &bull; Ph: +91 98765 43210
                </div>
              </div>

              <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.75rem' }}>
                <span>Bill: {invoice.invoiceNumber}</span>
                <span>{invoice.dateTime}</span>
              </div>
              <div className="d-flex justify-content-between mb-2 pb-1 border-bottom" style={{ fontSize: '0.75rem' }}>
                <span>Customer: {invoice.customerName}</span>
                <span>Cashier: {invoice.cashierName}</span>
              </div>

              <table className="table table-sm table-borderless mb-2" style={{ fontSize: '0.75rem' }}>
                <thead className="border-bottom">
                  <tr>
                    <th>Item</th>
                    <th className="text-end">Qty</th>
                    <th className="text-end">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((it) => (
                    <tr key={it.productId}>
                      <td>{it.productName}</td>
                      <td className="text-end">{it.quantity}</td>
                      <td className="text-end">₹{it.itemTotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-top pt-2" style={{ fontSize: '0.75rem' }}>
                <div className="d-flex justify-content-between">
                  <span>Subtotal</span>
                  <span>₹{invoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>CGST + SGST</span>
                  <span>₹{invoice.gstAmount.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Discount</span>
                  <span>- ₹{(invoice.itemDiscount + invoice.billDiscount).toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between fw-bold fs-6 mt-1 pt-1 border-top">
                  <span>Grand Total</span>
                  <span>₹{invoice.grandTotal.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between text-secondary mt-1">
                  <span>Paid ({paymentLabel(invoice.paymentMethod)})</span>
                  <span>₹{invoice.amountReceived.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between text-secondary">
                  <span>Change</span>
                  <span>₹{invoice.changeAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="text-center text-secondary mt-3 pt-2 border-top" style={{ fontSize: '0.72rem' }}>
                Thank you for shopping at Yaazhi Super Store!
              </div>
            </div>
          </div>

          <div className="modal-footer bg-light py-2">
            <button type="button" className="btn btn-sm bis-ai-btn-outline" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary bis-ai-btn"
              onClick={() => window.print()}
            >
              <i className="bi bi-printer me-1" />
              Print ({paperSize})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
