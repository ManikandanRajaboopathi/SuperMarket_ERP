import React, { useMemo } from 'react';
import { CustomerProfile } from '../../types/customer';
import { SalesInvoice } from '../../types/billing';

interface CustomerReportsTabProps {
  customers: CustomerProfile[];
  sales: SalesInvoice[];
}

export const CustomerReportsTab: React.FC<CustomerReportsTabProps> = ({
  customers,
  sales,
}) => {
  const topCustomers = useMemo(() => {
    return customers
      .map((c) => {
        const custSales = sales.filter((s) => s.customerId === c.id);
        const spent = custSales.reduce((sum, i) => sum + i.grandTotal, 0);
        return { ...c, bills: custSales.length, spent };
      })
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 10);
  }, [customers, sales]);

  return (
    <div className="bis-card p-3">
      <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
        Top Customers by Purchase Value
      </h6>
      <div className="table-responsive">
        <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: '0.83rem' }}>
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Customer Name</th>
              <th>Mobile</th>
              <th className="text-center">Bills</th>
              <th className="text-end">Total Purchase</th>
              <th className="text-end">Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {topCustomers.map((c, idx) => (
              <tr key={c.id}>
                <td>{idx + 1}</td>
                <td className="fw-semibold">{c.name}</td>
                <td>{c.mobile}</td>
                <td className="text-center">{c.bills}</td>
                <td className="text-end fw-bold text-success">₹{c.spent.toFixed(2)}</td>
                <td className="text-end text-danger">₹{(c.openingBalance || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
