# Yaazhi Super Store — Progress Handoff

## 1. Scope Summary
**Yaazhi Super Store** is a full-featured Supermarket Billing & Inventory Management Web Application built with React, TypeScript, Vite, and Bootstrap 5.3 (frontend) alongside a NestJS + Prisma + PostgreSQL backend scaffold. The application covers 6 core supermarket modules:
1. Product & Barcode Management
2. Purchase & Supplier Management
3. Inventory & Stock Management
4. POS Billing & Sales Management
5. Sales Return & Refund Management
6. Customer Management

## 2. Current Status
- **Frontend**: All 6 modules are implemented and verified with a clean production build (`tsc -b && vite build`, exit code `0`).
- **Data Layer**: Frontend services currently persist data in browser `localStorage` with realistic demo/sample datasets so all workflows function end-to-end without a live database.
- **Backend / Database**: NestJS + Prisma (`prisma/schema.prisma`) exists in `apps/backend`, but `DATABASE_URL` is not yet configured in `.env` and frontend services are not yet wired to REST API endpoints.

## 3. Repos or Branch Names
- **Remote Repository**: `https://github.com/ManikandanRajaboopathi/SuperMarket_ERP.git`
- **Local Workspace**: `c:\ramu\supermarket\billing-inventory-system`
- **Branch**: Run `git branch` locally to confirm (`main` / `master` — initial commit/push pending if not yet committed).

## 4. Where Design / Prototype Files Live
- **Global Styles & Theme**: `apps/frontend/src/styles/custom.css`
- **Layout & Navigation**: `apps/frontend/src/components/layout/AppLayout.tsx`
- **Routes**: `apps/frontend/src/routes/AppRoutes.tsx`
- **Shared Components**: `apps/frontend/src/components/common/` (`CustomSelect.tsx`, `ActionTriggerButton.tsx`)
- **Branding Assets**: `apps/frontend/src/assets/images/` (`logo.png`, `logo-1.png`, `parcel.png`, login video)
- **Module Pages**:
  - `apps/frontend/src/pages/auth/LoginPage.tsx`
  - `apps/frontend/src/pages/products/`
  - `apps/frontend/src/pages/purchases/` & `apps/frontend/src/pages/suppliers/`
  - `apps/frontend/src/pages/inventory/`
  - `apps/frontend/src/pages/billing/` & `apps/frontend/src/pages/sales/`
  - `apps/frontend/src/pages/returns/`
  - `apps/frontend/src/pages/customers/`

## 5. Dependencies or Tools
- **Frontend**: React, TypeScript, Vite (`v6.4.6`), Bootstrap 5.3, Bootstrap Icons, Lucide React, React Router
- **Backend**: NestJS (`@nestjs/*`), Prisma (`@prisma/client` / `prisma`), PostgreSQL
- **Runtime**: Node.js & npm workspaces (`apps/frontend`, `apps/backend`)

## 6. Completed Tasks
- Login page with looping background video and responsive layout.
- Custom Yaazhi Super Store theme (`#02311F`, `#0e8a53` -> `#055c35`, `#F8AA25` -> `#C78005`), segmented tabs, and shared UI controls.
- **Module 1 — Product & Barcode Management** (`/products`): Table/Grid views, search/filter/sort, Add/Edit/View/Toggle Status, Barcode & Category management, CSV import/export.
- **Module 2 — Purchase & Supplier Management** (`/purchases`, `/suppliers`): Dashboard, Suppliers, New Purchase Entry, Purchase History, Purchase Returns, Supplier Payments.
- **Module 3 — Inventory & Stock Management** (`/inventory`): Dashboard, Current Stock, Stock In, Stock Out, Stock Adjustment, Stock Transfer, Low Stock Alerts, Expiry & Batch Management, Stock Movement History, Valuation.
- **Module 4 — POS Billing & Sales Management** (`/billing`, `/sales`): POS Billing with barcode scanner input, keyboard shortcuts (`F2`, `F4`, `F6`, `F8`, `ESC`), Payment Modal (Cash/UPI/Card/Bank/Split), Printable Invoice (`58mm`/`80mm`/`A4`), Held Bills, Sales History, Sales Summary.
- **Module 5 — Sales Return & Refund Management** (`/returns`): Return Dashboard, Create Return with eligible qty validation & condition-based stock updates, Return History, Printable Return Receipt, Product Exchange workflow.
- **Module 6 — Customer Management** (`/customers`): Dashboard, Customer List, Add/Edit with mobile validation & duplicate check, 5-tab Customer Profile, CSV Import/Export, Reports.

## 7. Pending Tasks
- Configure PostgreSQL `DATABASE_URL` in `.env` and push Prisma schema (`npx prisma db push`).
- Connect frontend services (`productService.ts`, `purchaseService.ts`, `inventoryService.ts`, `billingService.ts`, `salesReturnService.ts`, `customerService.ts`) to NestJS `/api/*` endpoints.
- Push local commits to GitHub remote (`origin`).

## 8. Known Issues / Risks
- **Local-only persistence**: Data is currently stored in `localStorage`; clearing browser storage resets demo data, and multi-counter LAN sync requires backend API + PostgreSQL integration.
- **Bundle size**: Vite build warns that the main JS chunk exceeds 500 kB (`~515 kB`); route-based code splitting (`React.lazy`) can be added later.

## 9. Environment Setup Steps
1. Install dependencies from `c:\ramu\supermarket\billing-inventory-system`:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in values.
3. Run frontend dev server:
   ```powershell
   npm --workspace=apps/frontend run dev
   ```
4. Build frontend for production:
   ```powershell
   npm run build:frontend
   ```

## 10. How to Obtain Credentials (No Secrets Included)
- **PostgreSQL (`DATABASE_URL`)**: Obtain local or server PostgreSQL username, password, host/port (`5432`), and database name from the machine's PostgreSQL installation (see `.env.example` for format).
- **Gemini API Key (`GEMINI_API_KEY`)**: Generate from Google AI Studio if AI features are enabled.
- **JWT Secret (`JWT_SECRET`)**: Generate a secure random string for backend auth tokens.

## 11. Next Steps
1. Commit and push current code to `https://github.com/ManikandanRajaboopathi/SuperMarket_ERP.git`.
2. Set up PostgreSQL and configure `DATABASE_URL` in `.env`.
3. Run `npx prisma db push` and start the NestJS backend (`apps/backend`).
4. Replace `localStorage` calls in frontend services with `fetch` / API client calls to `VITE_API_BASE_URL`.

## 12. Blockers
- **Database connection**: `DATABASE_URL` is not yet configured in `.env`, blocking Prisma migrations and backend API testing.

## 13. Decision Log
- **Bootstrap 5.3 over Tailwind CSS**: Standardized on Bootstrap 5.3 + `custom.css` across all 6 modules for consistency.
- **Centralized Stock Rules**: Stock is deducted only upon confirmed POS payment (never on cart add or held bill) and restored to sellable stock only when returned items are marked `Good / Resalable`.
- **Single Customer Store**: POS Billing and Customer Management share `yaazhi_customers_v1` to avoid duplicate customer records.

## How to Continue Checklist
- [ ] Run `git status` and commit/push changes to GitHub
- [ ] Verify PostgreSQL is running and add `DATABASE_URL` to `.env`
- [ ] Run `npx prisma db push` from `c:\ramu\supermarket\billing-inventory-system`
- [ ] Start backend (`npm --workspace=apps/backend run start:dev`) and frontend (`npm --workspace=apps/frontend run dev`)
- [ ] Migrate frontend `localStorage` services to NestJS API endpoints
