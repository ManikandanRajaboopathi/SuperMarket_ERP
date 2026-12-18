import { useMemo, useState } from 'react';
import { Ban, CheckCircle, Eye, Pencil } from 'lucide-react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { PurchaseInvoice, Supplier, SupplierPayment } from '../../types/purchase';

interface SupplierManagementTabProps {
  suppliers: Supplier[];
  purchases: PurchaseInvoice[];
  payments: SupplierPayment[];
  onAddSupplier: () => void;
  onEditSupplier: (supplier: Supplier) => void;
  onToggleActive: (supplier: Supplier) => void;
}

export function SupplierManagementTab({
  suppliers,
  purchases,
  payments,
  onAddSupplier,
  onEditSupplier,
  onToggleActive,
}: SupplierManagementTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return suppliers.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.code.toLowerCase().includes(q) &&
        !s.mobile.includes(q) &&
        !(s.city || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter === 'active' && !s.active) return false;
      if (statusFilter === 'inactive' && s.active) return false;
      return true;
    });
  }, [suppliers, search, statusFilter]);

  return (
    <div className="bis-card p-3">
      <div className="row g-2 mb-3 align-items-center">
        <div className="col-12 col-md-5">
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Search supplier by name, ID, mobile or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-3">
          <CustomSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as typeof statusFilter)}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>
        <div className="col-6 col-md-4 text-end">
          <button type="button" className="btn btn-sm btn-primary bis-ai-btn" onClick={onAddSupplier}>
            <i className="bi bi-plus-lg me-1" />
            Add Supplier
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-secondary small">No suppliers found.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Supplier ID</th>
                <th>Supplier Name</th>
                <th>Contact</th>
                <th>Email</th>
                <th>GSTIN</th>
                <th>City</th>
                <th>Total Purchase</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="font-monospace fw-semibold">{s.code}</td>
                  <td>
                    <div className="fw-semibold">{s.name}</div>
                    {s.contactPerson && <div className="text-secondary">{s.contactPerson}</div>}
                  </td>
                  <td>{s.mobile}</td>
                  <td>{s.email || '-'}</td>
                  <td className="font-monospace">{s.gstin || '-'}</td>
                  <td>{s.city || '-'}</td>
                  <td>₹{s.totalPurchase.toFixed(2)}</td>
                  <td className="fw-semibold text-danger">₹{s.outstandingAmount.toFixed(2)}</td>
                  <td>
                    <span
                      className="badge fw-medium"
                      style={{
                        borderRadius: 2,
                        color: '#ffffff',
                        background: s.active
                          ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                          : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                      }}
                    >
                      {s.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm bis-table-action-btn me-1"
                      title="View Details"
                      onClick={() => setViewingSupplier(s)}
                    >
                      <Eye size={14} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm bis-table-action-btn bis-table-action-edit me-1"
                      title="Edit"
                      onClick={() => onEditSupplier(s)}
                    >
                      <Pencil size={14} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm bis-table-action-btn ${
                        s.active ? 'bis-table-action-danger' : 'bis-table-action-success'
                      }`}
                      title={s.active ? 'Deactivate' : 'Activate'}
                      onClick={() => onToggleActive(s)}
                    >
                      {s.active ? <Ban size={14} strokeWidth={1.8} /> : <CheckCircle size={14} strokeWidth={1.8} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Supplier Details & History Modal */}
      {viewingSupplier && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
                <h5 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
                  {viewingSupplier.name} ({viewingSupplier.code})
                </h5>
                <button
                  type="button"
                  onClick={() => setViewingSupplier(null)}
                  className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
                >
                  <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
                </button>
              </div>
              <div className="modal-body small">
                <div className="row g-2 mb-3">
                  <div className="col-6 col-md-3">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Mobile</div>
                      <div className="fw-semibold">{viewingSupplier.mobile}</div>
                    </div>
                  </div>
                  <div className="col-6 col-md-3">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">GSTIN</div>
                      <div className="fw-semibold font-monospace">{viewingSupplier.gstin || '-'}</div>
                    </div>
                  </div>
                  <div className="col-6 col-md-3">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Total Purchase</div>
                      <div className="fw-bold">₹{viewingSupplier.totalPurchase.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="col-6 col-md-3">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Outstanding</div>
                      <div className="fw-bold text-danger">
                        ₹{viewingSupplier.outstandingAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                <h6 className="fw-bold mb-2">Purchase History</h6>
                <div className="table-responsive mb-3">
                  <table className="table table-sm table-bordered mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Invoice #</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Paid</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases.filter((p) => p.supplierId === viewingSupplier.id).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center text-secondary">
                            No purchases recorded yet.
                          </td>
                        </tr>
                      ) : (
                        purchases
                          .filter((p) => p.supplierId === viewingSupplier.id)
                          .map((p) => (
                            <tr key={p.id}>
                              <td className="font-monospace">{p.invoiceNumber}</td>
                              <td>{p.purchaseDate}</td>
                              <td>₹{p.grandTotal.toFixed(2)}</td>
                              <td>₹{p.paidAmount.toFixed(2)}</td>
                              <td>{p.paymentStatus}</td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>

                <h6 className="fw-bold mb-2">Payment History</h6>
                <div className="table-responsive">
                  <table className="table table-sm table-bordered mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Receipt #</th>
                        <th>Date</th>
                        <th>Method</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.filter((pm) => pm.supplierId === viewingSupplier.id).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-secondary">
                            No payments recorded yet.
                          </td>
                        </tr>
                      ) : (
                        payments
                          .filter((pm) => pm.supplierId === viewingSupplier.id)
                          .map((pm) => (
                            <tr key={pm.id}>
                              <td className="font-monospace">{pm.receiptNumber}</td>
                              <td>{pm.paymentDate}</td>
                              <td>{pm.paymentMethod}</td>
                              <td className="fw-semibold text-success">₹{pm.amount.toFixed(2)}</td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
