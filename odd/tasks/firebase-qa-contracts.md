# Firebase QA — migrate clone contracts

- **Objective**: stand up the dedicated Firebase QA project and migrate both clone contracts into Firestore, serving the static clone from Firebase Hosting.
- **Branch**: `feat/firebase-qa-contracts`
- **Delivery strategy**: `ask-on-risk` — single slice forecast (~250 authored changed lines).
- **Test runner**: `node --test tools/contracts-source.test.mjs`

## Specs

- **S1 — Firebase QA project and Hosting domain**
  - User's requested domain: `quiero que el dominio quede como canal.lavenezolanadeseguros.testing.web.app`. Firebase Hosting default domains are `SITE_ID.web.app` (one DNS label, no dots, max 30 chars), so that exact value is not assignable. User then chose: `canal-lavenezolanadeseguros.web.app`.
  - Dedicated new Firebase project for this clone/QA environment (not the other projects on the account). Project ID: `canal-lavenezolanadeseguros`, display name `Clon RCV QA`.
  - `https://canal-lavenezolanadeseguros.web.app` serves the clone (`index.html`, `login.html`, `AB073XT.html` and their assets).
  - Repo carries `.firebaserc` and `firebase.json`; Hosting ignores repo-only files (tools, odd, docs, config, dependencies).

- **S2 — Contracts migrated into Firestore**
  - User instruction: `vamos a iniciar migrando los contratos clon a firebase`.
  - Firestore native database `(default)` in project `canal-lavenezolanadeseguros`, location `us-central1`.
  - Collection `contracts` with documents `62505` and `AB073XT`, values verbatim from `index.html` and `AB073XT.html`:
    - `62505`: `Contrato #62505`, plan `34` `Particulares hasta 800kg`, `COSTO: € 33.00`, `vehicle_type` `Sedan`, `vehicle_color` `VERDE`, `vehicle_seats` `5`, `vehicle_bodywork_serial` `9BD1351872050373`, `vehicle_class` `Automovil`, `vehicle_motor_serial` `L30286202`, `vehicle_plate` `RAP86X`, `vehicle_brand` `FIAT`, `vehicle_model` `IDEA ADVENTURE / IDEA`, `vehicle_year` `2007`, `pdf_path` `assets/pdf/contrato-62505.pdf`, `pdf_download_name` `62505 CRISTIAM Venezolana_Seguros.pdf`, `source_page` `index.html`.
    - `AB073XT`: `Contrato #AB073XT`, plan `34` `Particulares hasta 800kg`, `COSTO: € 33.00`, `vehicle_type` `Sport/Wagon`, `vehicle_color` `BLANCO`, `vehicle_seats` `5`, `vehicle_bodywork_serial` `9FH11VJ95Y9002113`, `vehicle_class` `Rustico`, `vehicle_motor_serial` `9FH11VJ95Y9002113`, `vehicle_plate` `AB073XT`, `vehicle_brand` `TOYOTA`, `vehicle_model` `PRADO`, `vehicle_year` `2000`, `pdf_path` `assets/pdf/contrato-AB073XT.pdf`, `pdf_download_name` `AB073XT EDGAR JESUS COVA MANEIRO Venezolana_Seguros.pdf`, `source_page` `AB073XT.html`.
  - `holder_name` derived from the PDF download name (`CRISTIAM`, `EDGAR JESUS COVA MANEIRO`); `environment` = `qa`; `migrated_at` = Firestore timestamp.

- **S3 — Repeatable migration tooling**
  - Extractor parses both clone HTML fixtures without re-typing values; `node --test tools/contracts-source.test.mjs` asserts the extracted documents match S2.
  - Seed script: `node tools/migrate-contracts.mjs --dry-run` prints docs; `node tools/migrate-contracts.mjs --apply` upserts `contracts/{id}` idempotently via `firebase-admin` with Application Default Credentials (or `GOOGLE_APPLICATION_CREDENTIALS`).
  - Runs end-to-end against the QA project.

- **S4 — Firestore rules posture**
  - `firestore.rules` denies all client reads/writes for now (no page reads Firestore yet; Admin SDK seeding bypasses rules). Deployed to the QA project.

- **S5 — Documentation**
  - README documents the Firebase QA project, live domain, Firestore data model, seeding command/auth, rules posture, and the follow-up (pages still render statically; reading contracts from Firestore comes next).

## Tasks

- T1 — S1, S4: Firebase project + Firestore DB, repo config (`firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`), deploy Hosting + rules. Route: inline. **Done** — commit `958107d`.
- T2 — S2, S3, S5: extractor + tests + seed script + `package.json`, run migration against QA Firestore, README update. Route: inline (no writer trigger). **Done** — commit `be6eeae`.

## Log

- **L1** (user, verbatim): "a la empresa lavenezolanadeseguros le gusta como va quedando el clon de prueba, ahora quieren que lo monte en firebase y que arme un ambiente de QA simulando parte de la data que tienen en producion, vamos a iniciar migrando los contratos clon a firebase"
- **L2** (user, verbatim): "quiero que el dominio quede como canal.lavenezolanadeseguros.testing.web.app"
  - Decision after explaining Firebase `.web.app` label limits: user chose `canal-lavenezolanadeseguros.web.app`.
- **L3** (user choice): new dedicated Firebase project, not an existing account project.
- **L4** (provisioning evidence): created GCP/Firebase project `canal-lavenezolanadeseguros` ("Clon RCV QA"); enabled `firestore.googleapis.com`; created Firestore `(default)` database in `us-central1`.
- **L5** (checks): `npm test` → 3/3 pass (`extracts contract 62505`, `extracts contract AB073XT`, `migrate script dry-run reports both contracts`).
- **L6** (migration evidence): `node tools/migrate-contracts.mjs --apply` with ADC → `Upserted 2 contracts into canal-lavenezolanadeseguros/contracts: 62505, AB073XT`. REST readback of both docs returned 200 with all S2 fields verbatim and `migrated_at` timestamps.
- **L7** (deploy evidence): `firebase deploy --only firestore:rules,hosting` → rules compiled and released, hosting release complete, Hosting URL `https://canal-lavenezolanadeseguros.web.app`. Live checks: `/`, `/index.html`, `/AB073XT.html`, `/login.html`, both PDFs → 200; `/tools/migrate-contracts.mjs`, `/README.md`, `/firebase.json`, `/firestore.rules`, `/odd/tasks/firebase-qa-contracts.md`, `/package.json` → 404. Unauthenticated Firestore REST read of `contracts/62505` → 403 `PERMISSION_DENIED`.
- **L8** (pending, next step): pages still static; wire contract page(s) to read `contracts/{id}` from Firestore and retarget QR/PDF download URLs to the Firebase domain.
- **L9** (RDD assessment): `gentle-ai review assess --base-ref main --committed-only` → risk `medium` (`executable_change` `.firebaserc`), `review_due: false`, reason `under_budget`; no native review started.
