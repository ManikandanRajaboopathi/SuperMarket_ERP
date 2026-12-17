import { FormEvent, useState } from 'react';
import { Pencil } from 'lucide-react';
import { Product, ProductCategory } from '../../types/product';

interface CategoryManagementTabProps {
  categories: ProductCategory[];
  products: Product[];
  onSaveCategory: (cat: Omit<ProductCategory, 'id'>, editId?: string) => void;
}

export function CategoryManagementTab({
  categories,
  products,
  onSaveCategory,
}: CategoryManagementTabProps) {
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveCategory({ name: name.trim(), description: description.trim(), active }, editId);
    setEditId(undefined);
    setName('');
    setDescription('');
    setActive(true);
  };

  const startEdit = (cat: ProductCategory) => {
    setEditId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setActive(cat.active);
  };

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-4">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            {editId ? 'Edit Category' : 'Add Category'}
          </h6>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-medium">
                Category Name <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Dairy & Beverages"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Description</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Short category description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="form-check form-switch mb-3">
              <input
                id="catActiveSwitch"
                type="checkbox"
                className="form-check-input"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              <label className="form-check-label small" htmlFor="catActiveSwitch">
                Active Status
              </label>
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm bis-ai-btn flex-grow-1">
                {editId ? 'Update Category' : 'Add Category'}
              </button>
              {editId && (
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn-outline"
                  onClick={() => {
                    setEditId(undefined);
                    setName('');
                    setDescription('');
                    setActive(true);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Product Categories
          </h6>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const count = products.filter((p) => p.categoryId === cat.id).length;
                  return (
                    <tr key={cat.id}>
                      <td className="fw-semibold">{cat.name}</td>
                      <td className="text-secondary">{cat.description || '-'}</td>
                      <td>
                        <span className="badge text-bg-light border text-dark">{count}</span>
                      </td>
                      <td>
                        <span
                          className="badge fw-medium"
                          style={{
                            borderRadius: 2,
                            color: '#ffffff',
                            background: cat.active
                              ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                              : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                          }}
                        >
                          {cat.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm bis-table-action-btn bis-table-action-edit"
                          title="Edit"
                          onClick={() => startEdit(cat)}
                        >
                          <Pencil size={14} strokeWidth={1.8} />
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
    </div>
  );
}
