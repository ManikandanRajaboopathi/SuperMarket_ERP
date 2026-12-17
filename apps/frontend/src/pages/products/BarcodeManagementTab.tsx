import { useState } from 'react';
import { BarcodePreview } from '../../components/common/BarcodePreview';
import { CustomSelect } from '../../components/common/CustomSelect';
import { generateBarcodeNumber } from '../../services/productService';
import { Product } from '../../types/product';

interface BarcodeManagementTabProps {
  products: Product[];
  onAssignBarcode: (productId: string, barcode: string) => void;
}

export function BarcodeManagementTab({ products, onAssignBarcode }: BarcodeManagementTabProps) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [labelQty, setLabelQty] = useState(1);
  const [labelSize, setLabelSize] = useState<'50x25mm' | '38x25mm' | '58mm'>('50x25mm');

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search)
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedProducts = products.filter((p) => selectedIds.includes(p.id) && p.barcode);

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-7">
        <div className="bis-card p-3">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
            <h6 className="fw-bold mb-0" style={{ color: '#02311F' }}>
              Select Products for Barcode Labels
            </h6>
            <input
              type="search"
              className="form-control form-control-sm"
              style={{ maxWidth: 260 }}
              placeholder="Search or scan barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filtered.map((p) => p.id) : [])
                      }
                    />
                  </th>
                  <th>Product</th>
                  <th>Barcode</th>
                  <th>Price</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{p.name}</div>
                      <div className="text-secondary">{p.sku}</div>
                    </td>
                    <td className="font-monospace">
                      {p.barcode || <span className="badge text-bg-warning">Missing</span>}
                    </td>
                    <td>₹{p.sellingPrice.toFixed(2)}</td>
                    <td className="text-end">
                      {!p.barcode ? (
                        <button
                          type="button"
                          className="btn btn-sm bis-ai-btn-outline"
                          onClick={() => onAssignBarcode(p.id, generateBarcodeNumber())}
                        >
                          Generate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            selectedIds.includes(p.id) ? 'btn-primary bis-ai-btn' : 'bis-table-action-btn'
                          }`}
                          onClick={() => toggleSelect(p.id)}
                        >
                          {selectedIds.includes(p.id) ? 'Selected' : 'Select'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="col-12 col-lg-5">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Bulk Label Preview &amp; Print
          </h6>

          <div className="row g-2 mb-3">
            <div className="col-6">
              <label className="form-label small fw-medium">Label Size</label>
              <CustomSelect
                value={labelSize}
                onChange={(val) => setLabelSize(val as typeof labelSize)}
                options={[
                  { value: '50x25mm', label: '50 x 25 mm' },
                  { value: '38x25mm', label: '38 x 25 mm' },
                  { value: '58mm', label: '58 mm Thermal' },
                ]}
              />
            </div>
            <div className="col-6">
              <label className="form-label small fw-medium">Qty per Product</label>
              <input
                type="number"
                min={1}
                max={50}
                className="form-control form-control-sm"
                value={labelQty}
                onChange={(e) => setLabelQty(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>

          <div className="p-3 bg-light rounded border mb-3" style={{ maxHeight: 320, overflowY: 'auto' }}>
            {selectedProducts.length === 0 ? (
              <div className="text-center text-secondary small py-4">
                Select products with barcodes to preview labels ({labelSize}).
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-2 justify-content-center">
                {selectedProducts.map((p) => (
                  <BarcodePreview
                    key={p.id}
                    code={p.barcode}
                    productName={`${p.name} (x${labelQty})`}
                    sellingPrice={p.sellingPrice}
                    compact
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm bis-ai-btn w-100"
            disabled={selectedProducts.length === 0}
            onClick={() => window.print()}
          >
            <i className="bi bi-printer me-2" />
            Print {selectedProducts.length * labelQty} Labels ({labelSize})
          </button>
        </div>
      </div>
    </div>
  );
}
