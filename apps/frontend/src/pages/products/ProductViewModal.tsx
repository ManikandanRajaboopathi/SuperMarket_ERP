import { BarcodePreview } from '../../components/common/BarcodePreview';
import { Product, ProductCategory } from '../../types/product';

interface ProductViewModalProps {
  product: Product | null;
  categories: ProductCategory[];
  onClose: () => void;
  onEdit: (product: Product) => void;
}

export function ProductViewModal({
  product,
  categories,
  onClose,
  onEdit,
}: ProductViewModalProps) {
  if (!product) return null;

  const categoryName = categories.find((c) => c.id === product.categoryId)?.name || 'Uncategorized';

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header bg-light">
            <h5 className="modal-title fw-bold">Product Details</h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>
          <div className="modal-body">
            <div className="row g-3 align-items-center">
              <div className="col-12 col-md-7">
                <h5 className="fw-bold mb-1">{product.name}</h5>
                <p className="text-secondary small mb-3">
                  SKU: <span className="font-monospace fw-semibold">{product.sku}</span> &bull;{' '}
                  {categoryName} &bull; {product.unit}
                </p>

                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Purchase Price</div>
                      <div className="fw-bold">₹{product.purchasePrice.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Selling Price</div>
                      <div className="fw-bold text-primary">₹{product.sellingPrice.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">MRP</div>
                      <div className="fw-bold">₹{product.mrp.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">GST ({product.taxType})</div>
                      <div className="fw-bold">{product.gstRate}%</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12 col-md-5 text-center">
                <BarcodePreview
                  code={product.barcode}
                  productName={product.name}
                  sellingPrice={product.sellingPrice}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer bg-light">
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
            >
              <i className="bi bi-pencil me-1" />
              Edit Product
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
