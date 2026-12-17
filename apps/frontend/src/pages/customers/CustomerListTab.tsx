import React, { useMemo, useState } from 'react';
import { CustomerProfile } from '../../types/customer';
import { SalesInvoice } from '../../types/billing';
import { CustomSelect } from '../../components/common/CustomSelect';

interface CustomerListTabProps {
  customers: CustomerProfile[];
  sales: SalesInvoice[];
  onViewProfile: (customer: CustomerProfile) => void;
  onEditCustomer: (customer: CustomerProfile) => void;
  onToggleStatus: (customer: CustomerProfile) => void;
}

export const CustomerListTab: React.FC<CustomerListTabProps> = ({
  customers,
  sales,
  onViewProfile,
  onEditCustomer,
  onToggleStatus,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NAME_ASC');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const enriched = useMemo(() => {
    return customers.map((c) => {
      const custSales = sales.filter((s) => s.customerId === c.id);
      const totalAmount = custSales.reduce((s, inv) => s + inv.grandTotal, 0);
      const lastDate = custSales[0]?.dateTime || '';
      return {
        ...c,
        totalPurchases: custSales.length,
        totalAmount,
        lastDate,
      };
    });
  }, [customers, sales]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter((c) => {
      if (statusFilter !== 'ALL' && (c.status || 'Active') !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'AMOUNT_DESC') return b.totalAmount - a.totalAmount;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [enriched, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="bis-card p-3">
      <div className="row g-2 align-items-end mb-3">
        <div className="col-12 col-md-5">
          <label className="form-label small text-muted mb-1">
            Search Name, Mobile, or Customer ID
          </label>
          <input
            type="text"
            className="form-control bis-input-31"
            placeholder="Search customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="col-6 col-md-3">
          <label className="form-label small text-muted mb-1">Status</label>
          <CustomSelect
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />
        </div>
        <div className="col-6 col-md-4">
          <label className="form-label small text-muted mb-1">Sort By</label>
          <CustomSelect
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'NAME_ASC', label: 'Name (A-Z)' },
              { value: 'AMOUNT_DESC', label: 'Purchase Amount (High-Low)' },
            ]}
          />
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.82rem' }}>
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Customer Name</th>
              <th>Mobile</th>
              <th>City</th>
              <th className="text-center">Bills</th>
              <th className="text-end">Total Spent</th>
              <th className="text-end">Outstanding</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((c) => (
              <tr key={c.id}>
                <td className="text-muted">{c.id}</td>
                <td className="fw-semibold" style={{ color: '#02311F' }}>
                  {c.name}
                </td>
                <td>{c.mobile}</td>
                <td>{c.city || '—'}</td>
                <td className="text-center">{c.totalPurchases}</td>
                <td className="text-end fw-semibold" style={{ color: '#055c35' }}>
                  ₹{c.totalAmount.toFixed(2)}
                </td>
                <td className="text-end text-danger">
                  ₹{(c.openingBalance || 0).toFixed(2)}
                </td>
                <td>
                  <span
                    className={`badge ${
                      c.status === 'Inactive' ? 'bg-secondary' : 'bg-success'
                    }`}
                    style={{ borderRadius: '2px', fontWeight: 500 }}
                  >
                    {c.status || 'Active'}
                  </span>
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      type="button"
                      className="bis-table-action-btn"
                      onClick={() => onViewProfile(c)}
                      title="View Profile"
                    >
                      <i className="bi bi-eye" />
                    </button>
                    <button
                      type="button"
                      className="bis-table-action-btn"
                      onClick={() => onEditCustomer(c)}
                      title="Edit Customer"
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    {c.id !== 'cust-walkin' && (
                      <button
                        type="button"
                        className="bis-table-action-btn bis-table-action-btn-danger"
                        onClick={() => onToggleStatus(c)}
                        title={c.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                      >
                        <i className="bi bi-slash-circle" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3 small">
          <span className="text-muted">
            Page {page} of {totalPages}
          </span>
          <div className="btn-group btn-group-sm">
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
