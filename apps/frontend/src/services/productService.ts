import { Product, ProductCategory } from '../types/product';

const PRODUCTS_KEY = 'yaazhi_products_v4';
const CATEGORIES_KEY = 'yaazhi_categories_v1';

const DEFAULT_CATEGORIES: ProductCategory[] = [
  { id: 'cat-1', name: 'Staples & Grains', description: 'Rice, dal, flour, and sugar', active: true },
  { id: 'cat-2', name: 'Dairy & Beverages', description: 'Milk, curd, tea, and juices', active: true },
  { id: 'cat-3', name: 'Snacks & Biscuits', description: 'Biscuits, chips, and namkeen', active: true },
  { id: 'cat-4', name: 'Personal Care', description: 'Soaps, shampoos, and toothpaste', active: true },
  { id: 'cat-5', name: 'Cooking Oils', description: 'Sunflower, groundnut, and gingelly oil', active: true },
];

const DEFAULT_PRODUCTS: Product[] = [];

// Read-pure: absent key stays absent, intentionally empty stays empty. Categories are
// reference data and remain seeded on first use.
export function loadProducts(): Product[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

export function saveProducts(products: Product[]): void {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

export function loadCategories(): ProductCategory[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (!raw) {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    return JSON.parse(raw) as ProductCategory[];
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategories(categories: ProductCategory[]): void {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
}

export function generateSku(name: string): string {
  const prefix = (name || 'PRD')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  const num = Math.floor(100 + Math.random() * 900);
  return `YSS-${prefix}-${num}`;
}

export function generateBarcodeNumber(): string {
  const randomDigits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('');
  return `8901${randomDigits}`;
}
