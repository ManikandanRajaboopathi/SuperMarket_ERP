# Yaazhi Super Store ERP

Commercial billing and inventory management software for a single-store supermarket, targeting desktop, web, tablet, mobile and POS billing terminals.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18 · TypeScript · Vite 6 · Bootstrap 5.3 · Bootstrap Icons · Lucide React · GSAP · React Router 7 |
| Backend | Node.js 24 · NestJS 10 · TypeScript · class-validator · class-transformer |
| Database | PostgreSQL 18 (native, local) · Prisma ORM 6 |
| Cloud | Neon PostgreSQL (AWS Singapore) for sync/reporting · Render as planned backend host — local PostgreSQL stays authoritative |
| Shared | TypeScript monorepo workspace `@billing/shared` |
| Tooling | npm workspaces · TypeScript 5 (strict) |

No microservices, Redis, Kafka, message queues, Electron or container runtime.

## Monorepo structure

```
yaazhi_super_store/
├── apps/
│   ├── frontend/                 # React + Vite + Bootstrap 5.3 prototype UI
│   └── backend/                  # NestJS modular monolith
├── packages/
│   └── shared/                   # Shared TypeScript types (@billing/shared)
├── prisma/
│   └── schema.prisma             # PostgreSQL Prisma schema (foundation models land in Phase 01C)
├── tests/
│   └── prototype/                # Permanent headless-Chrome regression suites (part-a/b/b-dev/c)
├── docs/                         # Approved architecture, database, business and testing documentation
├── .env.example                  # Environment template (placeholders only)
├── .gitignore
├── package.json                  # npm workspaces root
└── README.md
```

## Getting started

### 1. Environment

Copy the template and edit it locally. Never commit `.env`.

```bash
cp .env.example .env
```

Set `DATABASE_URL` to your local PostgreSQL development database. Special characters in
passwords must be percent-encoded inside connection URLs.

### 2. Install dependencies

```bash
npm install
```

### 3. Prisma

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Run the development servers

```bash
npm run dev:frontend     # Vite dev server
npm run dev:backend      # NestJS watch mode
```

### 5. Build

```bash
npm run build:shared
npm run build:frontend
npm run build:backend
```

## Implementation status

Accurate as of Phase 01A. See [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) for the live record.

| Area | Status |
|---|---|
| Phase 00 — Prototype baseline | Complete |
| Phase 00A — Architecture and documentation approval | Complete |
| Phase 00B — Prototype stabilization and permanent regression suites | Implementation complete; owner conditional acceptance recorded; outstanding manual QA carried into integration testing and UAT |
| Phase 01 — Database and backend foundation | In progress (01A: repository hygiene, environment, connectivity) |
| Prisma schema | Scaffold only; foundation models are introduced in Phase 01C after a migration review gate |
| Backend API | Health endpoint and an optional product image AI-detection endpoint; versioned API standards, Swagger and HTTP security arrive in Phase 01B |
| Frontend | Full single-store prototype UI persisting to browser storage. **It does not yet call the backend API.** |
| Permanent regression suites | `tests/prototype/` — 123/123 checks passed (19 Dec 2026) |

Features described in the roadmap and design documents are **planned**, not implemented, unless the status table above says otherwise.

## Documentation

| Topic | Document |
|---|---|
| System design | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Database and migrations | [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) |
| Business rules | [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md) |
| API contracts | [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) |
| Roadmap and gates | [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md) |
| Live status | [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) |
| Decisions (ADR) | [`docs/DECISION_LOG.md`](docs/DECISION_LOG.md) |
| Test checklist | [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md) |
| Regression suites | [`tests/prototype/README.md`](tests/prototype/README.md) |

Project rules and conventions: [`AGENTS.md`](AGENTS.md).

## License

See [`LICENSE`](LICENSE).
