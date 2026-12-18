import React, { useMemo, useState } from 'react';
import { SalesReturnRecord } from '../../types/salesReturn';
import { CustomSelect } from '../../components/common/CustomSelect';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface ReturnHistoryTabProps {
  returns: SalesReturnRecord[];
  onViewReceipt: (record: SalesReturnRecord) => void;
}

export const ReturnHistoryTab: React.FC<ReturnHistoryTabProps> = ({
  returns,
  onViewReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (statusFilter !== 'ALL' && r.refundStatus !== statusFilter) return false;
      if (dateFrom && r.returnDate.slice(0, 10) < dateFrom) return false;
      if (dateTo && r.returnDate.slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return (
        r.returnNumber.toLowerCase().includes(q) ||
        r.originalInvoiceNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q)
      );
    });
  }, [returns, search, statusFilter, dateFrom, dateTo]);

  const handleExportCsv = () => {
    const headers = [
      'Return Number',
      'Original Invoice',
      'Return Date',
      'Customer',
      'Products',
      'Return Amount',
      'Refund Method',
      'Refund Status',
      'Processed By',
    ];
    const rows = filtered.map((r) => [
      r.returnNumber,
      r.originalInvoiceNumber,
      new Date(r.returnDate).toLocaleString('en-IN'),
      `"${r.customerName}"`,
      r.items.length,
      r.refundAmount.toFixed(2),
      r.refundMethod,
      r.refundStatus,
      `"${r.cashierName}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaazhi-sales-returns-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bis-card p-3">
      <div className="row g-2 align-items-end mb-3">
        <div className="col-12 col-md-4">
          <label className="form-label small text-muted mb-1">
            Search Return # / Invoice # / Customer
          </label>
          <input
            type="text"
            className="form-control bis-input-31"
            placeholder="RET-..., INV-..., customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small text-muted mb-1">Refund Status</label>
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Partially Refunded', label: 'Partially Refunded' },
              { value: 'Rejected', label: 'Rejected' },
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
          <i className="bi bi-arrow-return-left fs-1 d-block mb-2 opacity-50" />
          <div className="fw-semibold">No sales return records found</div>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.83rem' }}>
            <thead className="table-light">
              <tr>
                <th>Return #</th>
                <th>Orig. Invoice #</th>
                <th>Return Date</th>
                <th>Customer</th>
                <th className="text-center">Products</th>
                <th className="text-end">Return Amount</th>
                <th>Refund Method</th>
                <th>Status</th>
                <th>Processed By</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="fw-semibold" style={{ color: '#02311F' }}>
                    {r.returnNumber}
                  </td>
                  <td>{r.originalInvoiceNumber}</td>
                  <td>{new Date(r.returnDate).toLocaleString('en-IN')}</td>
                  <td>{r.customerName}</td>
                  <td className="text-center">{r.items.length}</td>
                  <td className="text-end fw-bold" style={{ color: '#055c35' }}>
                    ₹{r.refundAmount.toFixed(2)}
                  </td>
                  <td>{r.refundMethod}</td>
                  <td>
                    <span
                      className={`badge ${
                        r.refundStatus === 'Completed'
                          ? 'bg-success'
                          : r.refundStatus === 'Pending'
                          ? 'bg-warning text-dark'
                          : 'bg-danger'
                      }`}
                      style={{ borderRadius: '2px', fontWeight: 500 }}
                    >
                      {r.refundStatus}
                    </span>
                  </td>
                  <td>{r.cashierName}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="bis-table-action-btn"
                        onClick={() => onViewReceipt(r)}
                        title="View / Print Receipt"
                      >
                        <i className="bi bi-eye" />
                      </button>
                      <button
                        type="button"
                        className="bis-table-action-btn"
                        onClick={() => onViewReceipt(r)}
                        title="Print Return Receipt"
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
