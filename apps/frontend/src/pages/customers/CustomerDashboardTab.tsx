import React, { useMemo } from 'react';
import { CustomerPaymentRecord, CustomerProfile } from '../../types/customer';
import { SalesInvoice } from '../../types/billing';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface CustomerDashboardTabProps {
  customers: CustomerProfile[];
  sales: SalesInvoice[];
  payments: CustomerPaymentRecord[];
  onAddCustomer: () => void;
  onImportCustomers: () => void;
  onExportCustomers: () => void;
  onViewReports: () => void;
  onViewProfile: (customer: CustomerProfile) => void;
}

export const CustomerDashboardTab: React.FC<CustomerDashboardTabProps> = ({
  customers,
  sales,
  onAddCustomer,
  onImportCustomers,
  onExportCustomers,
  onViewReports,
  onViewProfile,
}) => {
  const monthPrefix = new Date().toISOString().slice(0, 7);

  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status !== 'Inactive').length;
    const newThisMonth = customers.filter(
      (c) => (c.createdAt || '').slice(0, 7) === monthPrefix,
    ).length;
    const withOutstanding = customers.filter((c) => (c.openingBalance || 0) > 0).length;
    return { total, active, newThisMonth, withOutstanding };
  }, [customers, monthPrefix]);

  const cards = [
    { label: 'Total Customers', value: String(stats.total), icon: 'bi-people-fill', featured: true },
    { label: 'Active Customers', value: String(stats.active), icon: 'bi-person-check-fill', featured: false },
    { label: 'New This Month', value: String(stats.newThisMonth), icon: 'bi-person-plus-fill', featured: false },
    { label: 'With Outstanding', value: String(stats.withOutstanding), icon: 'bi-wallet2', featured: false },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <div className="row g-3">
        {cards.map((c) => (
          <div key={c.label} className="col-6 col-md-3">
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
              <div className="fs-4 fw-bold">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bis-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="fw-semibold" style={{ color: '#02311F' }}>
          Quick Actions
        </div>
        <div className="d-flex flex-wrap gap-2">
          <ActionTriggerButton
            label="Add New Customer"
            icon={<i className="bi bi-person-plus" />}
            variant="primary"
            onTrigger={onAddCustomer}
          />
          <ActionTriggerButton
            label="Import CSV"
            icon={<i className="bi bi-upload" />}
            variant="outline"
            onTrigger={onImportCustomers}
          />
          <ActionTriggerButton
            label="Export CSV"
            icon={<i className="bi bi-download" />}
            variant="outline"
            onTrigger={onExportCustomers}
          />
          <ActionTriggerButton
            label="Customer Reports"
            icon={<i className="bi bi-bar-chart" />}
            variant="outline"
            onTrigger={onViewReports}
          />
        </div>
      </div>

      <div className="bis-card p-3">
        <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
          Recent Customers
        </h6>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.83rem' }}>
            <thead className="table-light">
              <tr>
                <th>Customer Name</th>
                <th>Mobile Number</th>
                <th className="text-center">Total Purchases</th>
                <th>Last Purchase Date</th>
                <th>Status</th>
                <th className="text-end">Profile</th>
              </tr>
            </thead>
            <tbody>
              {customers.slice(0, 8).map((cust) => {
                const custSales = sales.filter((s) => s.customerId === cust.id);
                const lastDate = custSales[0]?.dateTime;
                return (
                  <tr key={cust.id}>
                    <td className="fw-semibold" style={{ color: '#02311F' }}>
                      {cust.name}
                    </td>
                    <td>{cust.mobile}</td>
                    <td className="text-center">{custSales.length}</td>
                    <td>{lastDate ? new Date(lastDate).toLocaleDateString('en-IN') : '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          cust.status === 'Inactive' ? 'bg-secondary' : 'bg-success'
                        }`}
                        style={{ borderRadius: '2px', fontWeight: 500 }}
                      >
                        {cust.status || 'Active'}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="bis-table-action-btn"
                        onClick={() => onViewProfile(cust)}
                        title="View Customer Profile"
                      >
                        <i className="bi bi-eye" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
