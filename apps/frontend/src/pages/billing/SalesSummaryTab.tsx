import React, { useMemo } from 'react';
import { paymentLabel, SalesInvoice } from '../../types/billing';

interface SalesSummaryTabProps {
  sales: SalesInvoice[];
  onViewInvoice: (invoice: SalesInvoice) => void;
}

export const SalesSummaryTab: React.FC<SalesSummaryTabProps> = ({ sales, onViewInvoice }) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const todaySales = sales.filter((s) => s.dateTime.slice(0, 10) === todayStr);
    const totalSales = todaySales.reduce((sum, s) => sum + s.grandTotal, 0);
    const billCount = todaySales.length;
    const cashSales = todaySales
      .filter((s) => paymentLabel(s.paymentMethod) === 'Cash')
      .reduce((sum, s) => sum + s.grandTotal, 0);
    const upiSales = todaySales
      .filter((s) => s.paymentMethod === 'UPI')
      .reduce((sum, s) => sum + s.grandTotal, 0);
    const cardSales = todaySales
      .filter((s) => paymentLabel(s.paymentMethod) === 'Card')
      .reduce((sum, s) => sum + s.grandTotal, 0);
    const avgBill = billCount > 0 ? totalSales / billCount : 0;

    // Top selling products across all sales
    const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
    sales.forEach((s) => {
      s.items.forEach((item) => {
        const prev = productMap.get(item.productId) || {
          name: item.productName,
          qty: 0,
          revenue: 0,
        };
        prev.qty += item.quantity;
        prev.revenue += item.itemTotal;
        productMap.set(item.productId, prev);
      });
    });
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalSales,
      billCount,
      cashSales,
      upiSales,
      cardSales,
      avgBill,
      topProducts,
    };
  }, [sales, todayStr]);

  const cards = [
    {
      label: "Today's Total Sales",
      value: `₹${stats.totalSales.toFixed(2)}`,
      icon: 'bi-currency-rupee',
      featured: true,
    },
    {
      label: "Today's Bills",
      value: String(stats.billCount),
      icon: 'bi-receipt',
      featured: false,
    },
    {
      label: 'Cash Sales (Today)',
      value: `₹${stats.cashSales.toFixed(2)}`,
      icon: 'bi-cash-stack',
      featured: false,
    },
    {
      label: 'UPI Sales (Today)',
      value: `₹${stats.upiSales.toFixed(2)}`,
      icon: 'bi-qr-code-scan',
      featured: false,
    },
    {
      label: 'Card Sales (Today)',
      value: `₹${stats.cardSales.toFixed(2)}`,
      icon: 'bi-credit-card',
      featured: false,
    },
    {
      label: 'Avg. Bill Value',
      value: `₹${stats.avgBill.toFixed(2)}`,
      icon: 'bi-graph-up-arrow',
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

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="bis-card p-3 h-100">
            <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
              Recent Transactions
            </h6>
            {sales.length === 0 ? (
              <div className="text-muted small py-4 text-center">No transactions recorded yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: '0.82rem' }}>
                  <thead className="table-light">
                    <tr>
                      <th>Invoice #</th>
                      <th>Customer</th>
                      <th>Method</th>
                      <th className="text-end">Total</th>
                      <th className="text-end">View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.slice(0, 6).map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold">{s.invoiceNumber}</td>
                        <td>{s.customerName}</td>
                        <td>{paymentLabel(s.paymentMethod)}</td>
                        <td className="text-end fw-semibold" style={{ color: '#055c35' }}>
                          ₹{s.grandTotal.toFixed(2)}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="bis-table-action-btn"
                            onClick={() => onViewInvoice(s)}
                          >
                            <i className="bi bi-eye" />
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

        <div className="col-12 col-lg-5">
          <div className="bis-card p-3 h-100">
            <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
              Top Selling Products
            </h6>
            {stats.topProducts.length === 0 ? (
              <div className="text-muted small py-4 text-center">No product sales data yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {stats.topProducts.map((p, idx) => (
                  <div
                    key={p.name}
                    className="d-flex justify-content-between align-items-center p-2 rounded border bg-light"
                  >
                    <div>
                      <span className="badge bg-success me-2">#{idx + 1}</span>
                      <span className="fw-semibold small">{p.name}</span>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        Sold Qty: {p.qty}
                      </div>
                    </div>
                    <div className="fw-bold" style={{ color: '#055c35' }}>
                      ₹{p.revenue.toFixed(2)}
                    </div>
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
