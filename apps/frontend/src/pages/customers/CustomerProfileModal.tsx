import React, { useState } from 'react';
import { CustomerProfile } from '../../types/customer';
import { SalesInvoice } from '../../types/billing';
import { SalesReturnRecord } from '../../types/salesReturn';

interface CustomerProfileModalProps {
  customer: CustomerProfile | null;
  sales: SalesInvoice[];
  returns: SalesReturnRecord[];
  onClose: () => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  customer,
  sales,
  returns,
  onClose,
}) => {
  const [tab, setTab] = useState<'overview' | 'purchases' | 'returns'>('overview');

  if (!customer) return null;

  const custSales = sales.filter((s) => s.customerId === customer.id);
  const custReturns = returns.filter((r) => r.customerId === customer.id);
  const totalSpent = custSales.reduce((s, i) => s + i.grandTotal, 0);
  const totalReturns = custReturns.reduce((s, r) => s + r.refundAmount, 0);

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1060 }}
    >
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <div>
              <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
                {customer.name}
              </h5>
              <small className="text-muted">
                {customer.id} • {customer.mobile} • {customer.city || 'Chennai'}
              </small>
            </div>
            <button type="button" className="bis-modal-close-btn" onClick={onClose}>
              <i className="bi bi-x-lg" />
            </button>
          </div>

          <div className="modal-body">
            <ul className="nav nav-tabs mb-3 small">
              {[
                { key: 'overview', label: 'Overview' },
                { key: 'purchases', label: `Purchase History (${custSales.length})` },
                { key: 'returns', label: `Sales Returns (${custReturns.length})` },
              ].map((t) => (
                <li key={t.key} className="nav-item">
                  <button
                    type="button"
                    className={`nav-link ${tab === t.key ? 'active fw-semibold text-success' : 'text-muted'}`}
                    onClick={() => setTab(t.key as typeof tab)}
                  >
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>

            {tab === 'overview' && (
              <div className="row g-3 small">
                <div className="col-6 col-md-4">
                  <div className="p-3 border rounded bg-light">
                    <div className="text-muted">Total Bills</div>
                    <div className="fs-5 fw-bold">{custSales.length}</div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="p-3 border rounded bg-light">
                    <div className="text-muted">Total Purchase</div>
                    <div className="fs-5 fw-bold text-success">₹{totalSpent.toFixed(2)}</div>
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <div className="p-3 border rounded bg-light">
                    <div className="text-muted">Total Returns</div>
                    <div className="fs-5 fw-bold">₹{totalReturns.toFixed(2)}</div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'purchases' && (
              <div className="table-responsive">
                <table className="table table-sm table-hover small">
                  <thead className="table-light">
                    <tr>
                      <th>Invoice #</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Method</th>
                      <th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {custSales.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold">{s.invoiceNumber}</td>
                        <td>{new Date(s.dateTime).toLocaleDateString('en-IN')}</td>
                        <td>{s.totalItems}</td>
                        <td>{s.paymentMethod}</td>
                        <td className="text-end fw-semibold">₹{s.grandTotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'returns' && (
              <div className="table-responsive">
                <table className="table table-sm table-hover small">
                  <thead className="table-light">
                    <tr>
                      <th>Return #</th>
                      <th>Orig. Invoice</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th className="text-end">Refund</th>
                    </tr>
                  </thead>
                  <tbody>
                    {custReturns.map((r) => (
                      <tr key={r.id}>
                        <td className="fw-semibold">{r.returnNumber}</td>
                        <td>{r.originalInvoiceNumber}</td>
                        <td>{new Date(r.returnDate).toLocaleDateString('en-IN')}</td>
                        <td>{r.refundStatus}</td>
                        <td className="text-end fw-semibold">₹{r.refundAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
