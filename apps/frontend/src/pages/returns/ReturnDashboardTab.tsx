import React, { useMemo } from 'react';
import { SalesReturnRecord } from '../../types/salesReturn';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface ReturnDashboardTabProps {
  returns: SalesReturnRecord[];
  onCreateReturn: () => void;
  onViewHistory: () => void;
  onViewReceipt: (record: SalesReturnRecord) => void;
  canCreate?: boolean;
}

export const ReturnDashboardTab: React.FC<ReturnDashboardTabProps> = ({
  returns,
  onCreateReturn,
  onViewHistory,
  onViewReceipt,
  canCreate = true,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const totalReturns = returns.length;
    const todaysReturns = returns.filter((r) => r.returnDate.slice(0, 10) === todayStr).length;
    const totalRefundAmount = returns
      .filter((r) => r.refundStatus !== 'Rejected')
      .reduce((s, r) => s + r.refundAmount, 0);
    const pendingRefunds = returns
      .filter((r) => r.refundStatus === 'Pending')
      .reduce((s, r) => s + r.refundAmount, 0);
    const totalReturnedProducts = returns.reduce(
      (s, r) => s + r.items.reduce((isum, i) => isum + i.returnQty, 0),
      0,
    );
    const damagedQty = returns.reduce(
      (s, r) =>
        s +
        r.items
          .filter((i) => i.condition === 'Damaged')
          .reduce((isum, i) => isum + i.returnQty, 0),
      0,
    );

    // Reason breakdown
    const reasonMap = new Map<string, number>();
    returns.forEach((r) =>
      r.items.forEach((i) => {
        reasonMap.set(i.reason, (reasonMap.get(i.reason) || 0) + i.returnQty);
      }),
    );

    return {
      totalReturns,
      todaysReturns,
      totalRefundAmount,
      pendingRefunds,
      totalReturnedProducts,
      damagedQty,
      reasons: Array.from(reasonMap.entries()),
    };
  }, [returns, todayStr]);

  const cards = [
    {
      label: 'Total Sales Returns',
      value: String(stats.totalReturns),
      icon: 'bi-arrow-return-left',
      featured: true,
    },
    {
      label: "Today's Returns",
      value: String(stats.todaysReturns),
      icon: 'bi-calendar-check',
      featured: false,
    },
    {
      label: 'Total Refund Amount',
      value: `₹${stats.totalRefundAmount.toFixed(2)}`,
      icon: 'bi-cash-coin',
      featured: false,
    },
    {
      label: 'Pending Refunds',
      value: `₹${stats.pendingRefunds.toFixed(2)}`,
      icon: 'bi-hourglass-split',
      featured: false,
    },
    {
      label: 'Returned Products',
      value: String(stats.totalReturnedProducts),
      icon: 'bi-box-seam',
      featured: false,
    },
    {
      label: 'Damaged Qty',
      value: String(stats.damagedQty),
      icon: 'bi-exclamation-triangle',
      featured: false,
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <div className="row g-3">
        {cards.map((c) => (
          <div key={c.label} className="col-6 col-md-4 col-xl-2">
            <div
              className="bis-card p-3 h-100"
              style={
                c.featured
                  ? {
                      background:
                        'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)',
                      color: '#fff',
                    }
                  : undefined
              }
            >
              <div className="d-flex justify-content-between align-items-start mb-2">
                <small className={c.featured ? 'text-white-50' : 'text-muted'}>{c.label}</small>
                <i
                  className={`bi ${c.icon} fs-5`}
                  style={{ color: c.featured ? '#F8AA25' : '#055c35' }}
                />
              </div>
              <div className="fs-5 fw-bold">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bis-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="fw-semibold" style={{ color: '#02311F' }}>
          Quick Actions
        </div>
        <div className="d-flex flex-wrap gap-2">
          {canCreate && (
            <ActionTriggerButton
              label="Create New Return"
              icon={<i className="bi bi-plus-circle" />}
              variant="primary"
              onTrigger={onCreateReturn}
            />
          )}
          <ActionTriggerButton
            label="Return History"
            icon={<i className="bi bi-clock-history" />}
            variant="outline"
            onTrigger={onViewHistory}
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-8">
          <div className="bis-card p-3 h-100">
            <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
              Recent Sales Returns
            </h6>
            {returns.length === 0 ? (
              <div className="text-center py-4 text-muted small">No sales returns recorded yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.83rem' }}>
                  <thead className="table-light">
                    <tr>
                      <th>Return #</th>
                      <th>Orig. Invoice #</th>
                      <th>Customer</th>
                      <th>Return Date</th>
                      <th className="text-end">Return Amount</th>
                      <th>Status</th>
                      <th className="text-end">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.slice(0, 6).map((r) => (
                      <tr key={r.id}>
                        <td className="fw-semibold" style={{ color: '#02311F' }}>
                          {r.returnNumber}
                        </td>
                        <td>{r.originalInvoiceNumber}</td>
                        <td>{r.customerName}</td>
                        <td>{new Date(r.returnDate).toLocaleDateString('en-IN')}</td>
                        <td className="text-end fw-bold" style={{ color: '#055c35' }}>
                          ₹{r.refundAmount.toFixed(2)}
                        </td>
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
                        <td className="text-end">
                          <button
                            type="button"
                            className="bis-table-action-btn"
                            onClick={() => onViewReceipt(r)}
                          >
                            <i className="bi bi-printer" />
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

        <div className="col-12 col-lg-4">
          <div className="bis-card p-3 h-100">
            <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
              Return Reasons Analysis
            </h6>
            {stats.reasons.length === 0 ? (
              <div className="text-muted small py-4 text-center">No return reason data yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {stats.reasons.map(([reason, qty]) => (
                  <div
                    key={reason}
                    className="d-flex justify-content-between align-items-center p-2 rounded border bg-light"
                  >
                    <span className="small fw-semibold">{reason}</span>
                    <span className="badge bg-success">{qty} qty</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
