# Phase 01B production advisory review — 22 Dec 2026

## 01B-SR1 — owner technically accepted (162/162), production blocked

Fresh `npm audit --omit=dev --json` and full `npm audit --include=dev --json` before and after (all exit 1). Severity counts are packages, not distinct advisories.

| Tree | Before (high/moderate/low) | After (high/moderate/low) | Distinct GHSAs |
|---|---|---|---|
| Production | 12 (7/5/0) | 10 (6/4/0) | 20 → 14 |
| Full | 25 (11/11/3) | 23 (10/10/3) | 31 → 25 |

**Resolved in both audits:** all B and Q rows below (six IDs); no new IDs. Scoped root overrides under `@nestjs/platform-express@10.4.22`: body-parser 1.20.4 → 1.20.9 and Express 4.22.1 → 4.22.3. Both parents permit `qs ~6.16.0`, locked 6.14.4 → 6.16.3 without override. Only those three lock entries changed. Clean `npm ls --all` and independent Node resolution from the adapter and Express confirmed one runtime parser at 1.20.9; Express and parser both load qs 6.16.3. Type declarations are separate. [Reviewed body-parser advisories](https://api.github.com/advisories?ecosystem=npm&affects=body-parser): the two other ranges (GHSA-qwcr-r2fm-qrc7 below 1.20.3 and GHSA-wqch-xfxh-vrr4 on 2.2.0) affect neither baseline nor target. Recheck on adapter or advisory changes.

**Remaining production IDs:** all N/F/M/D/E rows below. Owner approved temporary development-only use while identified paths remain inactive or restricted to trusted configuration. Gate SSE on coordinated Nest upgrade, file inspection on compatible file-type/framework fixes, multipart on patched Multer, untrusted merges and dynamic schemas on reviewed Prisma configuration fixes. Reassess immediately on exposure changes and before enabling each feature or releasing. No production waiver. [Verification](TESTING_CHECKLIST.md#01b-sr1-verification): 162/162 automated; **SR1-OPEN-01 resolved** — oversized bodies now return structured 413 PAYLOAD_TOO_LARGE. Local and Neon rotations await owner confirmation.

**Additional full-tree IDs (unchanged):** GHSA-2g4f-4pwh-qvx6, GHSA-38r7-794h-5758, GHSA-3g3m-2fjr-6pw4, GHSA-3v7f-55p6-f55p, GHSA-52f5-9888-hmc6, GHSA-5j98-mcp5-4vw2, GHSA-8fgc-7cc6-rx7x, GHSA-c2c7-rcm5-vvqj, GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249, GHSA-ph9p-34f9-6g65. Track separately for tooling review.

## Historical 01B baseline (before SR1)

`npm audit --json` exited 1: 25 affected packages (11 high, 11 moderate, 3 low), 31 distinct advisories. `npm audit --omit=dev --json` exited 1: 12 packages (7 high, 5 moderate), **20 distinct advisories**. npm assigns the highest applicable severity to each package and includes indirect dependants. The table gives individual GHSA severities, including two low findings. The previous full-tree baseline was not captured.

## Installed paths and exposure evidence

Paths start at `apps/backend`; versions from `npm ls --omit=dev` and the lockfile. The path key in each row supplies its package, version and reachability evidence.

- **N** = `@nestjs/core@10.4.22` (also a peer of `@nestjs/swagger@7.4.2` and `@nestjs/platform-express@10.4.22`). Only health GETs and AI POST in the controllers; no SSE handler.
- **F** = `@nestjs/common@10.4.22 → file-type@20.4.1`. No file validator, file interceptor or local format sniffing. AI input is a string DTO, not an uploaded file.
- **M** = `@nestjs/platform-express@10.4.22 → multer@2.0.2`. No multipart middleware, upload handler, storage engine or file filter registered in this app.
- **B** = `@nestjs/platform-express@10.4.22 → body-parser@1.20.4`, also via `express@4.22.1`. Nest's Express adapter registers JSON and extended URL-encoded parsing by default. No custom limit or compression restriction in bootstrap. Parsing precedes validation, including on unauthenticated AI POST.
- **Q** = same adapter → `express@4.22.1` or `body-parser@1.20.4 → qs@6.14.4` (both consumers). Express extended query parsing and URL-encoded body parsing are active. No comma parsing option or application `qs.stringify` call found. Installed `qs/lib/parse.js` defaults `comma` to false; `isBuffer` use found in `stringify.js`.
- **D/E** = `@prisma/client@6.19.3 → prisma@6.19.3 → @prisma/config@6.19.3 → deepmerge-ts@7.1.5` (D) or `effect@3.21.0` (E). The CLI is also a root dev dependency; npm includes the client peer path in production. No app path from HTTP data to Prisma CLI configuration, recursive merges or Effect schema construction identified. Review build inputs separately.

## Advisory register

**Block** = resolve before production. **Gate** = no current triggering path identified; require owner risk disposition before release and fix before enabling the named functionality. This is source-based triage, not proof that indirect use is impossible. Fix column gives the minimum outside the reported range on the indicated line, subject to the compatibility notes below. Identifiers resolve at `https://github.com/advisories/<GHSA-ID>`.

| Path | GHSA | Severity | Function and current exposure | Fix | Recommendation |
|---|---|---|---|---|---|
| N | GHSA-36xv-jgw5-4q75 | Moderate | Event injection via SSE type/id; no SSE | 11.1.18 | Gate SSE; update core |
| B | GHSA-v422-hmwv-36x6 | Low | Invalid size limit disables enforcement; no custom limit | 1.20.6 | Gate custom limits; include in parser fix |
| B | GHSA-27r3-jxmh-p828 | High | Compressed body trailing-data DoS; public parser reachable before DTO checks | 1.20.9 | **Block**; patch and test compressed requests, reject compressed bodies at ingress until fixed |
| D | GHSA-ggr8-5vv4-36mx | High | Recursive graph merge can exhaust stack; configuration path only identified | 8.0.0 | Gate untrusted config; use reviewed Prisma update |
| E | GHSA-7589-6fvf-x4pw | High | TemplateLiteral regex resource exhaustion; no app schema construction | 3.22.1 | Gate dynamic schemas; update config dependency |
| F | GHSA-5v7r-6r5c-r473 | Moderate | ASF parser loop; no sniffing | 21.3.1 | Gate file validation; upgrade common |
| F | GHSA-j47w-4g3g-c36v | Moderate | ZIP metadata decompression exhaustion; no sniffing | 21.3.2 | Gate file validation; upgrade common |
| M | GHSA-xf7r-hgr6-v32p | High | Incomplete cleanup; no uploads | 2.1.0 | Gate multipart; update Multer |
| M | GHSA-v52c-386h-88mc | High | Resource exhaustion; no uploads | 2.1.0 | Gate multipart; update Multer |
| M | GHSA-5528-5vmv-3xc2 | High | Recursive processing DoS; no uploads | 2.1.1 | Gate multipart; update Multer |
| M | GHSA-72gw-mp4g-v24j | High | Deep field nesting DoS; no multipart fields | 2.2.0 | Gate multipart; update Multer |
| M | GHSA-3p4h-7m6x-2hcm | Moderate | Aborted upload cleanup; no uploads | 2.2.0 | Gate multipart; update Multer |
| M | GHSA-wc9g-mqfw-jrwm | High | Field name processing DoS; no multipart fields | 2.3.0 | Gate multipart; update Multer |
| M | GHSA-qvfw-j98x-7q72 | Low | Async filter size limit race; no filter | 2.3.0 | Gate upload filters; update Multer |
| M | GHSA-535w-7cp7-47q4 | High | Indexed field resource exhaustion; no multipart fields | 2.3.0 | Gate multipart; update Multer |
| M | GHSA-q7qp-rjg7-q26m | High | Pending async filter after teardown; no filter | 2.5.0 | Gate upload filters; update Multer |
| Q | GHSA-q8mj-m7cp-5q26 | Moderate | Null entries crash comma serialization with encodeValuesOnly; no such serialization found | 6.15.2 | Gate serialization; update qs |
| Q | GHSA-x5fp-wj9c-mxmx | Moderate | Bracket/comma array limit bypass; parser active but comma disabled | 6.15.4 | Gate comma parsing; update qs |
| Q | GHSA-4mjr-xmp4-gh2g | Moderate | Object-controlled isBuffer DoS; no affected serialization found | 6.16.0 | Gate untrusted serialization; update qs |
| Q | GHSA-6pq8-jhm2-2vcw | Moderate | Non-callable toString crashes comma serialization; no such serialization found | 6.16.1 | Gate serialization; update qs |

## Historical compatibility and release recommendations (B/Q superseded by SR1)

1. **B/M/Q:** no inherent Nest major needed for the leaf fixes. Nest 10.4.22 pins B and M exactly; both installed Q parents require `~6.14.0`. A lockfile refresh alone cannot clear these. Evaluate a narrowly scoped, owner-approved parser patch first. Registry candidates: body-parser 1.20.9 and Express 4.22.3 both allow qs 6.16.1 via `~6.16.0`; Multer 2.5.0 covers all nine. Verify both parser paths, request limits and audit again before release. No compatibility claim for an untested substitution.
2. **N/F:** no patched Nest 10 line identified. [Core advisory](https://github.com/advisories/GHSA-36xv-jgw5-4q75) fixes SSE in 11.1.18, so npm's proposed 12.x is not the only option. Common pins file-type 20.4.1; both file fixes require a leaf major. Prefer coordinated Nest major review over forcing a leaf major. Registry check: common 11.2.15 uses file-type 21.3.4; platform-express 11.2.15 uses Multer 2.5.0 and Express 5. Recheck Swagger peers and Express behavior together. Swagger's audit entry is inherited, not an additional UI advisory.
3. **D/E:** no Nest major required. Prisma config 6.19.3 pins both. Effect 3.22.6 is a same-major candidate; deepmerge-ts needs a major. No verified drop-in Prisma 6 update identified. Seek a compatible upstream release or separately approve Prisma migration review; restrict build/config sources to trusted inputs.
4. `npm ls` after clean installation confirmed only `js-yaml@4.3.3` and `lodash@4.18.1` on the inspected paths. Neither appears in the audit findings. No new overrides or package changes applied.
