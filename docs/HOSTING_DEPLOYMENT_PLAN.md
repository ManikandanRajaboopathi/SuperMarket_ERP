# HOSTING_DEPLOYMENT_PLAN.md — Yaazhi Super Store ERP

**Status:** 🟢 **PARTIALLY IMPLEMENTED** — Render backend deployed by the owner (pre-Phase-01B build); GitHub Pages **prepared, committed and deployed** 22 Dec 2026 (run `50996044608`, success; live smoke 41/41) · **Created:** 22 December 2026 · **Updated:** 22 December 2026
**Branch:** `mani` · **Repository:** `ManikandanRajaboopathi/SuperMarket_ERP` (PUBLIC, default branch `main`)

> This document is a deployment **readiness audit and plan**. Where a step has been carried out it is marked explicitly. Nothing is pushed, and no workflow is run, without the owner's instruction.

**Current deployment state**

| Target | State |
|---|---|
| Render backend | ✅ **initial deployment succeeded** (owner) — `https://yaazhi-erp-cloud-api.onrender.com`, health `GET /api/health` → **200** `{"status":"ok","service":"billing-inventory-backend"}`, deployed commit **`29a24cc`** |
| GitHub Pages | ✅ **deployed** (22 Dec 2026) — `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`, built from `mani` @ `992d93b`, run [`50996044608`](https://github.com/ManikandanRajaboopathi/SuperMarket_ERP/actions/runs/50996044608) |

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`DECISION_LOG.md`](DECISION_LOG.md) (ADR-023, ADR-024) · [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md)

---

## 0. Selected infrastructure (owner, 21–22 Dec 2026)

| Concern | Provider | Role |
|---|---|---|
| Authoritative operational DB | **Local PostgreSQL 18.6** (`127.0.0.1:5432`) | Billing, stock, loyalty, auth, sync source. Never leaves the store LAN. |
| Cloud sync / reporting DB | **Neon PostgreSQL 18.7, AWS Singapore** | One-way sync target; read-only reporting. Never authoritative. |
| Backend hosting | **Render** | Planned host for the **cloud** backend only. |
| Frontend demo / future cloud reporting UI | **GitHub Pages** | Static React build. |
| Source control | **GitHub** `ManikandanRajaboopathi/SuperMarket_ERP` | Development branch `mani`. |

**Binding rule restated:** the local operational backend is **never** deployed against Neon, and `DATABASE_URL` / `SHADOW_DATABASE_URL` are **never** replaced with a cloud URL. Local billing keeps working with no internet (ADR-023).

---

## 1. Render backend readiness

> **Status: initial deployment succeeded (owner, 22 Dec 2026).** Service `https://yaazhi-erp-cloud-api.onrender.com`, health endpoint `GET /api/health`, deployed commit `29a24cc`. The commands below are the ones the service was built with.
>
> ⚠️ **Open verification:** `29a24cc` contains **one** NestJS application with a single `DATABASE_URL`. The owner must confirm which database that Render service is pointed at — it must **not** be the local operational database (unreachable from Render) and the local credentials must never have been entered into Render. See §7 decision 1.

### 1.1 Facts verified against the repository

| Item | Finding | Evidence |
|---|---|---|
| Monorepo root | Repo root (`package.json` with `workspaces: ["apps/*","packages/*"]`) | root `package.json` |
| Lockfile | `package-lock.json`, **lockfileVersion 3**, 544 packages → `npm ci` is the correct install command | `package-lock.json` |
| Prisma generate | `npx prisma generate --schema=prisma/schema.prisma` | ✅ **verified exit 0**, Client v6.19.3 |
| Build order | `build:shared` → `build:backend` → `build:frontend` | ✅ all three **verified exit 0** (22 Dec 2026) |
| Backend build | `nest build` → `apps/backend/dist/main.js` | ✅ file exists after build |
| Start entry | `node dist/main` with **cwd = `apps/backend`** | ✅ **verified**: started, served health 200 |
| Health endpoint | **`GET /api/health`** → `{"status":"ok","service":"billing-inventory-backend","timestamp":…}` | ✅ **verified HTTP 200** |
| Host binding | `app.listen(port)` (no host arg) binds **all interfaces** | ✅ **verified** socket `LISTEN *:3999` — satisfies Render's `0.0.0.0` requirement with **no source change** |
| PORT handling | `Number(process.env.PORT) \|\| 3000` | ✅ **verified**: started with `PORT=3999` while root `.env` says `4000` → listened on 3999, so a platform-provided `PORT` wins over `.env` |
| CORS | `origin: process.env.CORS_ORIGIN \|\| 'http://localhost:5173'`, `credentials: true` | ✅ **verified** preflight `204` + `Access-Control-Allow-Origin` echo |
| Node engines | **No** `engines` field, no `.nvmrc` | local verified on **Node v24.21.0** |
| Cloud entry point | **Does not exist** — single NestJS app, single `AppModule`, single `dist/main.js` | `apps/backend/src/` |
| `.env` loading | `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] })` | both paths are absent on Render → platform env vars are used (safe) |

### 1.2 Exact commands (root directory = repository root)

```bash
# install
npm ci

# prisma client — must run before the backend starts (PrismaService extends PrismaClient)
npx prisma generate --schema=prisma/schema.prisma

# build (order matters)
npm run build:shared
npm run build:backend

# run
npm --workspace=apps/backend run start:prod     # == node dist/main, cwd apps/backend
```

**Render service settings**

| Setting | Value |
|---|---|
| Root Directory | *(repository root — leave empty / `/`)* |
| Build Command | `npm ci && npx prisma generate --schema=prisma/schema.prisma && npm run build:shared && npm run build:backend` |
| Start Command | `npm --workspace=apps/backend run start:prod` |
| Health Check Path | `/api/health` |
| Node version | **24** (matches the verified local toolchain); use 22 LTS only if 24 is unavailable in Render's build image |
| Instance | owner decision (see §7) |

> `npm ci` is the correct command but was **not executed** in this audit — dependency installation is out of scope for Phase 01A. Phase 00 recorded `npm ci` exit 0 for this lockfile.

### 1.3 Environment variables for Render (names only — no values)

| Variable | Purpose | Notes |
|---|---|---|
| `NODE_ENV` | `production` | set by the platform |
| `PORT` | HTTP port | injected by Render; overrides `.env` (verified) |
| `DATABASE_URL` | runtime database | **must be a cloud URL only on the cloud backend** — never the local one |
| `CORS_ORIGIN` | allowed origin | must be set explicitly; otherwise the code falls back to `http://localhost:5173` |
| `TZ` | `Asia/Kolkata` | consistent with local |
| `ENABLE_CLOUD_SIM` | `false` | unchanged |
| `GEMINI_API_KEY` | optional AI detection | secret; backend-only; **never** a `VITE_*` |
| `CLOUD_DIRECT_DATABASE_URL` | Prisma **migrations** only | never used at runtime |

`SHADOW_DATABASE_URL`, `CORS_ORIGIN` fallback, `VITE_*`, `GEMINI_API_KEY` must **not** be copied into the repository or into GitHub Pages assets.

### 1.4 Neon pooled vs direct

**01B-SR1:** owner confirmation of local primary/shadow and Neon credential rotation is pending. Inventory direct/pooled consumers and the unverified Render database binding privately before rotating a shared role. Coordinate hosted changes separately. Verify new logins and revocation; record status only. Local dependency fixes do not patch the existing Render artifact. Production remains blocked.

- **Runtime (a hosted backend) → pooled endpoint.** Pooled connections are required behind a serverless/platform runtime with connection churn.
- **`prisma migrate` → direct (unpooled) endpoint**, via `CLOUD_DIRECT_DATABASE_URL`. Prisma migrations must not run through PgBouncer (ADR-023).
- ⚠️ **Observation:** the currently configured `CLOUD_DATABASE_URL` hostname does **not** contain Neon's `-pooler` suffix, so it appears to be the **direct** endpoint. Before any hosted backend uses it as its runtime pool URL, confirm with Neon whether a pooled endpoint exists and add it. This is an unresolved item (§7).

### 1.5 Local vs cloud backend separation — **required, not yet present**

The repository currently has exactly **one** NestJS application. Deploying *that* application to Render would give it `DATABASE_URL` as its only database variable — i.e. it would be pointed at Neon, which is precisely what must not happen for the **operational** backend.

**Proposed separation (Phase 01F/12 work, not now):**

| | Local operational backend | Cloud backend on Render |
|---|---|---|
| Entry point | `apps/backend/src/main.ts` → `dist/main.js` | new `cloud-main.ts` (or a separate workspace) |
| `DATABASE_URL` | local PostgreSQL | Neon |
| Purpose | billing, stock, auth, outbox producer | sync ingestion + read-only reporting API |
| Internet | not required | required |
| Auth | local RBAC (Phase 02) | must never expose operational data |

Until that separation exists, **no Render deployment should be made.**

### 1.6 Explicit non-goals

- ❌ Do not deploy the local operational backend against Neon.
- ❌ Do not replace the local `DATABASE_URL`.
- ❌ Do not expose local database credentials to Render.
- ❌ Do not run `prisma migrate` on Neon from CI without the direct endpoint and a reviewed migration (ADR-019 R1).

---

## 2. GitHub Pages frontend readiness

### 2.1 Facts verified against the repository

| Item | Finding |
|---|---|
| Repository visibility | **PUBLIC** (verified via `gh repo view`) → GitHub Pages eligible |
| GitHub Pages status | ✅ **enabled** (was 404 on 22 Dec; now `build_type: workflow`, `public: true`, `https_enforced: true`) |
| Default branch | `main` (**unchanged**); `mani` is the development branch and the deployment branch |
| Workflows | ✅ `.github/workflows/deploy-frontend.yml` **committed on `mani`** (`07b7155`) **and registered on `main`** (`80a4d62`, single-file commit) so `workflow_dispatch` is available |
| GitHub Pages source | ✅ set to **GitHub Actions** (owner) |
| Vite `base` | ✅ now `process.env.VITE_BASE_PATH || '/'` → default `/` locally, `/SuperMarket_ERP/` on Pages |
| Router | ✅ now **deployment-specific**: `HashRouter` when `VITE_ROUTER_MODE=hash`, otherwise `BrowserRouter` (local dev, preview and the permanent suites are unchanged) |
| Absolute `/images/…` literals | ✅ all **6** now use `` `${import.meta.env.BASE_URL}images/…` `` (LoginPage ×5, ProductsPage ×1) |
| `public/images` | 9 files → copied to `dist/images` (base-relative once `base` is set) |
| Bundled assets (logo, hero video) | in `src/assets` → hashed by Vite → base-safe |
| CSS font URLs | `url(/assets/…)` → base-safe **only if** `base` is set at build time |
| CDN / external runtime deps | **none** — Bootstrap, Bootstrap Icons, fonts, GSAP, Lucide all bundled locally ✅ offline rule |
| Demo seed data in prod bundle | **absent** — `installDemoData` / `yaazhiSeedDemo` count **0** in `dist/assets/*.js` (DEV-only branch tree-shaken) ✅ |
| `VITE_API_BASE_URL` | present in `.env` but **consumed by no frontend code** today (frontend makes zero API calls) |
| Build output | `apps/frontend/dist` — **28 MB** total (largest: 10.1 MB hero video, 8.6 MB logo PNG) — well within Pages limits |

### 2.2 Deployment configuration (implemented in the working tree)

| Setting | Value |
|---|---|
| Source | branch **`mani`** (owner decision, ADR-025) |
| Trigger | **manual `workflow_dispatch` only**, restricted to `refs/heads/mani` |
| Build command | `npm ci && npm run build:shared && npm run build:frontend` |
| Vite base | `VITE_BASE_PATH=/SuperMarket_ERP/` (read by `vite.config.ts`) |
| Router mode | `VITE_ROUTER_MODE=hash` (read by `App.tsx`) |
| Output directory | `apps/frontend/dist` |
| Node | 24 (same as Render) |

**Exact commands (from repository root) — the same ones the workflow runs:**

```bash
npm ci
npm run build:shared
VITE_BASE_PATH=/SuperMarket_ERP/ VITE_ROUTER_MODE=hash npm run build:frontend
```

> `base` is read from `VITE_BASE_PATH` in `vite.config.ts` so no CLI argument forwarding is needed; when the variable is unset the build is byte-for-byte the normal local build (base `/`).

### 2.3 React Router and deep links (resolved: option B, deployment-specific)

`BrowserRouter` + GitHub Pages = **no server-side rewrite**, so a refresh on a sub-route 404s.

**Chosen:** `App.tsx` selects `HashRouter` **only** when `VITE_ROUTER_MODE === 'hash'`, which the Pages workflow sets. Local development, `vite preview` and all permanent regression suites leave it unset and keep `BrowserRouter`, so their URLs and assertions are untouched.

| Option | Status |
|---|---|
| A. `404.html` SPA redirect | not used — no extra static file, no `index.html` script |
| **B. `HashRouter` (deployment-specific)** | ✅ **implemented** — deep links and refresh work as `…/SuperMarket_ERP/#/sales` |
| C. Accept root-only navigation | not used |

A `404.html` history fallback is therefore **not required**; the simulated Pages server (404 for any unknown path) passes with zero failed requests.

### 2.4 Environment-specific API base URL

- `VITE_API_BASE_URL` is a **build-time** variable and is **public** once bundled.
- It must contain **only a base URL** — never credentials, tokens or database URLs.
- Proposed values: local preview → `http://localhost:4000/api`; GitHub Pages demo → empty/absent (demo stays static) or the cloud reporting API origin once it exists.
- Because the frontend currently performs **no** network calls, the demo can ship with no API base URL at all — the smallest and safest option.

### 2.5 Manual deployment and rollback

- **Deploy (manual only):** push the branch, then Actions → *Deploy frontend to GitHub Pages* → *Run workflow* → select `mani` → *Run workflow*. The workflow does **not** run on push (`workflow_dispatch` only) and refuses any ref other than `refs/heads/mani`.
- **Rollback:** Actions → the last known-good run → *Run workflow* (re-deploy that artifact), or `git revert` the offending commit and re-run.
- **Verify:** open `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`, hard-refresh, and confirm branding, navigation, images and the login page render.

---

## 3. GitHub Actions workflow — ✅ created (`.github/workflows/deploy-frontend.yml`)

Not yet committed, pushed or run. Summary of the file that exists in the working tree:

| Aspect | Value |
|---|---|
| Name | `Deploy frontend to GitHub Pages` |
| Trigger | `workflow_dispatch` **only** (no push trigger) |
| Branch guard | build step fails unless `GITHUB_REF == refs/heads/mani`; deploy job has `if: github.ref == 'refs/heads/mani'` |
| Permissions | `contents: read`, `pages: write`, `id-token: write` |
| Concurrency | `group: github-pages`, `cancel-in-progress: false` |
| Install | `npm ci` at the **repository root** (npm workspaces) |
| Builds | `npm run build:shared` → `npm run build:frontend` with `VITE_BASE_PATH=/SuperMarket_ERP/`, `VITE_ROUTER_MODE=hash` |
| Node | `24` with `cache: npm` |
| Artifact | `actions/upload-pages-artifact@v3` with `path: apps/frontend/dist` **only** |
| Deploy job | `actions/deploy-pages@v4` against the `github-pages` environment |
| Secrets | **none** — no database URL, no API key, no token |

YAML parsed and structure verified (`workflow_dispatch`, both jobs, 8 build steps, env block present).

### 3.1 Deployment eligibility (resolved 22 Dec 2026) — ✅ deployed

| Fact | Value |
|---|---|
| Repository default branch | **`main`** — **unchanged** (never switched, never merged into) |
| GitHub rule | *"This event will only trigger a workflow run if the workflow file exists on the default branch."* — the **Run workflow** button and `gh workflow run` / the dispatch API only work once the file is present on `main`. Once it has run at least once it can then be dispatched against **any** ref. |
| Resolution (owner-approved) | **Only** `.github/workflows/deploy-frontend.yml` was added to `main` as a single minimal commit (`80a4d62`) — no application code, no docs, no merge, default branch unchanged. Content hash verified **identical** to the `mani` copy. |
| Fail-closed guarantee | The workflow's `GITHUB_REF != refs/heads/mani → exit 1` guard means any dispatch against `main` **fails before building**, so `main` can never be deployed by this workflow. |
| `github-pages` environment | `custom_branch_policies: true`. Initial policy allowed only **`main`**, so the first deploy job was rejected with *"Branch `mani` is not allowed to deploy to github-pages due to environment protection rules."* Owner-approved fix: `mani` added via `POST …/environments/github-pages/deployment-branch-policies` → allowed branches now **`["main","mani"]`** (reversible). |
| Pages config | `build_type: workflow`, `html_url: https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`, `public: true`, `https_enforced: true`, `custom_404: false` |
| Dispatched run | [`50996044608`](https://github.com/ManikandanRajaboopathi/SuperMarket_ERP/actions/runs/50996044608) — `workflow_dispatch` → `ref: mani`, sha `992d93b`, **success** (build 34s, deploy 11s) |
| Deployment record | `ref: mani`, `sha: 992d93b`, created `2026-12-22T07:03:02Z` |

**Rejected alternatives (kept rejected):** changing the default branch (forbidden) · merging `mani` into `main` (forbidden) · adding a `push` trigger (would make deployment automatic instead of manual).

Notes:
- `vite.config.ts` reads `base` from `VITE_BASE_PATH`, so no `--base` CLI argument is needed.
- No Render workflow exists, and none should be added until §7 decision 1 is resolved.

---

## 4. Architecture safeguards (Task C)

| # | Safeguard | Status |
|---|---|---|
| S1 | Local operations remain internet-independent | ✅ design holds; frontend is fully static/offline-capable, backend uses local PostgreSQL only |
| S2 | Neon is the future cloud sync + reporting database | ✅ ADR-023 |
| S3 | **Phase 01F sync PoC is isolated from hosted Neon by default** | 🟡 plan: run the PoC against an **isolated local database** (or a dedicated, disposable Neon **branch**); never against the hosted reporting database; `ENABLE_CLOUD_SIM=false` remains the default |
| S4 | **Cloud integration testing never resets or modifies hosted Neon** | 🟡 plan: tests run against local `yaazhi_test` only; any cloud test targets a disposable Neon branch with an explicit opt-in variable and asserts the actual connected database identity before any write |
| S5 | Separate local and cloud migration histories | ✅ ADR-019 R1 — `prisma/migrations/` vs a future cloud migration directory; `CLOUD_DIRECT_DATABASE_URL` reserved for cloud migrations only |
| S6 | **Do not use the Neon owner role as the final least-privilege runtime role** | ⚠️ **current `.env` uses `neondb_owner`, which is verified to have `createdb=true createrole=true replication=true bypassrls=true`.** An owner-managed, least-privilege runtime role (e.g. `yaazhi_cloud_runtime`) must be created before any hosted backend runs. Phase 01A created no roles (out of scope). |
| S7 | **Never expose DB credentials through `VITE_*` or Pages assets** | ✅ no `VITE_*` variable holds a credential today; `.env` is mode 600 and Git-ignored; this rule is binding for all future build-time variables |
| S8 | Public frontend hosting ≠ authenticated cloud reporting readiness | ✅ explicitly stated: the Pages site is an **unauthenticated prototype demo**; real cloud reporting requires Phase 02 auth + Phase 12 reporting and is a separate, later deliverable |

---

## 5. Security risks

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| R1 | Repository is **PUBLIC** — anything bundled into `dist/` is world-readable | High | never put credentials in `VITE_*`; keep `.env` Git-ignored (verified); audit `dist/` before first Pages deploy |
| R2 | Local operational backend deployed to Render and pointed at Neon | High | §1.5 separation; explicitly out of scope until the cloud entry point exists |
| R3 | Neon **owner** role used as a runtime role | High | §4 S6 — create a least-privilege role before any hosted backend |
| R4 | `GEMINI_API_KEY` leaked into the frontend bundle or a workflow | High | backend-only secret; never a `VITE_*`; never in GitHub Actions |
| R5 | CORS falls back to `http://localhost:5173` when `CORS_ORIGIN` is unset on Render | Medium | set `CORS_ORIGIN` explicitly to the Pages origin |
| R6 | Prototype has **no authentication**; the public Pages demo is open to anyone | Medium | present it as a demo only; do not populate it with real business data; real reporting arrives with Phase 02/12 |
| R7 | Root `.env` holds **both** local and Neon credentials in one file | Medium | mode 600 + ignored (verified); never copy it to a platform; use per-service env vars |
| R8 | `CLOUD_DATABASE_URL` appears to be the **direct** (non-pooler) endpoint | Medium | confirm/add the pooled endpoint before using it as a runtime pool URL (§1.4) |
| R9 | Deep links 404 on refresh → users may report the demo as "broken" | Low | §2.3 option A |
| R10 | 28 MB bundle (10.1 MB video, 8.6 MB logo) slow over Pages | Low | acceptable for a demo; optimise media later, outside Phase 01 |

---

## 6. Deployment-specific file changes — ✅ applied and committed (`07b7155`, pushed to `mani`)

**Frontend / Pages — the smallest necessary set, all applied:**

1. `apps/frontend/vite.config.ts` — `base: process.env.VITE_BASE_PATH || '/'` (local dev, preview and the regression suites keep `/`).
2. `apps/frontend/src/App.tsx` — deployment-specific router: `HashRouter` only when `VITE_ROUTER_MODE === 'hash'`, otherwise `BrowserRouter`.
3. `apps/frontend/src/pages/auth/LoginPage.tsx` (5 refs) and `apps/frontend/src/pages/products/ProductsPage.tsx` (1 ref) — `'/images/…'` → `` `${import.meta.env.BASE_URL}images/…` ``.
4. `apps/frontend/index.html` — `<link rel="icon" href="data:," />` so static hosting does not 404 on `/favicon.ico`.
5. `.github/workflows/deploy-frontend.yml` — **new** workflow (§3).

**Not used:** `public/404.html` SPA redirect (superseded by the deployment-specific `HashRouter`).

**Still deferred (backend / Render):**

6. `apps/backend/src/main.ts` — explicit `0.0.0.0` bind (not required; verified default already binds all interfaces).
7. `apps/backend/src/cloud-main.ts` (or `apps/cloud-backend/`) — **new** cloud entry point.
8. `render.yaml` (optional Render Blueprint) — **new**.

**Not changed:** existing local scripts, `.env` semantics, branding, Bootstrap theme, any business logic, `prisma/schema.prisma`, any migration, `apps/backend/**`, `tests/**`, package manifests. `BrowserRouter` is still what runs locally.

---

## 7. Unresolved decisions (owner)

1. **What database does the Render-hosted backend use?** — *still open and now urgent.* The initial Render deploy succeeded on commit `29a24cc`, which contains a single NestJS app reading `DATABASE_URL`. The owner must confirm which database that service is bound to; it must not be the local operational database (unreachable anyway) and local credentials must never have been entered in Render. A least-privilege cloud role + the cloud entry point remain the intended design.
2. ~~GitHub Pages source branch~~ — ✅ **resolved: `mani`** (ADR-025).
3. ~~Base path~~ — ✅ **resolved: `/SuperMarket_ERP/`** (ADR-025).
4. ~~Deep-link strategy~~ — ✅ **resolved: option B, deployment-specific `HashRouter`** (ADR-025).
5. **Neon endpoint topology:** confirm/add the **pooled** endpoint for runtime and keep direct for migrations (§1.4).
6. **Least-privilege Neon runtime role** name and provisioning (owner-run, §4 S6).
7. **Render instance type, region and cost** — recommend a region close to AWS Singapore for latency to Neon; owner decision.
8. ~~Should the Pages demo call a backend?~~ — ✅ **resolved for now: no** (frontend performs zero network calls; no `VITE_API_BASE_URL` is set by the workflow) (ADR-025).
9. Backup retention / RPO / RTO (ADR-022, still pending) and client hardware / terminal count / billing volume (ADR-022, still pending).
10. **Whether the Pages source branch should be `mani` or `main` for releases** — `mani` is currently3 commits ahead of `main`; keeping `main` up to date is an owner workflow decision.

---

## 8. Recommended deployment sequence

| Step | Action | Gate |
|---|---|---|
| 1 | **Phase 01A acceptance** — this plan's companion report | **owner approval (current gate)** |
| 2 | Phases 01B → 01E (API foundation, schema + migrations, test infra, transactions) | phase gates per ADR-021 |
| 3 | Owner decisions 2–4 (Pages branch, base path, deep links) | ✅ **done** — `mani`, `/SuperMarket_ERP/`, hash router (ADR-025) |
| 4 | Frontend-only GitHub Pages deploy (static, no DB, no backend) | ✅ **done 22 Dec 2026** — live at `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/` |
| 5 | Owner provisions a least-privilege Neon runtime role (§4 S6) | owner |
| 6 | Phase 01F sync PoC — **isolated** from hosted Neon (§4 S3) | phase gate |
| 7 | Phase 01G backup/restore verification | phase gate |
| 8 | Phase 01H regression + documentation acceptance | phase gate |
| 9 | Resolve decision 1 → design the cloud entry point → Render blueprint → cloud backend on Render | owner + later phase (initial Render service already live) |
| 10 | Phase 12 cloud reporting on top of the Render backend (with Phase 02 auth) | phase gate |

**Do not** deploy the operational backend to Render at any point in this sequence.

---

## 9. Verification log (22 Dec 2026)

| Check | Result |
|---|---|
| `npx prisma validate` / `npx prisma generate` | ✅ exit 0 / exit 0 (Client v6.19.3) |
| `npm run build:shared` / `build:backend` / `build:frontend` | ✅ exit 0 / exit 0 / exit 0 |
| `node dist/main` with `PORT=3999` (cwd `apps/backend`) | ✅ started; socket `LISTEN *:3999` (all interfaces) |
| `GET /api/health` | ✅ HTTP 200 |
| CORS preflight with `Origin: http://localhost:4173` | ✅ HTTP 204 + `Access-Control-Allow-Origin` echoed |
| Platform `PORT` overrides root `.env` `PORT` | ✅ confirmed empirically |
| Repo visibility / Pages status / default branch | ✅ PUBLIC / not enabled / `main` |
| `dist/index.html` asset URLs | ⚠️ absolute `/assets/…` — requires `base` for project Pages |
| Absolute `/images/…` literals in built JS | ⚠️ 6 occurrences — require `BASE_URL` prefix |
| Demo seed data in production bundle | ✅ absent (0 matches) |
| External CDN references | ✅ none |
| Credentials in tracked files | ✅ none (only `.env.example` placeholders) |
| `npm ci` on Render | ⏳ **not executed locally** — dependency installation out of scope for 01A |
| Render / GitHub Pages deployment | Render ✅ deployed by the owner (`29a24cc`), `GET /api/health` → 200; GitHub Pages ✅ **deployed** from `mani` @ `992d93b` (run `50996044608`) |

**GitHub Pages preparation (22 Dec 2026)**

| Check | Result |
|---|---|
| `VITE_BASE_PATH` unset → local build base | ✅ `src="/assets/index-CGgGRVaX.js"`, `href="/assets/index-l7Gm…css"` (root-relative, unchanged behaviour) |
| `VITE_BASE_PATH=/SuperMarket_ERP/` build | ✅ `src="/SuperMarket_ERP/assets/index-BOE0cwKn.js"`, CSS + `url(/SuperMarket_ERP/assets/bootstrap-icons-….woff2)` rewritten |
| 6 absolute `/images/…` literals | ✅ now `"/SuperMarket_ERP/images/…"` on Pages build, `"/images/…"` locally; **0** un-prefixed leftovers on the Pages build |
| All 9 `public/images/**` files under base | ✅ HTTP 200 each |
| All 4 bundled media (2 logos, parcel, hero video) under base | ✅ HTTP 200 each |
| `favicon.ico` | ✅ suppressed via `<link rel="icon" href="data:,">`; **0** 4xx requests during the run |
| Router | ✅ Pages build → hash routing; default build → `createHash*` count **0** (BrowserRouter) |
| `npm run build:shared` / `build:frontend` / `build:backend` | ✅ exit 0 / exit 0 / exit 0 |
| `npx prisma validate` | ✅ exit 0 (no schema change) |
| Permanent suites vs default build | ✅ **123/123** — part-a 44, part-b 31, part-b-dev 8, part-c 40 (all exit 0) |
| Pages simulation (dist served at `/SuperMarket_ERP/`, **no** history fallback) | ✅ **38/38** — index/assets/fonts/images 200; deep path `/SuperMarket_ERP/sales` → 404 (proving no fallback is needed); home, `#/sales` deep link, **refresh keeps route**, login screen + logo + video, products empty-state image, settings + app logo, no horizontal overflow at 1440px and 390px, localStorage probe survives full reload, **0 failed/4xx network requests**, **0 credentials in bundle** |
| Workflow YAML structure | ✅ parsed — `workflow_dispatch` only, permissions, concurrency `github-pages`, build (8 steps, env `VITE_BASE_PATH`/`VITE_ROUTER_MODE`), deploy gated on `refs/heads/mani` |
| Tracked-file secret sweep / conflict markers / `git diff --check` | ✅ none; tree clean apart from the intended changes; HEAD `29a24cc`, 0 ahead of `origin/mani` |

**GitHub Pages live verification (22 Dec 2026, after deployment)**

Live site: `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/` · run [`50996044608`](https://github.com/ManikandanRajaboopathi/SuperMarket_ERP/actions/runs/50996044608) (success) · build 34s, deploy 11s · deployment `ref: mani`, `sha: 992d93b`

| Check | Result |
|---|---|
| Permanent suites vs committed default build | ✅ **123/123** (44 + 31 + 8 + 40, all exit 0) — re-run against the exact committed state |
| Live smoke (same harness, pointed at the real site) | ✅ **41/41** — home 200, base-prefixed JS/CSS/woff2/logo 200, all 9 `public/images/**` 200, all 4 bundled media 200, deep path `/SuperMarket_ERP/sales` → **404** (no history fallback needed), home renders, `#/sales` deep link, **refresh keeps route**, login + logo + video, products empty-state image, settings + app logo, no horizontal overflow at 1440px and 390px, localStorage survives full reload, **0 failed/4xx**, **0 credentials in bundle** |
| Fonts served from the site itself | ✅ `bootstrap-icons-….woff2` (134 012 B) and `….woff` (180 288 B) → 200, `font/…` content types |
| Offline-safety of the bundle | ✅ no `@import`, no external `url()`; the only `https://` matches in CSS are `data:image/svg+xml` XML namespaces and license comments — **0 runtime third-party requests** |
| Live Render health | ✅ `GET /api/health` → **200** `{"status":"ok","service":"billing-inventory-backend","timestamp":"2026-12-22T07:12:04.347Z"}` (27.8 s cold start) |
| CORS observed on Render | ✅ `access-control-allow-origin: http://localhost:5173` only — the Pages origin is **not** allowed, confirming the frontend is not wired to Render and no Neon integration is implied |
| Repo state after deployment | ✅ `mani` clean, `ahead=0 behind=0` vs `origin/mani`, HEAD `992d93b`; `main` contains **only** the workflow file under `.github/` |

> Note on the first live run: an initial smoke pass reported 4 failures (login logo, empty-state image, app logo, "no failed requests"). Diagnosis showed every image was in the DOM with the correct base-prefixed `src` and returned HTTP 200, but was still decoding on the cold GitHub Pages CDN when sampled, plus three `Media net::ERR_ABORTED` from the harness navigating away mid-video. After waiting for image decode and separating navigation-caused media aborts, the result is **41/41**. No application defect was found and no assertion was removed.
