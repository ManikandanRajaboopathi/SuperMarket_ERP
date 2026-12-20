import React, { useState } from 'react';
import { HeldBill } from '../../types/billing';
import { calculateBill } from '../../services/billingService';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface HeldBillsTabProps {
  heldBills: HeldBill[];
  onResumeBill: (bill: HeldBill) => void;
  onDeleteHeldBill: (id: string) => void;
}

export const HeldBillsTab: React.FC<HeldBillsTabProps> = ({
  heldBills,
  onResumeBill,
  onDeleteHeldBill,
}) => {
  const [search, setSearch] = useState('');

  const filtered = heldBills.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.customerName.toLowerCase().includes(q) ||
      (b.reason || '').toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bis-card p-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h6 className="fw-semibold mb-0" style={{ color: '#02311F' }}>
            Held Bills ({heldBills.length})
          </h6>
          <small className="text-muted">
            Holding a bill does not deduct inventory stock until payment is confirmed.
          </small>
        </div>
        <div style={{ minWidth: '240px' }}>
          <input
            type="text"
            className="form-control bis-input-31"
            placeholder="Search held bills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <i className="bi bi-pause-circle fs-1 d-block mb-2 opacity-50" />
          <div className="fw-semibold">No held bills found</div>
          <small>Use F4 or "Hold Bill" in POS Billing to park an active cart.</small>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.84rem' }}>
            <thead className="table-light">
              <tr>
                <th>Hold ID</th>
                <th>Held At</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Est. Total</th>
                <th>Reason</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((bill) => {
                const estTotal = calculateBill(bill.items, bill.billDiscount ?? 0, bill.discountType).grandTotal;
                return (
                  <tr key={bill.id}>
                    <td className="fw-semibold">{bill.id}</td>
                    <td>{new Date(bill.heldAt).toLocaleString('en-IN')}</td>
                    <td>{bill.customerName}</td>
                    <td>{bill.items.length} items</td>
                    <td className="fw-semibold" style={{ color: '#055c35' }}>
                      ₹{estTotal.toFixed(2)}
                    </td>
                    <td className="text-muted">{bill.reason || '—'}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <ActionTriggerButton
                          label="Resume"
                          icon={<i className="bi bi-play-fill" />}
                          variant="primary"
                          onTrigger={() => onResumeBill(bill)}
                        />
                        <button
                          type="button"
                          className="bis-table-action-btn bis-table-action-btn-danger"
                          onClick={() => onDeleteHeldBill(bill.id)}
                          title="Delete Held Bill"
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
