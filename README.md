<<<<<<< HEAD
# SuperMarket_ERP
Yaazhi Super Market
=======
# Billing & Inventory Management Software

Commercial Billing and Inventory Management Software built for Desktop, Web, Tablet, Mobile, and POS Billing devices.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Bootstrap 5.3, Bootstrap Icons, Custom CSS, React Router
- **Backend:** Node.js, NestJS, TypeScript, REST API
- **Database:** PostgreSQL, Prisma ORM
- **Shared:** TypeScript monorepo (`@billing/shared`)

## Project Structure

```
billing-inventory-system/
├── apps/
│   ├── frontend/          # React + Vite + Bootstrap 5.3
│   └── backend/           # NestJS + Prisma
├── packages/
│   └── shared/            # Shared TypeScript types
├── prisma/
│   └── schema.prisma      # PostgreSQL Prisma schema
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

### 1. Environment Variables

Copy `.env.example` to `.env` and update `DATABASE_URL` with your PostgreSQL credentials:

```bash
cp .env.example .env
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Prisma & Database Setup

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Run Development Servers

- **Frontend:**
  ```bash
  npm run dev:frontend
  ```
- **Backend:**
  ```bash
  npm run dev:backend
  ```
>>>>>>> origin/master
