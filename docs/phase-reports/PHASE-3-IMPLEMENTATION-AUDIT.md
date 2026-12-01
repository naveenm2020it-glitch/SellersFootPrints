# Phase 3 — Implementation Audit

**Audit date:** 1 December 2026  
**Repository:** `naveenm2020it-glitch/SellersFootPrints`  
**Working branch:** `phase/3-phone-local-storage-privacy-deletion`  
**Audited commit:** `980ef96e710ae8a072cf07f9a19537053ee19b5d`  
**CI run:** [Frontend Checks #481](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46646766090) — success on the audited commit  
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
| Automated checks | GitHub Actions run #481 | Repository guardrails, install, production dependency audit, typecheck, formatting, lint, tests and build passed |

## 2. Blocking defects and required engineering work

### P3-BLOCKER-01 — Backup export is not memory-bounded

The implementation reads source records with `getAll("sourceFiles")`, accumulates ZIP output in `zipParts`, creates a complete ZIP Blob, then accumulates all encrypted output chunks in `outputParts` before creating the final backup Blob. Record export also materializes complete source-store records while creating the archive.

**Risk:** large report collections can cause excessive memory pressure or tab termination on Android. Chunked reads alone do not make the overall operation streaming.

**Required fix:** redesign the export pipeline so ZIP output feeds encryption incrementally with bounded queues/backpressure. Use a supported streaming destination when available. Where the browser requires a final Blob, impose a documented, conservative fallback size limit and fail before starting if the estimated output cannot safely be assembled. Never silently fall back to unbounded accumulation.

### P3-BLOCKER-02 — Restore materializes the complete decrypted archive

`decryptOuterArchive()` stores all decrypted ZIP chunks in `zipParts` and creates one full ZIP Blob. `unzipArchive()` then accumulates every decompressed archive entry in memory before record staging. There is an entry-count limit, but no aggregate decompressed-byte limit or compression-ratio guard.

**Risk:** a large or malicious archive can exhaust mobile memory; a highly compressed archive can expand far beyond its file size.

**Required fix:** decrypt and feed ZIP input incrementally; process each entry as it arrives; stream JSONL records into bounded database batches; keep source-file content in bounded Blob parts or a verified temporary storage path; enforce maximum archive bytes, per-entry bytes, total decompressed bytes, entry count and compression-ratio limits before accepting data. Keep rollback journaled and resumable.

### P3-BLOCKER-03 — Restore validation needs stronger adversarial coverage

Current tests cover encryption round-trip, wrong passphrase/tampering, additive restore, duplicate IDs and conflicts. The restore parser also needs tests for truncated frames, invalid chunk ordering/counts, oversized headers, malformed JSONL, duplicate/unexpected paths, ZIP bombs, missing dependencies, incorrect source hashes, unsupported schema versions, quota failure during later batches, interruption and recovery.

**Required fix:** add synthetic-only hostile archive fixtures and prove that every failed restore leaves the pre-existing workspace unchanged and removes or safely journals all staged records.

### P3-BLOCKER-04 — Database upgrade-blocked handling is missing

`db.ts` closes the current connection in `blocking()`, but does not provide an explicit `blocked()` handler or a user-visible retry/recovery state. The current schema is version 1; no future migration path exists yet.

**Required fix:** expose blocked-upgrade state to the UI, explain that another open tab must be closed, and provide a safe retry path. Add forward-only migration scaffolding and synthetic legacy-version tests before any schema version increase. Never reset the database on upgrade failure.

### P3-BLOCKER-05 — Startup recovery error can be hidden

In `App.tsx`, the environment-notice container is rendered only when the app is offline or service workers are unsupported. The storage-recovery error is nested inside that condition, so a recovery failure can be invisible when the app is online and service workers are supported.

**Required fix:** render storage recovery failures independently of online/service-worker status, with an explicit retry action and accurate message. Do not claim deletion is complete without a completion receipt.

### P3-BLOCKER-06 — Privacy egress tests are incomplete

The service-worker tests verify the cache allowlist and that report/API paths are not intercepted. They do not yet prove that application data cannot leak through `fetch`, XHR, `sendBeacon`, WebSocket, EventSource, URLs, logs, crash reporting or third-party scripts.

**Required fix:** add a production-build resource audit and controlled network-egress tests using synthetic values. Verify no market-data records, source Blobs, analysis results or backup passphrases are sent outside IndexedDB. Do not add analytics or telemetry.

### P3-BLOCKER-07 — Inventory reads all normalized rows

`getStorageInventory()` currently calls `getAll()` for both normalized stores even though the UI primarily needs session identifiers and summaries.

**Risk:** opening Storage Settings can materialize a large local dataset in memory unnecessarily.

**Required fix:** use indexes/cursors and bounded aggregation to derive session IDs and counts without loading every normalized payload into arrays. Keep large-result reads paginated/bounded.

## 3. Important design/implementation reconciliation

The design document currently says implementation has not started. That statement is stale and must be corrected after the implementation audit and remediation are complete.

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
1. All blocking defects in Section 2 are fixed or explicitly resolved with evidence.
2. Automated tests cover success, failure, interruption, recovery and hostile-input paths.
3. CI passes on the final Phase 3 branch head.
4. Privacy/network-egress review passes.
5. Owner completes the Pixel 7a manual acceptance checks.
6. The phase closeout report evaluates each P03 checklist ID and each applicable U-01–U-15 item individually.
7. The owner approves the closeout and merge; no merge to `main` is implied by this audit.

**Current decision:** do not close Phase 3 yet. The implementation has a substantial foundation, but memory-bounded backup/restore and the privacy/recovery verification gaps are release-blocking.
