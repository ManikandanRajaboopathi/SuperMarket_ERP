import React, { useMemo, useState } from 'react';
import { SalesInvoice } from '../../types/billing';
import { CustomSelect } from '../../components/common/CustomSelect';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface SalesHistoryTabProps {
  sales: SalesInvoice[];
  onViewInvoice: (invoice: SalesInvoice) => void;
}

export const SalesHistoryTab: React.FC<SalesHistoryTabProps> = ({ sales, onViewInvoice }) => {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (paymentFilter !== 'ALL' && s.paymentMethod !== paymentFilter) return false;
      if (dateFrom && s.dateTime.slice(0, 10) < dateFrom) return false;
      if (dateTo && s.dateTime.slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return (
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.cashierName.toLowerCase().includes(q)
      );
    });
  }, [sales, search, paymentFilter, dateFrom, dateTo]);

  const handleExportCsv = () => {
    const headers = [
      'Invoice Number',
      'Date & Time',
      'Customer',
      'Cashier',
      'Items',
      'Subtotal',
      'Discount',
      'GST',
      'Grand Total',
      'Payment Method',
      'Status',
    ];
    const rows = filtered.map((s) => [
      s.invoiceNumber,
      new Date(s.dateTime).toLocaleString('en-IN'),
      `"${s.customerName}"`,
      `"${s.cashierName}"`,
      s.totalItems,
      s.subtotal.toFixed(2),
      (s.itemDiscount + s.billDiscount).toFixed(2),
      s.gstAmount.toFixed(2),
      s.grandTotal.toFixed(2),
      s.paymentMethod,
      s.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaazhi-sales-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bis-card p-3">
      <div className="row g-2 align-items-end mb-3">
        <div className="col-12 col-md-4">
          <label className="form-label small text-muted mb-1">Search Invoice / Customer</label>
          <input
            type="text"
            className="form-control bis-input-31"
            placeholder="Invoice #, customer, cashier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small text-muted mb-1">Payment Method</label>
          <CustomSelect
            value={paymentFilter}
            onChange={setPaymentFilter}
            options={[
              { value: 'ALL', label: 'All Methods' },
              { value: 'CASH', label: 'Cash' },
              { value: 'UPI', label: 'UPI' },
              { value: 'CARD', label: 'Card' },
              { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
              { value: 'SPLIT', label: 'Split (Cash+UPI)' },
            ]}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small text-muted mb-1">From Date</label>
          <input
            type="date"
            className="form-control bis-input-31"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small text-muted mb-1">To Date</label>
          <input
            type="date"
            className="form-control bis-input-31"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-2 text-md-end">
          <ActionTriggerButton
            label="Export CSV"
            icon={<i className="bi bi-download" />}
            variant="outline"
            onTrigger={handleExportCsv}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <i className="bi bi-receipt fs-1 d-block mb-2 opacity-50" />
          <div className="fw-semibold">No sales invoices found</div>
          <small>Completed POS bills will appear here automatically.</small>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.83rem' }}>
            <thead className="table-light">
              <tr>
                <th>Invoice #</th>
                <th>Date & Time</th>
                <th>Customer</th>
                <th>Cashier</th>
                <th className="text-center">Items</th>
                <th className="text-end">Subtotal</th>
                <th className="text-end">Discount</th>
                <th className="text-end">GST</th>
                <th className="text-end">Grand Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="fw-semibold" style={{ color: '#02311F' }}>
                    {s.invoiceNumber}
                  </td>
                  <td>{new Date(s.dateTime).toLocaleString('en-IN')}</td>
                  <td>{s.customerName}</td>
                  <td>{s.cashierName}</td>
                  <td className="text-center">{s.totalItems}</td>
                  <td className="text-end">₹{s.subtotal.toFixed(2)}</td>
                  <td className="text-end text-danger">-₹{(s.itemDiscount + s.billDiscount).toFixed(2)}</td>
                  <td className="text-end">₹{s.gstAmount.toFixed(2)}</td>
                  <td className="text-end fw-bold" style={{ color: '#055c35' }}>
                    ₹{s.grandTotal.toFixed(2)}
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border">{s.paymentMethod}</span>
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)',
                        borderRadius: '2px',
                        fontWeight: 500,
                      }}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="bis-table-action-btn"
                        onClick={() => onViewInvoice(s)}
                        title="View / Print Invoice"
                      >
                        <i className="bi bi-eye" />
                      </button>
                      <button
                        type="button"
                        className="bis-table-action-btn"
                        onClick={() => onViewInvoice(s)}
                        title="Reprint Receipt"
                      >
                        <i className="bi bi-printer" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
