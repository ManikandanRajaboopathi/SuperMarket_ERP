import { useEffect, useMemo, useRef, useState } from 'react';
import parcelImg from '../../assets/images/parcel.png';
import { CustomSelect } from '../../components/common/CustomSelect';
import { Ban, CheckCircle, Download, Eye, LayoutGrid, List, Pencil, Plus, Upload } from 'lucide-react';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';
import {
  loadCategories,
  loadProducts,
  saveCategories,
  saveProducts,
} from '../../services/productService';
import { useFeatureConfig } from '../../services/featureConfigService';
import { Product, ProductCategory } from '../../types/product';
import { BarcodeManagementTab } from './BarcodeManagementTab';
import { CategoryManagementTab } from './CategoryManagementTab';
import { ImportExportModal } from './ImportExportModal';
import { ProductFormModal } from './ProductFormModal';
import { ProductViewModal } from './ProductViewModal';

type ActiveTab = 'list' | 'barcodes' | 'categories';

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [categories, setCategories] = useState<ProductCategory[]>(() => loadCategories());
  const config = useFeatureConfig();
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const tabRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    list: null,
    barcodes: null,
    categories: null,
  });
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeTab]);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name-asc' | 'price-asc' | 'price-desc'>('name-asc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  // Modals & notifications
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveProducts(products);
  }, [products]);

  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products
      .filter((p) => {
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.barcode.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (categoryFilter && p.categoryId !== categoryFilter) return false;
        if (statusFilter === 'active' && !p.active) return false;
        if (statusFilter === 'inactive' && p.active) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.sellingPrice - b.sellingPrice;
        if (sortBy === 'price-desc') return b.sellingPrice - a.sellingPrice;
        return a.name.localeCompare(b.name);
      });
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);

  const handleSaveProduct = (data: Omit<Product, 'id' | 'createdAt'>, addAnother: boolean) => {
    if (editingProduct) {
      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? { ...p, ...data } : p))
      );
      showToast(`Updated "${data.name}" successfully.`);
      setEditingProduct(null);
      setShowFormModal(false);
    } else {
      const newProd: Product = {
        ...data,
        id: `prod-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setProducts((prev) => [newProd, ...prev]);
      showToast(`Added "${data.name}" successfully.`);
      if (!addAnother) {
        setShowFormModal(false);
      }
    }
  };

  const handleToggleActive = (product: Product) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, active: !p.active } : p))
    );
    showToast(
      `"${product.name}" marked as ${product.active ? 'Inactive' : 'Active'}.`
    );
    setConfirmTarget(null);
  };

  const handleExportCsv = () => {
    const header = 'Product Name,SKU Code,Barcode,Category,Unit,Purchase Price,Selling Price,MRP,GST,Status';
    const lines = products.map((p) => {
      const cat = categories.find((c) => c.id === p.categoryId)?.name || '';
      return `"${p.name}","${p.sku}","${p.barcode}","${cat}","${p.unit}",${p.purchasePrice},${p.sellingPrice},${p.mrp},${p.gstRate},${p.active ? 'Active' : 'Inactive'}`;
    });
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yaazhi-products-export.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported products to CSV.');
  };

  const activeCount = products.filter((p) => p.active).length;
  const noBarcodeCount = products.filter((p) => !p.barcode.trim()).length;

  return (
    <div className="container-fluid px-0">
      {notice && (
        <div className="alert alert-success alert-dismissible fade show py-2 small" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {notice}
        </div>
      )}
      {config.barcodeRequired && noBarcodeCount > 0 && (
        <div className="alert alert-warning py-2 small" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          Barcode required: {noBarcodeCount} product{noBarcodeCount === 1 ? '' : 's'} without a
          barcode cannot be sold in POS until a barcode is assigned.
        </div>
      )}

      {/* Top Header */}
      <div className="bis-card p-3 p-md-4 mb-3">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
          <div>
            <h1 className="h4 fw-bold mb-1" style={{ color: '#02311F' }}>
              Product Management
            </h1>
            <p className="text-secondary small mb-0">
              Manage your store products, pricing and barcodes.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <ActionTriggerButton
              label="Import Products"
              icon={<Upload size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={() => setShowImportModal(true)}
            />
            <ActionTriggerButton
              label="Export Products"
              icon={<Download size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={handleExportCsv}
            />
            <ActionTriggerButton
              label="Add New Product"
              icon={<Plus size={15} strokeWidth={2} />}
              variant="primary"
              onTrigger={() => {
                setEditingProduct(null);
                setShowFormModal(true);
              }}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-xl-3">
          <div
            className="bis-card p-3 d-flex align-items-center gap-3 text-white border-0 position-relative overflow-hidden"
            style={{
              background: 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: '-10px',
                bottom: '-18px',
                fontSize: '4.5rem',
                opacity: 0.14,
                pointerEvents: 'none',
              }}
            >
              📦
            </span>
            <span className="fs-1 lh-1">📦</span>
            <div className="position-relative">
              <div className="text-white-50 small">Total Products</div>
              <div className="h5 fw-bold mb-0">{products.length}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">✅</span>
            <div>
              <div className="text-secondary small">Active Products</div>
              <div className="h5 fw-bold mb-0">{activeCount}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">🏷️</span>
            <div>
              <div className="text-secondary small">Total Categories</div>
              <div className="h5 fw-bold mb-0">{categories.length}</div>
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="bis-card p-3 d-flex align-items-center gap-3">
            <span className="fs-3 lh-1">⚠️</span>
            <div>
              <div className="text-secondary small">Without Barcode</div>
              <div className="h5 fw-bold mb-0">{noBarcodeCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Section Tabs + View Mode Toggle */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="bis-segmented-tabs flex-grow-1" role="tablist">
          <span
            className="bis-pill-indicator"
            style={{
              width: pillStyle.width,
              transform: `translateX(${pillStyle.left}px)`,
            }}
          />
          <button
            ref={(el) => {
              tabRefs.current.list = el;
            }}
            type="button"
            role="tab"
            aria-selected={activeTab === 'list'}
            className={`bis-segmented-tab ${activeTab === 'list' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            <i className="bi bi-grid-fill me-2" />
            Product List
          </button>
          <button
            ref={(el) => {
              tabRefs.current.barcodes = el;
            }}
            type="button"
            role="tab"
            aria-selected={activeTab === 'barcodes'}
            className={`bis-segmented-tab ${activeTab === 'barcodes' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('barcodes')}
          >
            <i className="bi bi-upc-scan me-2" />
            Barcode Management
          </button>
          <button
            ref={(el) => {
              tabRefs.current.categories = el;
            }}
            type="button"
            role="tab"
            aria-selected={activeTab === 'categories'}
            className={`bis-segmented-tab ${activeTab === 'categories' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <i className="bi bi-folder-fill me-2" />
            Category Management
          </button>
        </div>

        {activeTab === 'list' && (
          <div className="d-inline-flex gap-1 bg-white border p-1 ms-auto" style={{ borderRadius: 5 }}>
            <button
              type="button"
              className={`btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ${
                viewMode === 'table' ? 'btn-primary' : 'bis-table-action-btn'
              }`}
              style={{ width: 34, height: 34, borderRadius: 2 }}
              title="Table View"
              onClick={() => setViewMode('table')}
            >
              <List size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              className={`btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ${
                viewMode === 'grid' ? 'btn-primary' : 'bis-table-action-btn'
              }`}
              style={{ width: 34, height: 34, borderRadius: 2 }}
              title="Grid View"
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid size={16} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div key={activeTab} className="bis-tab-panel">
        {activeTab === 'list' && (
          <div className="bis-card p-3">
            {/* Search & Filters */}
            <div className="row g-2 mb-3">
              <div className="col-12 col-md-4">
                <input
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Search by name, SKU or barcode..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="col-6 col-md-3">
                <CustomSelect
                  value={categoryFilter}
                  onChange={(val) => {
                    setCategoryFilter(val);
                    setPage(1);
                  }}
                  options={[
                    { value: '', label: 'All Categories' },
                    ...categories.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
              </div>
              <div className="col-6 col-md-2">
                <CustomSelect
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val as typeof statusFilter);
                    setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Status' },
                    { value: 'active', label: 'Active' },
                    { value: 'inactive', label: 'Inactive' },
                  ]}
                />
              </div>
              <div className="col-12 col-md-3">
                <CustomSelect
                  value={sortBy}
                  onChange={(val) => setSortBy(val as typeof sortBy)}
                  options={[
                    { value: 'name-asc', label: 'Sort: Name (A-Z)' },
                    { value: 'price-asc', label: 'Sort: Price (Low to High)' },
                    { value: 'price-desc', label: 'Sort: Price (High to Low)' },
                  ]}
                />
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="text-center py-5">
                <img
                  src={`${import.meta.env.BASE_URL}images/empty-stock.jpg`}
                  alt="No Record Found"
                  className="mb-3"
                  style={{
                    width: 180,
                    height: 'auto',
                    objectFit: 'contain',
                  }}
                />
                <h6 className="fw-bold text-dark mb-1">No Record Found</h6>
                <p className="text-secondary small mb-3">
                  Your product list is empty. Add your first product to get started.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm bis-ai-btn"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowFormModal(true);
                  }}
                >
                  <span className="d-inline-flex align-items-center gap-1">
                    <Plus size={15} strokeWidth={2} />
                    <span>Add New Product</span>
                  </span>
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="row g-3 mb-2">
                {paginatedProducts.map((p) => {
                  const catName =
                    categories.find((c) => c.id === p.categoryId)?.name || 'Uncategorized';
                  return (
                    <div key={p.id} className="col-12 col-sm-6 col-lg-4">
                      <div className="border rounded-3 p-3 h-100 d-flex flex-column justify-content-between bg-white">
                        <div>
                          <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                            <img
                              src={p.image || parcelImg}
                              alt={p.name}
                              style={{
                                width: 48,
                                height: 48,
                                objectFit: 'contain',
                                backgroundColor: '#f5f6f8',
                                padding: 6,
                                borderRadius: 5,
                              }}
                            />
                            <span
                              className="badge fw-medium"
                              style={{
                                borderRadius: 2,
                                color: '#ffffff',
                                background: p.active
                                  ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                                  : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                              }}
                            >
                              {p.active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div className="fw-semibold text-dark mb-1">{p.name}</div>
                          <div className="small text-secondary mb-2">
                            {p.sku} &bull; {catName}
                          </div>
                        </div>
                        <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                          <div>
                            <span className="fw-bold text-primary">₹{p.sellingPrice.toFixed(2)}</span>
                            <span className="small text-secondary ms-1">/ {p.unit}</span>
                          </div>
                          <div className="text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm bis-table-action-btn me-1"
                              title="View"
                              onClick={() => setViewingProduct(p)}
                            >
                              <Eye size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm bis-table-action-btn bis-table-action-edit me-1"
                              title="Edit"
                              onClick={() => {
                                setEditingProduct(p);
                                setShowFormModal(true);
                              }}
                            >
                              <Pencil size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm bis-table-action-btn ${
                                p.active ? 'bis-table-action-danger' : 'bis-table-action-success'
                              }`}
                              title={p.active ? 'Deactivate' : 'Activate'}
                              onClick={() => setConfirmTarget(p)}
                            >
                              {p.active ? (
                                <Ban size={14} strokeWidth={1.8} />
                              ) : (
                                <CheckCircle size={14} strokeWidth={1.8} />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle small mb-2">
                  <thead className="table-light">
                    <tr>
                      <th>Image</th>
                      <th>Product Name</th>
                      <th>SKU Code</th>
                      <th>Barcode</th>
                      <th>Category</th>
                      <th>Unit</th>
                      <th>Purchase</th>
                      <th>Selling</th>
                      <th>MRP</th>
                      <th>GST</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedProducts.map((p) => {
                      const catName =
                        categories.find((c) => c.id === p.categoryId)?.name || 'Uncategorized';
                      return (
                        <tr key={p.id}>
                          <td>
                            <img
                              src={p.image || parcelImg}
                              alt={p.name}
                              style={{
                                width: 40,
                                height: 40,
                                objectFit: 'contain',
                                backgroundColor: '#f5f6f8',
                                padding: 5,
                                borderRadius: 5,
                              }}
                            />
                          </td>
                          <td className="fw-semibold">{p.name}</td>
                          <td className="font-monospace">{p.sku}</td>
                          <td className="font-monospace">
                            {p.barcode || <span className="text-warning fw-semibold">None</span>}
                          </td>
                          <td>{catName}</td>
                          <td>{p.unit}</td>
                          <td>₹{p.purchasePrice.toFixed(2)}</td>
                          <td className="fw-semibold text-primary">₹{p.sellingPrice.toFixed(2)}</td>
                          <td>₹{p.mrp.toFixed(2)}</td>
                          <td>{p.gstRate}%</td>
                          <td>
                            <span
                              className="badge fw-medium"
                              style={{
                                borderRadius: 2,
                                color: '#ffffff',
                                background: p.active
                                  ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                                  : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                              }}
                            >
                              {p.active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm bis-table-action-btn me-1"
                              title="View"
                              onClick={() => setViewingProduct(p)}
                            >
                              <Eye size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm bis-table-action-btn bis-table-action-edit me-1"
                              title="Edit"
                              onClick={() => {
                                setEditingProduct(p);
                                setShowFormModal(true);
                              }}
                            >
                              <Pencil size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm bis-table-action-btn ${p.active ? 'bis-table-action-danger' : 'bis-table-action-success'
                                }`}
                              title={p.active ? 'Deactivate' : 'Activate'}
                              onClick={() => setConfirmTarget(p)}
                            >
                              {p.active ? (
                                <Ban size={14} strokeWidth={1.8} />
                              ) : (
                                <CheckCircle size={14} strokeWidth={1.8} />
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center pt-2">
                <span className="small text-secondary">
                  Page {page} of {totalPages}
                </span>
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'barcodes' && (
          <BarcodeManagementTab
            products={products}
            onAssignBarcode={(id, code) => {
              setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, barcode: code } : p)));
              showToast(`Assigned barcode ${code}.`);
            }}
          />
        )}

        {activeTab === 'categories' && (
          <CategoryManagementTab
            categories={categories}
            products={products}
            onSaveCategory={(cat, editId) => {
              if (editId) {
                setCategories((prev) =>
                  prev.map((c) => (c.id === editId ? { ...c, ...cat } : c))
                );
                showToast(`Updated category "${cat.name}".`);
              } else {
                setCategories((prev) => [...prev, { ...cat, id: `cat-${Date.now()}` }]);
                showToast(`Added category "${cat.name}".`);
              }
            }}
          />
        )}
      </div>

      {/* Modals */}
      <ProductFormModal
        show={showFormModal}
        editingProduct={editingProduct}
        categories={categories}
        products={products}
        onClose={() => {
          setShowFormModal(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />

      <ProductViewModal
        product={viewingProduct}
        categories={categories}
        onClose={() => setViewingProduct(null)}
        onEdit={(p) => {
          setEditingProduct(p);
          setShowFormModal(true);
        }}
      />

      <ImportExportModal
        show={showImportModal}
        existingProducts={products}
        categories={categories}
        onClose={() => setShowImportModal(false)}
        onImport={(newRows) => {
          const created: Product[] = newRows.map((r, i) => ({
            ...r,
            id: `prod-${Date.now()}-${i}`,
            createdAt: new Date().toISOString(),
          }));
          setProducts((prev) => [...created, ...prev]);
          showToast(`Imported ${created.length} products successfully.`);
        }}
      />

      {/* Deactivate Confirmation Dialog */}
      {confirmTarget && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title fw-bold">
                  {confirmTarget.active ? 'Deactivate Product?' : 'Activate Product?'}
                </h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setConfirmTarget(null)}
                />
              </div>
              <div className="modal-body small">
                Are you sure you want to {confirmTarget.active ? 'deactivate' : 'activate'}{' '}
                <strong>{confirmTarget.name}</strong>?
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setConfirmTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${confirmTarget.active ? 'btn-danger' : 'btn-success'
                    }`}
                  onClick={() => handleToggleActive(confirmTarget)}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
