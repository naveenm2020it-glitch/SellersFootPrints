# Phase 3 — Implementation Audit

**Audit date:** 1 December 2026  
**Repository:** `naveenm2020it-glitch/SellersFootPrints`  
**Working branch:** `phase/3-phone-local-storage-privacy-deletion`  
**Audited commit:** `d351845a2ac1c97b9bbad44d9ee8e00f44975199`  
**CI run:** [Frontend Checks #521](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46650533515) — running against the audited commit at the time of this update  
**Status:** IMPLEMENTED IN PART — NOT READY FOR PHASE CLOSEOUT

This audit records what is present in the implementation and what remains to be fixed or verified. A green CI run is necessary, but it is not proof of mobile performance, browser recovery, privacy or full acceptance.

## 1. Confirmed implementation present

| Area | Evidence in repository | Audit result |
|---|---|---|
| IndexedDB foundation | `frontend/src/storage/db.ts`, `schema.ts` | Initial version-1 database and required stores/indexes exist |
| Blob provenance | `repository.ts`, `hash.ts` | Source Blob is separate from manifest; SHA-256 reads bounded Blob slices |
| Storage diagnostics | `manager.ts`, `StorageSettings.tsx` | Usage/quota estimates and persistent-storage request/status are present |
| Normalized writes | `repository.ts` | Bounded row batches, journal IDs and rollback are present |
| Raw-source deletion | `repository.ts` | Blob deletion retains source manifest/tombstone |
| Session deletion | `repository.ts` | Journaled, bounded deletion across source, normalized and dependent result stores |
| Run deletion | `repository.ts` | Run and associated summaries are deleted in a transaction |
| Clear market data | `repository.ts`, `StorageSettings.tsx` | Journaled clear preserves model configurations and app metadata |
| Backup encryption | `backup-crypto.ts` | Web Crypto AES-256-GCM, PBKDF2-HMAC-SHA-256 at 600,000 iterations, random salt and per-archive nonce prefix/counter |
| Backup/restore | `backup-archive.ts`, `backup-restore.ts` | Versioned archive, authenticated chunks, additive restore, ID conflict checks and staged-record rollback exist |
| Service-worker cache boundary | `frontend/public/sw.js`, `service-worker.test.ts` | Cache is limited to the app shell and built JS/CSS assets |
| Automated checks | GitHub Actions run #521 | Final verification pending; previous run #517 passed with the upgraded ESLint/Vite toolchain but before the Vitest 5.1.2 security update |

## 2. P03 checklist status

This is an implementation assessment, not phase approval. Items marked partial or pending remain unchecked in the master roadmap.

| Requirement | Current assessment | Evidence / remaining work |
|---|---|---|
| P03-01 IndexedDB versioning and migrations | Partial | Version-1 schema, metadata and blocked-upgrade handling exist; add a multi-connection upgrade/migration test before schema changes |
| P03-02 Separate data stores | Implemented | All required stores and indexes are defined |
| P03-03 Immutable source Blobs and SHA-256 | Implemented | Source Blob/provenance manifest separation and chunked SHA-256 |
| P03-04 Persistent storage request | Implemented | User-initiated request and granted/denied/unsupported UI |
| P03-05 Usage/quota estimates | Implemented | Storage estimate and persistence status UI |
| P03-06 Quota-safe writes | Partial | Source-report quota failure is tested; normalized multi-batch quota rollback still needs a failure test |
| P03-07 Bounded/chunked large-file handling | Partial | Chunked hashing, normalized batches and strict backup/restore caps exist; Pixel memory/performance acceptance remains |
| P03-08 Selected encrypted backup | Implemented | Selected groups, AES-GCM/PBKDF2, passphrase confirmation, external-copy warning and matching export/restore limits |
| P03-09 Individual source deletion | Implemented | Raw Blob deletion retains provenance tombstone |
| P03-10 Session deletion cascade | Implemented | Journaled deletion covers source, normalized and dependent result records |
| P03-11 Individual run deletion | Implemented | Run and report summaries deleted while source data remains |
| P03-12 Confirmed clear-all | Implemented | Explicit confirmation and market-data-only clear |
| P03-13 Dependency/index cleanup | Implemented | Cascading deletes use the session/parent indexes and preserve unrelated model data |
| P03-14 Raw deletion preserves normalized history | Implemented | Covered by source deletion test |
| P03-15 Deletion receipt | Partial | Counts/timestamps and downloadable receipts exist; add interrupted-clear/recovery receipt acceptance |
| P03-16 Downloads-folder limitation | Implemented | UI explicitly says exported copies must be deleted separately |
| P03-17 Network egress audit | Partial | Static network-boundary regression test exists; browser network-panel audit during operations remains |
| P03-18 Service-worker cache scope | Implemented | Automated allowlist tests cover static app assets only |
| P03-19 No telemetry/third-party data sharing | Implemented at source level | Static dependency/HTML guard exists; confirm in browser network review |
| P03-20 Restart/offline/quota/migration tests | Pending | Pixel 7a acceptance after final code changes is still required |

## 2. Remaining risks and required verification and required engineering work

### P3-RISK-01 — Backup export is bounded, but device memory acceptance is pending

The export pipeline now feeds ZIP output directly into AES-GCM encryption, waits for the encryption queue between input batches, reads record keys and values in short IndexedDB transactions, and hashes/reads source Blobs in bounded slices. It no longer builds a second complete unencrypted ZIP Blob.

The export and restore formats now share these hard limits: 128 MiB encrypted backup file, 64 MiB per entry, 256 MiB total uncompressed content, 100:1 maximum compression ratio and 10,000 ZIP entries. Export rejects data that would exceed those limits rather than creating a backup that the app cannot restore.

**Remaining risk:** the final encrypted download is still assembled as a Blob in memory, and restore retains bounded entry Blobs before staging. The configured limits cap the worst case but do not prove acceptable peak memory on the target Android browser.

**Required verification:** measure export/restore peak memory and completion on the Pixel 7a using synthetic files near the supported limits. If the browser cannot handle the limits safely, lower the caps or implement a file-backed streaming destination before release.

### P3-RISK-02 — Restore input is incremental and capped; per-entry staging is not yet streamed to IndexedDB

Restore now decrypts authenticated chunks incrementally into fflate's ZIP parser. It enforces the shared archive limits above, checks entry paths/counts, and only stages records after the archive structure and manifest have been parsed. Staging still uses bounded JSONL batches and a rollback journal.

**Remaining risk:** the parser retains each entry as a Blob until manifest validation completes. The 256 MiB total uncompressed cap bounds this memory use, but it is not equivalent to streaming records directly into IndexedDB.

**Required verification:** test malformed/truncated archives, compression bombs, maximum-size valid backups, quota failures and interrupted restores with synthetic fixtures. Benchmark the maximum supported archive on the Pixel 7a.

### P3-BLOCKER-03 — Restore validation needs stronger adversarial coverage

Current tests cover encryption round-trip, wrong passphrase/tampering, additive restore, duplicate IDs and conflicts. The restore parser also needs tests for truncated frames, invalid chunk ordering/counts, oversized headers, malformed JSONL, duplicate/unexpected paths, ZIP bombs, missing dependencies, incorrect source hashes, unsupported schema versions, quota failure during later batches, interruption and recovery.

**Required fix:** add synthetic-only hostile archive fixtures and prove that every failed restore leaves the pre-existing workspace unchanged and removes or safely journals all staged records.

### P3-04 — Database upgrade-blocked handling implemented; migration verification remains

`db.ts` now dispatches a blocked-upgrade event, closes the active connection when another tab requests a version change, and dispatches a ready event when the upgrade opens. `App.tsx` displays the blocked state and offers a safe page reload/retry.

**Remaining verification:** add a controlled multi-connection upgrade test and a forward-only migration test before increasing the schema version. Never reset the database on upgrade failure.

### P3-05 — Startup recovery error visibility fixed

`App.tsx` now renders storage recovery failures independently of online/service-worker status and provides an explicit retry action. The UI states that no completion receipt was recorded until recovery succeeds.

**Remaining verification:** add a UI test for the failure/retry state and verify interrupted recovery on the target phone.

### P3-06 — Static privacy boundary regression checks added; runtime egress review remains

`privacy.test.ts` now checks that storage/application modules do not introduce direct network APIs, the HTML shell does not load third-party scripts, and the dependency manifest does not add known telemetry packages. Existing service-worker tests verify the static-asset cache allowlist.

**Remaining verification:** perform a browser network-panel review during import, analysis, backup, restore and deletion using synthetic data. The static test is a regression guard, not proof against every possible egress path.

### P3-07 — Storage inventory no longer materializes normalized payload stores

`getStorageInventory()` now scans normalized stores with cursors and retains only the set of visible session IDs, rather than calling `getAll()` and holding every normalized payload in memory. A regression test covers session discovery from normalized rows.

**Remaining verification:** benchmark Storage Settings with a large synthetic dataset on the target phone.

## 3. Important design/implementation reconciliation

The design document's original implementation-not-started status is stale. The roadmap now records implementation as underway; this audit remains the evidence ledger until closeout.

The approved architecture remains unchanged:
- browser-local IndexedDB; no backend or cloud database;
- no market data or derived results sent to GitHub, Render, analytics or telemetry;
- original source Blobs remain separate from provenance manifests;
- local IndexedDB is not application-level encrypted in v1;
- encrypted, versioned backup with additive restore;
- no fabricated NSE reports or guessed analytical fields/formulas;
- deletion semantics remain distinct for raw file, session, individual run and all market data.

## 4. Device acceptance still required

Automated CI cannot establish performance or UX on the owner's phone. After the engineering blockers above are resolved, run the acceptance checklist on:

- Google Pixel 7a
- Android 17
- Chrome 158.0.8127.92

Required manual evidence includes large synthetic report import/hash, backup/export and restore, wrong passphrase, interrupted restore, quota/persistence states, deletion/recovery after closing the app, multi-tab operation, offline restart and storage settings usability.

No real NSE data is to be used in CI or synthetic acceptance fixtures.

## 5. Closeout rule

Phase 3 remains open until:
1. All remaining risks and verification items in Section 2 are resolved with evidence.
2. Automated tests cover success, failure, interruption, recovery and hostile-input paths.
3. CI passes on the final Phase 3 branch head.
4. Privacy/network-egress review passes.
5. Owner completes the Pixel 7a manual acceptance checks.
6. The phase closeout report evaluates each P03 checklist ID and each applicable U-01–U-15 item individually.
7. The owner approves the closeout and merge; no merge to `main` is implied by this audit.

**Current decision:** do not close Phase 3 yet. Backup/restore now has explicit size and decompression bounds, and the main UI/privacy regressions are addressed. Hostile-input tests, final CI on the branch head, browser egress review and Pixel 7a acceptance remain open.
