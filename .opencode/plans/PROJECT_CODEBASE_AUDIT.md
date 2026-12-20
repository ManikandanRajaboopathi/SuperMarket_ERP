# Yaazhi Super Store ERP — Project Codebase Audit

**Phase 00: Codebase Audit and Development Readiness**
**Date:** 2026-12-18
**Auditor:** Senior full-stack architect review (evidence-based, read-only inspection)
**Repository:** `https://github.com/ManikandanRajaboopathi/SuperMarket_ERP.git`
**Audited commit:** `36d4b85` (branch `mani`, working tree clean)

> **Target location:** `docs/PROJECT_CODEBASE_AUDIT.md` (blocked by plan-mode write permissions; this staged copy is byte-identical to the intended deliverable.)
>
> **Evidence policy:** Every claim in this report is classified as **Verified** (inspected in source during this audit), **Reported** (claimed by `yaazhi-progress-handoff.md` but not independently proven), **Mock/Demo** (simulated behavior), **Incomplete** (partially implemented), or **Missing** (absent).
>
> Note: `docs/PROJECT_HANDOFF.md` does not exist. The only handoff document is root-level `yaazhi-progress-handoff.md`, which is treated as *reported progress*, not verified status.

---

## 1. Executive Summary

Yaazhi Super Store is a supermarket billing & inventory web application consisting of a **mature React/TypeScript frontend prototype** and a **near-empty NestJS backend scaffold**. All six business modules (Products, Purchases, Inventory, POS Billing, Sales Returns, Customers) exist as working UI pages whose data persists entirely in browser `localStorage` (15 keys). **There is no HTTP layer in the frontend at all** (zero `fetch`/`axios`/`VITE_*` usage — Verified).

**Headline findings:**

1. **Backend coverage ≈ 2%.** Exactly two endpoints exist (`GET /api/health`, `POST /api/products/ai-detect`), zero DTOs, zero guards, zero tests, zero Swagger. The Prisma schema is an empty 10-line stub with **zero models** (`prisma/schema.prisma`).
2. **Authentication is fake.** Login accepts any non-empty credentials (`apps/frontend/src/pages/auth/LoginPage.tsx:38-44`); no route is protected (`apps/frontend/src/routes/AppRoutes.tsx:41-55`); logout only navigates.
3. **POS is structurally broken as shipped.** `BillingPage.tsx:28` reads stock from `yaazhi_inventory_stock_v1`, a key **nothing ever writes**; all writers use `yaazhi_stock_v1` (`services/purchaseService.ts:13`). Result: POS stock always shows 0 and every add-to-cart/scan is blocked with "Insufficient stock".
4. **Money math is inconsistent at the point of payment.** Percent bill discounts are honored in the cart panel but charged as flat ₹ in the payment path (`PosBillingTab.tsx:166-169` vs `BillingPage.tsx:72`), and the POS totals object is discarded (`BillingPage.tsx:241`).
5. **The stock ledger lies.** `StockTransaction.type` has only `PURCHASE_IN | PURCHASE_RETURN_OUT`; sales are recorded as `PURCHASE_RETURN_OUT` (`billingService.ts:280`), corrupting all in/out and purchase-return reporting.
6. **No atomicity anywhere.** Every multi-record commit (stock → ledger → business record) is a sequence of independent `localStorage.setItem` calls with no rollback and no cross-tab locking — overselling and silent inventory loss are possible by design.
7. **Verified builds pass:** `npm ci` (481 packages), `prisma generate`, frontend `tsc -b && vite build`, backend `nest build`, and shared `tsc` all exited **0** (see §12). There are **no lint or test scripts in the repository** to run.

**Overall readiness:** The frontend is a credible UI prototype suitable as the functional specification for the ERP. The backend/database layer must be built from scratch. Critical frontend defects (§11) must be fixed before or during API wiring, otherwise they will be ported into production behavior.

---

## 2. Verified Technology Stack

| Layer | Technology | Version (declared → locked) | Evidence |
|---|---|---|---|
| Monorepo | npm workspaces | `apps/*`, `packages/*` | `package.json:6-9` |
| Frontend framework | React | `^18.3.1` → `18.3.1` | `apps/frontend/package.json:16` |
| Frontend build | Vite + `@vitejs/plugin-react` | `^6.0.6` → `6.4.6` | `apps/frontend/package.json:25` |
| Routing | react-router-dom | `^7.1.1` → `7.18.7` | `apps/frontend/package.json:18` |
| UI | Bootstrap 5.3 + bootstrap-icons | `^5.3.3` → `5.3.9` | `apps/frontend/package.json:12-13` |
| Animation/icons | gsap `^3.15.1`, lucide-react `^1.93.0` | locked as declared | `apps/frontend/package.json:14-15` |
| Language | TypeScript (strict base) | `^5.7.2` → `5.9.3` | root `package.json:22`, `tsconfig.base.json` (`strict: true`) |
| Backend framework | NestJS (`@nestjs/common|core|platform-express`) | `^10.4.15` → `10.4.22` | `apps/backend/package.json:12-14` |
| Backend config | `@nestjs/config` | `^3.3.0` | `apps/backend/package.json:15` |
| Validation libs | class-validator `^0.15.1`, class-transformer `^0.5.1` | present but **unused** (no DTO classes) | `apps/backend/package.json:18-19` |
| ORM | Prisma (`@prisma/client`, `prisma`) | `^6.1.0` → `6.19.3` | root/backend `package.json` |
| Database | PostgreSQL | via `DATABASE_URL` | `prisma/schema.prisma:5-8` |
| HTTP client (FE) | **none** | — | no axios/`fetch` anywhere in `src/` |
| State management | **none** (local `useState` only) | — | no Redux/Zustand/Context providers |
| Tests | **none** | — | no `*.spec.*`/`*.test.*`/Jest/Vitest config |
| Lint/format | **none** | — | no ESLint/Prettier config or scripts |

**Runtime environment (Verified):** Node.js `v24.21.0`, npm `11.19.0` on Linux. No `engines` field, no `.nvmrc` — Node version requirements are undeclared. Lockfile version 3 (`package-lock.json`).

---

## 3. Repository Status

| Item | Value | Evidence |
|---|---|---|
| Current branch | `mani` (in sync with `origin/mani`) | `git branch -vv` |
| Other local branches | `main` (→ `origin/main`), `master` (→ `origin/master`) | `git branch -a` |
| Remote | `origin` → `https://github.com/ManikandanRajaboopathi/SuperMarket_ERP.git` | `git remote -v` |
| Working tree | **Clean** (no uncommitted changes) | `git status` |
| History | 5 commits: `29dd603`/`cf7d432` initial, `a98d1ab` "Yaazhi Progress" (Ram S), `d1ffe91` merge PR #1, `36d4b85` "initial commit" (2026-12-18) | `git log` |
| Default remote HEAD | `origin/main` | `.git/refs` |
| Ignored | `.env`, `dist`, `node_modules` | `.gitignore:69-71,84` |
| Secrets in repo | **None found**; only `.env.example` with placeholders | `.env.example` |

**Workspace layout:**

```
/ (root: billing-inventory-system)
├── apps/frontend/          React + Vite SPA (the entire product UI)
├── apps/backend/           NestJS scaffold (2 endpoints)
├── packages/shared/        @billing/shared — ApiResponse/UserRole types (unused by backend)
├── prisma/schema.prisma    EMPTY schema (generator + datasource only)
├── docs/                   (this report)
├── yaazhi-progress-handoff.md   prior developer handoff (reported status only)
├── .env.example            env template
├── package.json            workspace root + prisma/build scripts
└── tsconfig.base.json      strict TS base
```

**Scripts inventory:**

| Location | Scripts |
|---|---|
| root | `dev:frontend`, `dev:backend`, `build:shared`, `build:frontend`, `build:backend`, `prisma:generate`, `prisma:migrate`, `prisma:studio` |
| apps/frontend | `dev`, `build` (`tsc -b && vite build`), `preview` |
| apps/backend | `build`, `dev`, `start`, `start:dev`, `start:prod` |
| packages/shared | `build` |
| **Missing everywhere** | `test`, `lint`, `format`, `typecheck` |

**Environment variables (`.env.example`):** `DATABASE_URL`, `PORT`, `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `GEMINI_API_KEY`, `VITE_API_BASE_URL`, `VITE_WS_URL`. **Verified:** no `.env` exists in the checkout; `JWT_*`, `VITE_*`, `NODE_ENV` are never read by frontend code and `JWT_*`/`NODE_ENV` are never read by backend code (only `process.env.DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `GEMINI_API_KEY` are consumed).

---

## 4. Frontend Architecture

### 4.1 Entry, routing, layout

- **Entry:** `apps/frontend/src/main.tsx` → `StrictMode` + Bootstrap CSS/JS + global styles (`styles/variables.css`, `styles/custom.css`, `styles/responsive.css`) → `App.tsx` (`BrowserRouter` → `AppRoutes`). No error boundary, no `Suspense`, no global state provider. (**Verified**)
- **Routes** (`src/routes/AppRoutes.tsx:41-55`):

  | Route | Page | Line |
  |---|---|---|
  | `/login` | LoginPage | 42 |
  | `/` | FoundationHomePage | 44 |
  | `/billing` | BillingPage (POS) | 45 |
  | `/sales` | SalesPage → `BillingPage initialTab="history"` | 46 |
  | `/returns` | SalesReturnsPage | 47 |
  | `/customers` | CustomersPage | 48 |
  | `/products` | ProductsPage | 49 |
  | `/inventory` | InventoryPage | 50 |
  | `/purchases` | PurchasesPage | 51 |
  | `/suppliers` | SuppliersPage → `PurchasesPage defaultTab="suppliers"` | 52 |
  | `*` | redirect → `/` | 53 |

- **Navigation:** `src/components/layout/AppLayout.tsx` sidebar. **Verified bug:** sidebar advertises `/reports`, `/users`, `/backup`, `/settings` (lines 16-19) that have **no routes** — they silently bounce to `/` via the wildcard. Breadcrumb text is hardcoded "Dashboard" for every page (line 187).
- **Tabs are local `useState`, not URL params** — not deep-linkable; they reset on navigation. `BillingPage` accepts an `initialTab` prop that `AppRoutes` never passes (dead hook).
- **No code splitting:** all pages load in one chunk (build warning, §12).

### 4.2 Authentication and protected routes — **Mock (Verified)**

- `LoginPage.tsx:38-44`: `handleSubmit` only checks both fields non-empty then `navigate('/')`. No API call, no credential check, no error UI, no session stored.
- `AppRoutes.tsx:41-55`: no guard element; typing `/billing` directly works.
- `AppLayout.tsx:204-211`: logout = `navigate('/login')` only; no token/session clearing.
- `AppLayout.tsx:26`: reads `localStorage 'yaazhi_user'` for avatar initial — **this key is never written anywhere** (Verified: single occurrence), so the avatar always falls back to `'Y'`.
- Cashier identity is hardcoded `'Cashier 1'` on invoices/returns (`BillingPage.tsx:141`, `CreateReturnTab.tsx:164`, `ExchangeTab.tsx:57,93`).

### 4.3 State management, services, types

- **No global state.** Each page loads snapshots via `useState(() => loadX())` initializers; no cross-page reactivity → stale-data risk between mounted pages.
- **Service layer** (6 files, `src/services/`): thin `localStorage` wrappers with business logic. Import graph:

  ```
  customerService ──▶ billingService ──▶ purchaseService
  inventoryService ────────────────────▶ purchaseService
  salesReturnService ──────────────────▶ purchaseService
  ```

  **Ownership inversion (Verified):** stock (`yaazhi_stock_v1`) and the stock ledger (`yaazhi_stock_tx_v1`) are *defined* in the Purchases service but mutated by Billing (sales), Inventory (adjustments) and Returns (restock).
- **Types:** `src/types/{billing,customer,product,purchase,salesReturn}.ts` plus `ExpiryBatch`/`StockTransferRecord` declared inside `inventoryService.ts` (inconsistent location).
- **No HTTP/service abstraction, no typed env** (`vite-env.d.ts` has only the Vite reference; no `ImportMetaEnv`).

### 4.4 Error handling and form validation

- Validation is per-form, ad hoc: `ProductFormModal.tsx:116-126`, `NewPurchaseTab.tsx:153-197`, `SupplierFormModal.tsx:80-86`, `PurchaseReturnTab.tsx:53-70`, `CreateReturnTab.tsx:112-150`, `CustomerFormModal.tsx:76-89`, `PaymentModal.tsx:54-58`.
- **Silent failures (no user feedback):** `StockInOutTab.tsx:36`, `StockAdjustmentTransferTab.tsx:47`, `LowStockExpiryTab.tsx:57`, `SupplierPaymentsTab.tsx:31`.
- No global error boundary; a render exception unmounts the entire app.
- `ActionTriggerButton.tsx:41-47` adds a **simulated 350 ms "Working…" delay + fake "Done" state** (cosmetic mock).

### 4.5 Hardcoded values and demo datasets (Mock — Verified)

| Seed | Location | Content |
|---|---|---|
| Customers | `billingService.ts:14-19` | 4 records incl. walk-in `cust-walkin` (mobile `'-'`) |
| Sales invoices | `billingService.ts:23-170` | 3 demo invoices `INV-2026-0001..3` / `INV-DEMO-*` |
| Held bill | `billingService.ts:172-198` | 1 demo hold |
| Suppliers | `purchaseService.ts:16-53` | 2 suppliers with fake outstanding ₹12,500 |
| Categories | `productService.ts:6-12` | 5 categories |
| Products | `productService.ts:14` | **empty array** — no products ever seeded |
| Sales return | `salesReturnService.ts:14-54` | 1 demo return `RET-2026-0001` |
| Customer payment | `customerService.ts:6-18` | 1 demo payment `CPAY-1001` |
| Cashier / store address | `BillingPage.tsx:141`, `InvoiceModal.tsx:61`, `ReturnReceiptModal.tsx:71` | hardcoded; **addresses disagree** between invoice and return receipts |

**Cross-seed inconsistency (Verified):** demo sales reference product IDs (`prod-rice-5kg`, …) that `productService` never creates, and an empty stock map → orphan demo data with **phantom-stock risk** if a return is processed against them.

---

## 5. Backend Architecture

**Entire backend = 10 files** (4 config + 6 source). Verified inventory:

| File | Content |
|---|---|
| `apps/backend/src/main.ts` | global prefix `api` (:8), CORS from `CORS_ORIGIN` (:9-12), `ValidationPipe({ whitelist: true, transform: true })` (:13-18), `console.log` on listen (:22) |
| `apps/backend/src/app.module.ts` | imports `ConfigModule.forRoot({ isGlobal, envFilePath: ['../../.env', '.env'] })` (:9-12), `DatabaseModule`, `ProductsModule` |
| `apps/backend/src/app.controller.ts` | `GET /api/health` — static JSON, no DB check (:3-12) |
| `apps/backend/src/database/database.module.ts` | `@Global` provider/export of `PrismaService` |
| `apps/backend/src/database/prisma.service.ts` | extends `PrismaClient`; `$connect()` only `if (process.env.DATABASE_URL)` (:7-9); **never injected anywhere** |
| `apps/backend/src/products/products.module.ts` | controller only, no providers |
| `apps/backend/src/products/products.controller.ts` | `POST /api/products/ai-detect` (:9) — calls Gemini `gemini-2.5-flash` with **API key in URL query string** (:40), unguarded `JSON.parse` (:63), no timeout/try-catch on `fetch` (:39) |

**Assessment table:**

| Concern | Status | Evidence |
|---|---|---|
| Modules/controllers/services | 3 modules, 2 controllers, 1 (unused) service | §5 inventory |
| DTOs | **0** — only a bare `interface AiDetectBody` (`products.controller.ts:3-5`), no class-validator decorators → global ValidationPipe is **inert** | Verified |
| Auth/guards | **Absent** — no auth module, no `@nestjs/jwt`/passport/bcrypt in lockfile; `JWT_SECRET` declared but unused | Verified |
| Exception filters / interceptors | **Absent** (Nest default only) | grep = 0 |
| API response convention | `ApiResponse<T>` exists in `packages/shared/src/index.ts:3-7` but is **never imported** by backend | Verified |
| Swagger | **Absent** (`@nestjs/swagger` not in deps) | Verified |
| Config management | ConfigModule present but `ConfigService` never injected; raw `process.env` used; no env schema validation; `../../.env` path is cwd-sensitive | `app.module.ts:11`, `main.ts:10` |
| Logging/audit | `console.log` only; no Logger/audit module | Verified |
| Tests | **0** spec files; no test script, no Jest config | Verified |
| Would it build? | **Yes after deps** — all relative imports resolve (verified by successful `nest build`, §12) | Verified |

**Verdict:** A minimal skeleton. Everything required for an ERP backend — auth, CRUD modules, transactions, validation, error envelope, audit — must be built from scratch.

---

## 6. Module Completion Matrix

Legend: ✅ implemented & persisted · ⚠️ implemented with critical defects · 🟡 partial/simulated · ❌ missing

| # | Module | UI/Routes | Frontend logic | Demo/mock elements | Backend | Critical defects |
|---|---|---|---|---|---|---|
| 1 | Product & Barcode (`/products`) | ✅ list/grid, barcodes, categories, CSV import/export, view/edit/toggle | ✅ CRUD to `yaazhi_products_v4` | 🟡 barcode labels are **decorative bars, not EAN-13** (`BarcodePreview.tsx:23-31`); "Scan" button is `focus()` no-op (`ProductFormModal.tsx:376-383`); fake 350 ms spinner | ❌ (ai-detect endpoint exists, **unwired**) | no SKU/barcode uniqueness in single-form path; random SKU/barcode without check digit (`productService.ts:50-63`); naive CSV split (`ImportExportModal.tsx:66-68`); base64 images → localStorage quota risk |
| 2 | Purchase & Supplier (`/purchases`, `/suppliers`) | ✅ 5 tabs (new/history/suppliers/returns/payments) | ✅ purchase create → stock + payables updates | 🟡 2 seeded suppliers with fake figures | ❌ | purchase **edit doesn't re-sync stock/payables** (`PurchasesPage.tsx:86-104`); payments never update invoice balances (`:123-133`); overpayment silently floored; GST always treated exclusive (`NewPurchaseTab.tsx:97-144`); dual `NewPurchaseTab` instances (tab + modal) can race invoice numbers |
| 3 | Inventory (`/inventory`) | ✅ 9 tabs | ⚠️ shared stock map + ledger | 🟡 expiry batches never consumed by POS; transfers decrement source but never credit destination; adjustment reason discarded (`InventoryPage.tsx:96`) | ❌ | wrong `StockTransaction` types for sales/adjustments/transfers; ledger vs map drift (`purchaseService.ts:175,181`); transfer record saved even if stock deduction fails (`InventoryPage.tsx:285-288`); reorder suggestion hardcoded `+10` |
| 4 | POS Billing (`/billing`, `/sales`) | ✅ product grid, cart, scan, shortcuts F2/F4/F6/F8/ESC, held bills, payment modal (single/split), invoice print, history, summary | ⚠️ persists sales + stock deduction | 🟡 3 demo invoices; cashier hardcoded | ❌ | **stock key mismatch makes POS unsellable** (`BillingPage.tsx:28`); **percent discount charged as flat ₹** (`PosBillingTab.tsx:166-169` vs `BillingPage.tsx:72`); payment-method enum mismatch `'CASH'` vs `'Cash'` → summary totals 0; no double-submit lock; F4 fires while payment modal open; walk-in id mismatch |
| 5 | Sales Returns (`/returns`) | ✅ dashboard/create/history/exchange, receipt print | ⚠️ create path solid; exchange path broken | 🟡 1 demo return | ❌ | exchange: qty unvalidated (`ExchangeTab.tsx:66,184`), sale result ignored/no rollback (`:126`), replacement invoice GST zeroed (`:106-118`), condition hardcoded 'Good' (`:75`); no write-off tx type for damaged returns |
| 6 | Customers (`/customers`) | ✅ dashboard/list/profile(5 tabs)/import/export/reports | ⚠️ CRUD + validation | 🟡 credit/outstanding model is static `openingBalance` — credit sales never accrue; `creditLimit` never enforced; `loyaltyPoints` dead field | ❌ | overpayment silently swallowed (`CustomersPage.tsx:68`); walk-in id mismatch excludes walk-in sales from analytics; stale import preview (`CustomerImportModal.tsx:18-21`) |
| — | Auth/Roles | 🟡 login page only | ❌ demo login | ❌ | ❌ | no protection, no roles, no session |
| — | Reports/Users/Backup/Settings nav | ❌ links exist, routes don't | ❌ | ❌ | ❌ | dead nav items |

---

## 7. LocalStorage and Data Model Mapping

All 15 persisted keys (Verified by grep across `src/`):

| # | Key | Line defined | Data structure | Owning module | Also written by |
|---|---|---|---|---|---|
| 1 | `yaazhi_products_v4` | `productService.ts:3` | `Product[]` (`types/product.ts:5-22`) | Products | pages: Billing, Inventory, Purchases, Returns, POS |
| 2 | `yaazhi_categories_v1` | `productService.ts:4` | `ProductCategory[]` (`types/product.ts:24-29`) | Products | BillingPage, InventoryPage |
| 3 | `yaazhi_suppliers_v1` | `purchaseService.ts:9` | `Supplier[]` (`types/purchase.ts:4-25`) | Purchases | — |
| 4 | `yaazhi_purchases_v1` | `purchaseService.ts:10` | `PurchaseInvoice[]` (`types/purchase.ts:41-62`) | Purchases | — |
| 5 | `yaazhi_purchase_returns_v1` | `purchaseService.ts:11` | `PurchaseReturn[]` (`types/purchase.ts:74-86`) | Purchases | — |
| 6 | `yaazhi_supplier_payments_v1` | `purchaseService.ts:12` | `SupplierPayment[]` (`types/purchase.ts:88-99`) | Purchases | — |
| 7 | `yaazhi_stock_v1` | `purchaseService.ts:13` | `Record<productId, number>` | **Purchases (shared)** | **Billing, Inventory, Returns** |
| 8 | `yaazhi_stock_tx_v1` | `purchaseService.ts:14` | `StockTransaction[]` — only `PURCHASE_IN \| PURCHASE_RETURN_OUT` (`types/purchase.ts:101-109`) | **Purchases (shared)** | **Billing, Inventory, Returns** |
| 9 | `yaazhi_sales_v1` | `billingService.ts:11` | `SalesInvoice[]` (`types/billing.ts:25-49`) | Billing | Returns, Customers pages (read) |
| 10 | `yaazhi_held_bills_v1` | `billingService.ts:12` | `HeldBill[]` (`types/billing.ts:51-60`) | Billing | — |
| 11 | `yaazhi_customers_v1` | `billingService.ts:10` | **mixed** `Customer[]` *and* `CustomerProfile[]` shapes | Billing ↔ Customers | `customerService.ts:35-37`, `BillingPage.tsx:82-85` |
| 12 | `yaazhi_customer_payments_v1` | `customerService.ts:4` | `CustomerPaymentRecord[]` (`types/customer.ts:26-36`) | Customers | — |
| 13 | `yaazhi_sales_returns_v1` | `salesReturnService.ts:10` | `SalesReturnRecord[]` (`types/salesReturn.ts:48-68`) | Returns | — |
| 14 | `yaazhi_expiry_batches_v1` | `inventoryService.ts:28` | `ExpiryBatch[]` (declared in service) | Inventory | **no consumer outside module** |
| 15 | `yaazhi_stock_transfers_v1` | `inventoryService.ts:29` | `StockTransferRecord[]` (declared in service) | Inventory | — |

**Orphan keys (read but never written — Verified):**

| Key | Read at | Consequence |
|---|---|---|
| `yaazhi_inventory_stock_v1` | `BillingPage.tsx:28` | POS stock always `{}` → all sales blocked with "Available: 0" |
| `yaazhi_user` | `AppLayout.tsx:26` | avatar always `'Y'` |

**Cross-module dependencies & duplicated logic:**

- Stock data is a 4-module shared mutable resource with no owner module (see import graph §4.3).
- Money/GST/discount math is duplicated in **pages**, not services: `PosBillingTab.tsx:66-81,162-172` vs `BillingPage.tsx:69-79` — the two implementations **disagree** (percent vs flat discount; tax-inclusive vs pre-tax base).
- Invoice/return/supplier numbering logic is duplicated across `billingService`, `purchaseService`, `salesReturnService`, and individual tabs (`PurchaseReturnTab.tsx:75`, `SupplierPaymentsTab.tsx:35`) — all count-based.
- Customer master has two different TypeScript shapes persisted under one key (data-loss risk when a plain `Customer` is saved over a `CustomerProfile`).

---

## 8. Prisma Schema Analysis

**Current state (Verified):** `prisma/schema.prisma` is 10 lines — `generator client` (prisma-client-js), `datasource db` (postgresql, `env("DATABASE_URL")`), and comment `// Models will be added incrementally...`. **Zero models. Zero migrations** (no `prisma/migrations/` directory). Schema lives at **repo root**, not in `apps/backend` (handoff doc misstates this).

### 8.1 Required entities (gap analysis vs the 6 modules)

| Domain | Required models | Missing |
|---|---|---|
| Identity | `User`, `Role`/`UserRole`, `Session`, `Counter` (terminal) | all |
| Catalog | `ProductCategory`, `Product`, `Barcode` (or unique `barcode` col), `ProductImage` | all |
| Purchasing | `Supplier`, `PurchaseInvoice`, `PurchaseItem`, `PurchaseReturn`, `PurchaseReturnItem`, `SupplierPayment` | all |
| Inventory | `Stock` (per product × location), `StockMovement` (typed ledger), `StockAdjustment`, `StockTransfer`, `ExpiryBatch`, `Location/Warehouse` | all |
| Sales | `SalesInvoice`, `SaleItem`, `Payment` (split tender rows), `HeldBill` | all |
| Returns | `SalesReturn`, `SalesReturnItem`, `Refund`, `Exchange` (or linked invoice) | all |
| Customers | `Customer`, `CustomerPayment`, `CustomerLoyalty` | all |
| Governance | `AuditLog`, `NumberSequence` (invoice/purchase/return series), `StoreSettings`, `TaxRate` | all |

### 8.2 Schema quality requirements (to apply when models are written)

- **Decimal precision:** money columns `Decimal(12,2)`; quantities `Decimal(12,3)` (frontend already rounds stock to 3 dp at `billingService.ts:275`). Never `Float`.
- **Uniqueness:** `Product.sku` unique, `Product.barcode` unique (nullable-unique), `Supplier.code` unique, `SalesInvoice.invoiceNumber` unique, `PurchaseInvoice.invoiceNumber` unique, `SalesReturn.returnNumber` unique, `Customer.mobile` (unique where non-null).
- **Indexes:** FKs, `SalesInvoice.createdAt`, `StockMovement(productId, createdAt)`, partial indexes for low-stock queries.
- **Ledger integrity:** `StockMovement.type` enum must cover `PURCHASE_IN, PURCHASE_OUT (returns), SALE_OUT, SALE_RETURN_IN, ADJUSTMENT_IN/OUT, TRANSFER_IN/OUT, EXPIRY_WRITE_OFF` — the frontend's 2-value type is insufficient (`types/purchase.ts:105`).
- **Snapshots:** `SaleItem` must snapshot `productName, sku, unit, sellingPrice, gstRate, taxType` and invoice-level totals so historical invoices remain consistent after product edits (frontend already denormalizes — keep that property).
- **Concurrency:** stock mutations via `UPDATE ... SET qty = qty - :n WHERE product_id = :id AND qty >= :n` or serializable transactions; unique constraints + `Idempotency-Key` on invoice creation.
- **Audit:** `AuditLog { userId, entity, entityId, action, before/after JSON, createdAt }`.
- **Invoice numbering:** DB sequence or `NumberSequence` table (`prefix, year, lastNumber`) — never `array.length`.

**No schema changes were made during this audit.**

---

## 9. Business Rules Assessment

| # | Rule | Status | Evidence |
|---|---|---|---|
| 1 | Stock deducted only after confirmed sales | **✅ Implemented** | cart add touches only React state (`PosBillingTab.tsx:83-115`); deduction only in `completeSaleTransaction` (`billingService.ts:255-294`) called from `BillingPage.tsx:163` |
| 2 | No stock deduction for held bills / cart adds | **✅ Implemented** | `BillingPage.tsx:90-110` writes only `HELD_KEY`; UI copy at `HeldBillsTab.tsx:36-37` |
| 3 | Prevent negative stock / concurrent overselling | **⚠️ Simulated → broken in POS** | guards exist (`PosBillingTab.tsx:88-91,135-139`; `billingService.ts:260-268`; `inventoryService.ts:68-73`) but POS reads the orphan key (always 0); no cross-tab locking → race remains even after key fix |
| 4 | Atomic purchase / sale / return / inventory transactions | **❌ Missing** | sequential `setItem` with no rollback: `billingService.ts:287-291`, `purchaseService.ts:165-166,187-188`, `salesReturnService.ts:126-128`, `inventoryService.ts:76,88` |
| 5 | Duplicate checkout prevention | **⚠️ Partial** | sync-only validation (`PaymentModal.tsx:54-65,199-206`); no in-flight lock, no idempotency key; F6 can re-fire (`PosBillingTab.tsx:184-195`) |
| 6 | Accurate GST, discounts, rounding, money | **❌ Broken** | percent-vs-flat discount mismatch (§1.3); `cgst/sgst = gstAmount/2` unrounded (`BillingPage.tsx:152-153`); round-off omitted from printed invoice (`InvoiceModal.tsx:93-118`); float accumulation (`BillingPage.tsx:69`); purchase GST always exclusive (`NewPurchaseTab.tsx:97-144`) |
| 7 | Return quantity validation vs original invoice | **✅ Create / ❌ Exchange** | `CreateReturnTab.tsx:112-113,295-297` + `salesReturnService.ts:79-90`; exchange hardcodes `previouslyReturnedQty: 0` and floors qty at 1 (`ExchangeTab.tsx:66,184`) |
| 8 | Condition-based stock restoration | **✅ Returns / ❌ Exchange** | `salesReturnService.ts:108-113` (only `Good / Resalable` restocks); exchange hardcodes `condition: 'Good / Resalable'` (`ExchangeTab.tsx:75`); non-resalable logged as `PURCHASE_RETURN_OUT` qty 0 — no write-off type (`salesReturnService.ts:120-121`) |
| 9 | Refund amount validation | **⚠️ Partial** | capped at returned value (`CreateReturnTab.tsx:136-139`); no floor >0, no refund-method-matches-payment-method policy, status derivable from free text (`:141-150`); exchange refund unvalidated (`ExchangeTab.tsx:79-81`) |
| 10 | Historical invoice consistency | **⚠️ Client-only** | items snapshot product data; but count-based numbering + demo-seed orphans break consistency; no server truth |
| 11 | Multi-counter billing support | **❌ Missing** | per-browser localStorage; no counter/terminal id on `HeldBill` (`types/billing.ts:51-60`); last-writer-wins across tabs |
| 12 | Barcode scanner compatibility | **⚠️ Partial** | dedicated input + Enter + refocus (`PosBillingTab.tsx:117-128,241-246`); no global keystroke buffer, focus-dependent; printed labels not scannable (`BarcodePreview.tsx:23-31`); generated barcodes lack EAN-13 check digit (`productService.ts:60-63`) |
| 13 | Inventory movement traceability | **❌ Broken** | wrong tx types for sales/adjustments/transfers; no reason/user/location/batch fields (`types/purchase.ts:101-109`); adjustment reason discarded (`InventoryPage.tsx:96`); ledger/map drift (`purchaseService.ts:175,181`) |
| — | Keyboard shortcuts F2/F4/F6/F8/ESC | **⚠️ Implemented, unguarded** | `PosBillingTab.tsx:176-206` — no "modal open" guard (F4 holds bill mid-payment); ESC doesn't close PaymentModal |
| — | Customer mobile validation / duplicate check | **✅ Implemented** | `customerService.ts:56-68` (`/^[6-9]\d{9}$/`, duplicate exclusion) — but POS quick-add skips it (`PosBillingTab.tsx:624-629`) |
| — | Credit limit / outstanding management | **❌ Mock** | outstanding = static `openingBalance` (`CustomerProfileModal.tsx:36`); credit sales never accrue; `creditLimit` never enforced |

**Requires business confirmation:** store GSTIN/address on receipts; refund-method policy (must match original tender?); whether exchanges may override condition; invoice number format (`INV-YYYY-NNNN` recommended, current seeds use two formats); rounding convention (half-up to ₹); whether damaged returns should create a write-off stock movement; loyalty points program scope.

---

## 10. Missing API Endpoints

Consolidated from all modules (≈70 endpoints). Prefix `/api` (already set at `main.ts:8`).

**Auth & users (0 exist):**
`POST /auth/login` · `POST /auth/logout` · `POST /auth/refresh` · `GET /auth/me` · `GET|POST /users` · `PATCH /users/:id` · `PATCH /users/:id/roles`

**Products & categories (0 domain endpoints):**
`GET|POST /products` · `GET|PATCH|DELETE /products/:id` · `PATCH /products/:id/status` · `GET /products/barcode/:code` · `GET /products/check-unique?sku=&barcode=` · `POST /products/import` · `GET /products/export` · `POST /products/:id/image` · `GET|POST|PATCH /product-categories` · *(existing)* `POST /products/ai-detect` — needs persistence + frontend wiring

**Suppliers & purchases (0):**
`GET|POST /suppliers` · `GET|PATCH|DELETE /suppliers/:id` · `GET /suppliers/:id/statement` · `GET|POST /purchases` · `GET|PATCH /purchases/:id` (PATCH must reverse/re-apply stock + payables) · `POST /purchases/:id/receive` (batch/expiry capture) · `GET|POST /purchase-returns` · `GET|POST /supplier-payments` · `GET /supplier-payments/:id/receipt`

**Inventory (0):**
`GET /stock` · `GET /stock/transactions` · `POST /stock/movements` (typed in/out) · `POST /stock/adjustments` · `GET|POST /stock/transfers` · `POST /stock/transfers/:id/receive` · `GET /stock/low-stock` · `GET /stock/valuation` · `GET /stock/reconcile` · `GET|POST /expiry-batches`

**POS & sales (0):**
`GET|POST /sales/invoices` (atomic: validate stock → decrement → number; `Idempotency-Key` header) · `GET /sales/invoices/:id` · `GET /sales/invoices/export` · `GET /sales/summary` (server day-boundary) · `GET|POST|DELETE /pos/held-bills` · `POST /pos/held-bills/:id/resume` · `GET /pos/next-invoice-number`

**Returns & refunds (0):**
`GET|POST /returns` (server validates qty vs invoice − prior returns) · `POST /returns/:id/confirm` (atomic condition-based restock + refund) · `GET /returns/eligibility` · `POST /exchanges` (single atomic endpoint: restock + replacement sale with correct GST) · `POST /refunds` (status transitions incl. reject) · `POST /stock/write-offs`

**Customers (0):**
`GET|POST /customers` · `GET|PATCH /customers/:id` · `PATCH /customers/:id/status` · `GET /customers/:id/profile` · `POST /customers/:id/payments` · `POST /customers/import` · `GET /customers/export` · `GET /customers/reports/top`

**Reports/settings/infra (0):**
`GET /reports/sales|purchases|stock|gst` · `GET|PATCH /settings/store` · `GET /audit-logs` · `GET /health` (should check DB readiness) · WebSocket gateway (`.env.example:14` declares `VITE_WS_URL` but no WS exists)

---

## 11. Security and Data Integrity Risks

**Critical**

| ID | Risk | Evidence |
|---|---|---|
| SEC-1 | No authentication/authorization anywhere; GST invoices editable by anyone with browser access | `LoginPage.tsx:38-44`, `AppRoutes.tsx:41-55` |
| SEC-2 | Gemini API key transmitted in URL query string → leaks into logs/proxies | `products.controller.ts:40` |
| SEC-3 | POS stock key mismatch → oversell guard inert; POS unsellable | `BillingPage.tsx:28` vs `purchaseService.ts:13` |
| SEC-4 | Displayed total ≠ charged total (percent discount) | `PosBillingTab.tsx:166-169` vs `BillingPage.tsx:72,241` |

**High**

| ID | Risk | Evidence |
|---|---|---|
| SEC-5 | Non-atomic multi-key commits → silent inventory loss on partial failure | `billingService.ts:287-291`, `salesReturnService.ts:126-128` |
| SEC-6 | No cross-tab locking → concurrent oversell/lost updates on 15 keys | all services (no `storage` listener, no `navigator.locks`) |
| SEC-7 | Count-based ID/number generation → duplicate invoices/returns/supplier codes after deletions | `billingService.ts:251-253`, `purchaseService.ts:137-145`, `salesReturnService.ts:73-77` |
| SEC-8 | Exchange workflow can half-commit (sale saved, return fails; result ignored) | `ExchangeTab.tsx:126`, `SalesReturnsPage.tsx:48-61` |
| SEC-9 | ValidationPipe without DTOs — unknown body keys accepted silently | `main.ts:13-18`, 0 DTOs |
| SEC-10 | Demo seed data auto-written into "production" localStorage; orphan cross-references | `billingService.ts:14-198`, `productService.ts:14` |

**Medium**

- CSV exports do not escape quotes/formulas (Excel injection): `SalesHistoryTab.tsx:46-59`, `ProductsPage.tsx:132`, `CustomersPage.tsx:81-100`, `PurchaseHistoryTab.tsx:44`, `InventoryPage.tsx:121`.
- CSV imports use naive `line.split(',')` (quoted commas corrupt rows): `ImportExportModal.tsx:66-68`, `CustomerImportModal.tsx`.
- Payment-method enum drift `'Cash'` vs `'CASH'` → zeroed financial summaries (`SalesSummaryTab.tsx:17,23`).
- Walk-in customer id mismatch breaks customer analytics linkage (`BillingPage.tsx:142` vs `billingService.ts:15`).
- UTC date bucketing shifts "today" to 05:30 IST (`billingService.ts:272`, `SalesSummaryTab.tsx:10,13`).
- Base64 product images in localStorage → `QuotaExceededError` crash risk (`ProductFormModal.tsx:95-104`).
- No Helmet/rate limiting/CSRF; CORS origin from env but credentials enabled (`main.ts:9-12`).
- `@types/express ^5` against Nest 10 / Express 4 (masked by `skipLibCheck`).
- Corrupt JSON in localStorage silently swallowed, never repaired (all loaders).

**Low:** no print CSS (whole app prints), inconsistent store addresses on receipts, dead nav links, hardcoded cashier, toast timer races (`ProductsPage.tsx:64-67` et al.).

---

## 12. Build and Test Results

All commands executed on 2026-12-18 (Linux, Node v24.21.0, npm 11.19.0). **Actual results:**

| # | Command | Exit code | Output / warnings |
|---|---|---|---|
| 1 | `npm ci --no-audit --no-fund` | **0** | 481 packages in 48 s. Warnings: deprecated `node-abort-controller@3.1.1`, deprecated `glob@10.4.5`; npm `install-scripts` notice for 5 packages (`@nestjs/core`, `@prisma/client`, `@prisma/engines`, `esbuild`, `prisma`) |
| 2 | `npm run prisma:generate` | **0** | Prisma Client v6.19.3 generated (schema has **zero models**) |
| 3 | `npm run build:frontend` (`tsc -b && vite build`) | **0** | 2316 modules, built in 3.39 s. **Warning:** main chunk `index-Bm1Ozm0j.js` = **515.25 kB** (gzip 136.66 kB) exceeds 500 kB → code-splitting recommended. CSS 325.76 kB |
| 4 | `npm run build:backend` (`nest build`) | **0** | clean |
| 5 | `npm run build:shared` (`tsc -p tsconfig.json`) | **0** | clean |
| 6 | `npm test` / lint | **N/A** | **No `test` or `lint` scripts exist in any package.json; zero spec/test files and zero ESLint/Prettier configs in the repository** — nothing to run |

**Not executed (out of audit scope / requires approval):** `prisma migrate` / `db push` (no database configured; destructive-schema commands prohibited), backend runtime smoke test (no `.env`, no PostgreSQL).

**Reported vs verified:** the handoff claim "frontend production build verified, exit 0" is now **independently verified**. All other handoff claims (module completeness, business rules) remain *reported* except where confirmed or contradicted by this audit.

---

## 13. Linux Compatibility Issues

| Area | Finding | Severity |
|---|---|---|
| npm scripts | All scripts are cross-platform (`npm --workspace=...`); **no Windows-only commands** | none |
| Handoff doc | `yaazhi-progress-handoff.md` references `c:\ramu\supermarket\billing-inventory-system` and ```powershell``` blocks — instructions are Windows-specific but documentation-only | low |
| Line endings | No `.gitattributes`; CRLF/LF mixing possible (not observed to break builds) | low |
| Env loading | Backend `envFilePath: ['../../.env', '.env']` resolves relative to **cwd** — works only when started via workspace scripts from repo root context; fragile under systemd/Docker | medium |
| Node version | No `engines`/`.nvmrc`; Node 24 works (verified), but global `fetch` in backend requires Node ≥ 18 | low |
| Paths | No hardcoded backslashes found in source | none |
| Install scripts | npm 11 `install-scripts` allowlist notice — 5 packages need approval on strict setups (CI implications) | low |

---

## 14. Recommended Development Roadmap

Dependency-aware phases. **Prerequisite for all: Phase 0 approval of §15 decisions.**

### Phase 0 — Baseline & critical frontend fixes (1–2 days)
- **Scope:** fix SEC-3 stock key, SEC-4 discount mismatch, payment-method enum drift, walk-in id mismatch, add print CSS; decide demo-seed policy; establish CI running the 5 verified build commands.
- **Prerequisites:** this audit approved.
- **Acceptance:** POS can add/scan real products; cart total == payment total; builds green in CI.
- **Risks:** touching POS math may alter receipts — snapshot current behavior first.
- **Tests:** manual POS smoke checklist; add first Vitest unit tests for money math.

### Phase 1 — Database & backend foundation (3–5 days)
- **Scope:** full Prisma schema (§8.1) with Decimal money, unique constraints, `StockMovement` enum, `NumberSequence`; migrations; `ApiResponse` envelope filter; DTO classes + `forbidNonWhitelisted`; structured logging; Swagger; env validation; health check with DB ping; seed script.
- **Prerequisites:** PostgreSQL provisioned; `DATABASE_URL` set.
- **Acceptance:** `prisma migrate dev` applies cleanly; Swagger renders; one sample CRUD module round-trips.
- **Risks:** schema churn — get entity review sign-off before migrating.
- **Tests:** repository-level tests for sequences and stock ledger math.

### Phase 2 — Authentication & authorization (2–4 days)
- **Scope:** users/roles (reuse `UserRole` in `@billing/shared`), JWT login, `AuthGuard` + `RolesGuard`, frontend login wiring, protected routes, session logout, audit `userId`.
- **Prerequisites:** Phase 1.
- **Acceptance:** invalid login rejected; `/billing` redirects when unauthenticated; every write endpoint records actor.
- **Tests:** e2e auth flow; role-denial tests.

### Phase 3 — Products & barcodes (3–5 days)
- **Scope:** product/category CRUD, uniqueness checks (SKU/barcode with EAN-13 check digit), CSV import/export server-side, image upload, wire existing `ai-detect`.
- **Acceptance:** duplicate SKU/barcode rejected with 409; POS lookup by barcode works against DB.
- **Tests:** uniqueness, import validation, barcode generation unit tests.

### Phase 4 — Purchases & suppliers (4–6 days)
- **Scope:** supplier CRUD + statement, purchase invoice create/update **transactional** (stock + payables re-sync on edit), purchase returns (qty vs purchased **and** on-hand), supplier payments (≤ outstanding, FIFO invoice allocation), batch/expiry capture at receive.
- **Prerequisites:** Phases 1, 3.
- **Acceptance:** editing a purchase updates stock ledger and supplier outstanding atomically; ledger Σ == stock map.
- **Tests:** integration tests for edit/payment/return edge cases.

### Phase 5 — Inventory & stock (4–6 days)
- **Scope:** typed stock movements (all enum values), adjustments with persisted reason/user, transfers with two-phase receive, low-stock/expiry queries, valuation, reconciliation endpoint.
- **Prerequisites:** Phases 1, 3, 4.
- **Acceptance:** every stock change has a typed ledger row with reference + actor; reconciliation passes after any sequence of operations.
- **Tests:** property test — ledger Σ == balance after random operation sequences.

### Phase 6 — POS billing & sales (5–8 days)
- **Scope:** atomic `POST /sales/invoices` with server-side stock check/decrement, idempotency key, server-issued invoice numbers, split payments, held bills per counter/cashier, sales history/summary with store-timezone day boundaries, single source of truth for totals (shared calc module), print payloads.
- **Prerequisites:** Phases 1–5; Phase 0 money-math fix.
- **Acceptance:** concurrent-sale test cannot oversell; double-click charges once; displayed total == stored total; held bills visible across counters.
- **Tests:** concurrency tests, idempotency tests, GST rounding unit tests (inclusive/exclusive).

### Phase 7 — Sales returns & refunds (4–6 days)
- **Scope:** eligibility endpoint (server truth), condition-based restock, write-off movements for damaged/expired, atomic `POST /exchanges` with correct GST, refund status workflow incl. reject.
- **Prerequisites:** Phase 6.
- **Acceptance:** over-return impossible; exchange either fully commits or fully rolls back; refund ≤ amount paid.
- **Tests:** eligibility matrix, exchange atomicity, refund policy tests.

### Phase 8 — Customer management (3–4 days)
- **Scope:** customer CRUD + mobile uniqueness, profile/ledger derived from invoices (real outstanding, credit-limit enforcement decision), payments posting to ledger, import/export.
- **Prerequisites:** Phases 6, 7.
- **Acceptance:** outstanding = Σ credit sales − payments; walk-in linkage consistent.
- **Tests:** ledger derivation tests, import validation.

### Phase 9 — Reports & dashboards (3–5 days)
- **Scope:** sales/purchase/stock/GST reports, KPI dashboards replacing client-side aggregates, CSV/PDF export; implement or remove dead nav routes (`/reports`, `/users`, `/backup`, `/settings`).
- **Acceptance:** every sidebar link resolves; GST report reconciles with invoice sum.

### Phase 10 — Integration testing & security hardening (3–5 days)
- **Scope:** e2e suite (Playwright + Supertest), rate limiting, Helmet, CORS lockdown, permission matrix review, audit-log review, secret scan, dependency audit.
- **Acceptance:** CI gate green; OWASP checklist reviewed.

### Phase 11 — Deployment readiness (2–4 days)
- **Scope:** Docker/compose (app + PostgreSQL), prod env validation, migration runbook, backup/restore procedure, log aggregation, `prisma migrate deploy` in release step, frontend chunk splitting (§12 warning).
- **Acceptance:** fresh-machine deploy reproduces a working system from docs alone.

---

## 15. Decisions Requiring Approval

1. **Documentation write (approved):** create `docs/PROJECT_CODEBASE_AUDIT.md` — this document. No application source code modified. *(write blocked by plan-mode permissions; staged copy pending approval to place at target path)*
2. **Dependency installation (approved):** `npm ci` + build verification executed (§12).
3. **Database provisioning:** local vs server PostgreSQL for development; who holds credentials; migration strategy (`migrate dev` vs `db push`) — *no DB commands will run without separate approval*.
4. **Demo/seed data policy:** remove the seeded demo invoices/suppliers/returns/customers for production, or gate behind `NODE_ENV=development`? (Recommend: remove; they corrupt reports and create orphan references.)
5. **Fix-first list:** approval to fix the critical frontend defects (stock key, discount math, payment-method enums, walk-in id) in Phase 0 before backend wiring — these require modifying application source code.
6. **Invoice numbering format:** confirm `INV-YYYY-NNNN` (year-scoped DB sequence) and equivalent series for `PUR-`, `RET-`, `PAY-`, `SUP-`.
7. **Business policies:** refund tender-matching rule; credit-limit enforcement; loyalty program scope; multi-location stock model (single store vs warehouses); counter/terminal identification scheme.
8. **Tech constraints reaffirmed:** no stack changes, no dependency upgrades without approval (note: Nest 10 / Prisma 6 / React 18 are current and compatible as locked).

---

## 16. Immediate Next Steps

1. **Review this report** — confirm/correct findings, especially the §9 items needing business confirmation.
2. **Approve Phase 0** (critical frontend fixes + seed-data policy) — currently blocked by "do not modify source" instruction.
3. **Provision PostgreSQL** and provide `DATABASE_URL` (never commit it; `.env` is gitignored).
4. **Approve Phase 1** schema design review before any migration is run.
5. **Establish CI** running: `npm ci` → `prisma generate` → `build:shared` → `build:frontend` → `build:backend` (all verified green today).
6. **Backlog hygiene:** record the ranked defect list (§11, plus module-specific bugs in §6) as tracked issues before implementation begins.

---

*End of audit. No application source code, schema, dependencies, or git state were modified beyond: `npm ci` (node_modules), `prisma generate` (generated client), build outputs (`dist/`, all gitignored), and this document.*
