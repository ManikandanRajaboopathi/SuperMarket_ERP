import React, { useState } from 'react';
import { SalesReturnRecord } from '../../types/salesReturn';

interface ReturnReceiptModalProps {
  record: SalesReturnRecord | null;
  onClose: () => void;
}

export const ReturnReceiptModal: React.FC<ReturnReceiptModalProps> = ({ record, onClose }) => {
  const [printSize, setPrintSize] = useState<'80mm' | '58mm' | 'A4'>('80mm');

  if (!record) return null;

  const widthMap = {
    '58mm': '240px',
    '80mm': '320px',
    A4: '100%',
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1060 }}
      tabIndex={-1}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <h5 className="modal-title fw-bold" style={{ color: '#02311F' }}>
              <i className="bi bi-receipt-cutoff me-2" />
              Sales Return Receipt — {record.returnNumber}
            </h5>
            <button type="button" className="bis-modal-close-btn" onClick={onClose}>
              <i className="bi bi-x-lg" />
            </button>
          </div>

          <div className="modal-body bg-light">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <div className="btn-group btn-group-sm">
                {(['80mm', '58mm', 'A4'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`btn ${printSize === sz ? 'btn-success' : 'btn-outline-secondary'}`}
                    onClick={() => setPrintSize(sz)}
                  >
                    {sz} Print
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-dark"
                onClick={() => window.print()}
              >
                <i className="bi bi-printer me-1" />
                Print / Save PDF
              </button>
            </div>

            <div
              className="bg-white border p-3 mx-auto shadow-sm"
              style={{ maxWidth: widthMap[printSize], fontSize: '0.82rem' }}
            >
              <div className="text-center border-bottom pb-2 mb-2">
                <div className="fw-bold fs-6" style={{ color: '#02311F' }}>
                  YAAZHI SUPER STORE
                </div>
                <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                  123 Market Road, Chennai • Ph: +91 98765 43210
                </div>
                <div className="fw-semibold mt-1 text-uppercase" style={{ fontSize: '0.78rem' }}>
                  Sales Return & Refund Receipt
                </div>
              </div>

              <div className="mb-2" style={{ fontSize: '0.76rem' }}>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Return #:</span>
                  <span className="fw-semibold">{record.returnNumber}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Orig. Invoice #:</span>
                  <span className="fw-semibold">{record.originalInvoiceNumber}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Return Date:</span>
                  <span>{new Date(record.returnDate).toLocaleString('en-IN')}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Customer:</span>
                  <span>{record.customerName}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Processed By:</span>
                  <span>{record.cashierName}</span>
                </div>
              </div>

              <table className="table table-sm table-borderless border-top border-bottom mb-2" style={{ fontSize: '0.75rem' }}>
                <thead>
                  <tr className="border-bottom">
                    <th>Item</th>
                    <th className="text-center">Qty</th>
                    <th className="text-end">Price</th>
                    <th className="text-end">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {record.items.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <div className="fw-semibold">{item.productName}</div>
                        <small className="text-muted">
                          {item.reason} • {item.condition}
                        </small>
                      </td>
                      <td className="text-center">{item.returnQty}</td>
                      <td className="text-end">₹{item.originalSellingPrice.toFixed(2)}</td>
                      <td className="text-end fw-semibold">₹{item.returnAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ fontSize: '0.78rem' }}>
                <div className="d-flex justify-content-between">
                  <span>Total Return Value:</span>
                  <span className="fw-semibold">₹{record.totalReturnValue.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between fs-6 fw-bold mt-1" style={{ color: '#055c35' }}>
                  <span>Refund Amount:</span>
                  <span>₹{record.refundAmount.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mt-1">
                  <span className="text-muted">Refund Method:</span>
                  <span className="fw-semibold">{record.refundMethod}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Refund Status:</span>
                  <span className="fw-semibold">{record.refundStatus}</span>
                </div>
                {record.transactionReference && (
                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Ref #:</span>
                    <span>{record.transactionReference}</span>
                  </div>
                )}
              </div>

              <div className="text-center border-top pt-2 mt-3 text-muted" style={{ fontSize: '0.72rem' }}>
                Thank you for shopping at Yaazhi Super Store!
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
