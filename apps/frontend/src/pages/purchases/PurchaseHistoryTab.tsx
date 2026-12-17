import { useMemo, useState } from 'react';
import { Eye, Pencil, Printer } from 'lucide-react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { PurchaseInvoice, Supplier } from '../../types/purchase';

interface PurchaseHistoryTabProps {
  purchases: PurchaseInvoice[];
  suppliers: Supplier[];
  onEditPurchase: (invoice: PurchaseInvoice) => void;
}

export function PurchaseHistoryTab({
  purchases,
  suppliers,
  onEditPurchase,
}: PurchaseHistoryTabProps) {
  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewing, setViewing] = useState<PurchaseInvoice | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return purchases.filter((p) => {
      if (
        q &&
        !p.invoiceNumber.toLowerCase().includes(q) &&
        !p.supplierName.toLowerCase().includes(q) &&
        !p.supplierInvoiceNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (supplierFilter && p.supplierId !== supplierFilter) return false;
      if (statusFilter && p.paymentStatus !== statusFilter) return false;
      return true;
    });
  }, [purchases, search, supplierFilter, statusFilter]);

  const exportCsv = () => {
    const header =
      'Invoice #,Date,Supplier,Items,Subtotal,GST,Grand Total,Paid,Balance,Status';
    const lines = filtered.map(
      (p) =>
        `"${p.invoiceNumber}","${p.purchaseDate}","${p.supplierName}",${p.items.length},${p.subtotal},${p.gstAmount},${p.grandTotal},${p.paidAmount},${p.balanceAmount},"${p.paymentStatus}"`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yaazhi-purchases-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bis-card p-3">
      <div className="row g-2 mb-3 align-items-center">
        <div className="col-12 col-md-4">
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Search invoice # or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-3">
          <CustomSelect
            value={supplierFilter}
            onChange={setSupplierFilter}
            options={[
              { value: '', label: 'All Suppliers' },
              ...suppliers.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
        </div>
        <div className="col-6 col-md-3">
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: '', label: 'All Status' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Partially Paid', label: 'Partially Paid' },
              { value: 'Unpaid', label: 'Unpaid' },
            ]}
          />
        </div>
        <div className="col-12 col-md-2 text-end">
          <button
            type="button"
            className="btn btn-sm bis-ai-btn-outline w-100"
            onClick={exportCsv}
          >
            <i className="bi bi-download me-1" />
            Export CSV
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-secondary small">
          No purchase invoices found.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Supplier</th>
                <th>Items</th>
                <th>Subtotal</th>
                <th>GST</th>
                <th>Grand Total</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="font-monospace fw-semibold">{p.invoiceNumber}</td>
                  <td>{p.purchaseDate}</td>
                  <td className="fw-semibold">{p.supplierName}</td>
                  <td>{p.items.length}</td>
                  <td>₹{p.subtotal.toFixed(2)}</td>
                  <td>₹{p.gstAmount.toFixed(2)}</td>
                  <td className="fw-bold">₹{p.grandTotal.toFixed(2)}</td>
                  <td className="text-success">₹{p.paidAmount.toFixed(2)}</td>
                  <td className="text-danger">₹{p.balanceAmount.toFixed(2)}</td>
                  <td>
                    <span
                      className="badge fw-medium"
                      style={{
                        borderRadius: 2,
                        color: '#ffffff',
                        background:
                          p.paymentStatus === 'Paid'
                            ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                            : p.paymentStatus === 'Partially Paid'
                              ? 'radial-gradient(ellipse at center, #f8aa25 0%, #c78005 100%)'
                              : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                      }}
                    >
                      {p.paymentStatus}
                    </span>
                  </td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm bis-table-action-btn me-1"
                      title="View"
                      onClick={() => setViewing(p)}
                    >
                      <Eye size={14} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm bis-table-action-btn bis-table-action-edit me-1"
                      title="Edit"
                      onClick={() => onEditPurchase(p)}
                    >
                      <Pencil size={14} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm bis-table-action-btn"
                      title="Print"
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

      {viewing && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
                <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
                  Purchase Invoice {viewing.invoiceNumber}
                </h5>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
                >
                  <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
                </button>
              </div>
              <div className="modal-body small">
                <p className="mb-2">
                  <strong>Supplier:</strong> {viewing.supplierName} &bull;{' '}
                  <strong>Date:</strong> {viewing.purchaseDate} &bull;{' '}
                  <strong>Method:</strong> {viewing.paymentMethod}
                </p>
                <div className="table-responsive">
                  <table className="table table-sm table-bordered mb-2">
                    <thead className="table-light">
                      <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>GST</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewing.items.map((it) => (
                        <tr key={it.productId}>
                          <td>{it.productName}</td>
                          <td>{it.quantity}</td>
                          <td>₹{it.purchasePrice.toFixed(2)}</td>
                          <td>₹{it.taxAmount.toFixed(2)}</td>
                          <td className="fw-semibold">₹{it.totalAmount.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="text-end fw-bold">Grand Total: ₹{viewing.grandTotal.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
