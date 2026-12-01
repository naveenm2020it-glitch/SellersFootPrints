# Phase 3 — Phone-local Storage, Privacy and Deletion Design

**Document status:** APPROVED DECISION BASELINE — implementation underway; see the [Phase 3 implementation audit](../phase-reports/PHASE-3-IMPLEMENTATION-AUDIT.md) for current evidence and remaining acceptance work  
**Date:** 1 December 2026  
**Repository:** `naveenm2020it-glitch/SellersFootPrints`  
**Working branch:** `phase/3-phone-local-storage-privacy-deletion`  
**Base commit:** `ff4c6eb0c67c358c03956a3b2395028b9e36bda9`  
**Scope:** P03-01 through P03-20 only

---

## 1. Purpose and non-negotiable boundaries

Design the browser-managed storage layer for the mobile-first PWA. All imported NSE source files, normalized market rows, analysis/backtest runs, model configurations and generated report summaries remain in the user's browser storage on the phone.

- Use native IndexedDB; do not introduce a backend, cloud database, remote object storage or paid storage service.
- Never send market data, source files, derived rows, scores, reports or backtest records to GitHub, Render, analytics or telemetry.
- GitHub contains source code, documentation, synthetic fixtures and non-sensitive build/test evidence only.
- Keep original source-file Blobs immutable. Parsing and normalization must not modify them.
- Do not invent NSE fields, contract keys, OI/volume units, expiries or analytical formulas in this phase. UA-03–UA-21 retain their existing evidence gates.
- Do not implement the Phase 4 NSE importer or analytical calculations as part of Phase 3.
- The owner approved the design baseline and Phase 3 implementation start on 1 December 2026. Technical implementation is delegated to the advisor; Phase 3 merge/closeout still requires explicit owner approval.

## 2. Existing foundation inspected

The application is a React/Vite PWA. The Phase 2 service worker precaches the application document, manifest, icons and built JavaScript/CSS assets. Phase 3 implementation now adds the browser-local IndexedDB layer on the working branch without introducing a server or changing the app-shell cache policy. The implementation includes source provenance, normalized stores, quota/persistence diagnostics, journaled deletion, encrypted backup and additive restore. It is not yet closed or merged to `main`.

## 3. Database identity and schema

**Database name:** `seller-footprints-local`  
**Initial database version:** `1`  
**Storage technology:** Native IndexedDB through the small TypeScript-friendly idb wrapper (pin idb@8.0.4), same-origin to the deployed HTTPS PWA. Use @noble/hashes@2.4.0 for incremental SHA-256 and fflate@0.8.3 for streaming ZIP archive operations. Pin exact versions in package.json and package-lock.json; review licenses and dependency changes in the phase PR. These libraries run locally and do not add a server or data service.

Create the following required object stores:

| Object store | Purpose | Key / important indexes |
|---|---|---|
| `sourceFiles` | Immutable original report Blobs | `sourceId` primary key; Blob and byte-size metadata |
| `sourceManifests` | Provenance and report metadata, separate from Blob bytes | `sourceId`; indexes by `sessionDate` and `blobState` |
| `normalizedIndexRows` | Normalized index rows | `rowId`; indexes by `sessionDate` and `sourceId` |
| `normalizedOptionRows` | Normalized option rows | `rowId`; indexes by `sessionDate` and `sourceId` |
| `analysisRuns` | Analysis inputs, status and results | `runId`; multi-entry index by `inputSessionDates` |
| `backtestRuns` | Backtest inputs, status and results | `runId`; multi-entry index by `inputSessionDates` |
| `modelConfigurations` | Versioned model configuration records | `configId`; index by configuration version |
| `reportSummaries` | Generated report summaries | `reportId`; compound or equivalent index by `parentType + parentId` |

Add these internal stores to support safe operation:

| Internal store | Purpose |
|---|---|
| `appMeta` | Database metadata, schema version and readiness state |
| `operationJournal` | Durable migration, deletion and restore operation state/checkpoints; active restore batches remain hidden until committed |
| `deletionReceipts` | Local receipts for completed deletions, with timestamp and per-store counts |

### Record-shape guardrails

- Every source manifest records a stable `sourceId`, original filename, MIME type, byte size, SHA-256, optional `sessionId`/report metadata only after validation, schema/parser version when applicable, and whether the original Blob is still present.
- Keep Blob bytes in `sourceFiles`; do not duplicate the full Blob in the manifest.
- Normalized rows carry a stable row ID, source-manifest reference, opaque `sessionId`, optional display/session date, record-schema version and a payload object. The actual payload fields and contract-matching keys must follow the later official NSE schema audit; Phase 3 must not guess them.
- Analysis and backtest records list every input `sessionId` and source-manifest reference they used, including baseline, training, validation and evaluation inputs. This supports reliable dependency deletion.
- Report summaries identify their parent analysis/backtest run. Records written by an in-progress restore also carry a `restoreBatchId`; queries must hide those records while the corresponding restore journal entry remains active.
- Keep source provenance when the original Blob is removed. This prevents retained normalized rows from becoming untraceable.
- Do not impose a unique SHA-256 rule or duplicate-report policy until the importer requirements and official source handling are reviewed in Phase 4.

## 4. Database versioning and migration strategy

1. Use the IndexedDB integer database version as the schema version. A new installation creates schema version 1 and all required stores/indexes. Use idb@8.0.4 as a thin Promise/TypeScript wrapper; IndexedDB remains the actual storage engine.
2. Perform only structural changes (create/delete stores and indexes) in the IndexedDB `versionchange` upgrade transaction. Do not run network requests, hashing, compression, encryption or long asynchronous work inside an IndexedDB transaction; transactions can auto-close when control leaves the active request/microtask sequence.
3. Keep forward-only, sequential migration functions in source control, for example `1 → 2`, `2 → 3`. Do not silently downgrade or delete user data to recover from an unsupported version.
4. For migrations that transform many records, use bounded batches (target 1 MiB file chunks and bounded row batches) and persist checkpoints in `operationJournal`. Each batch must be idempotent so it can safely resume after browser closure or interruption. Run hashing/serialization/compression outside the database transaction, then open a short transaction to commit the batch.
5. Mark storage as ready only after all required migrations finish. If migration fails, block storage-dependent operations, retain the existing records, and show a recoverable error; never reset the database automatically.
6. Handle multi-tab upgrades: close an open database connection on its `versionchange` event, notify the user if another tab blocks the upgrade, and provide a retry path.
7. Test upgrades using synthetic legacy database fixtures. Do not use real NSE data in CI.

## 5. Large-file, quota and storage handling

- Store original reports as IndexedDB Blobs; do not convert every report to a base64 string.
- Use bounded/chunked reads and writes for large records and row sets. Keep each transaction short and commit progress between batches.
- Use @noble/hashes@2.4.0 incremental SHA-256 over bounded Blob slices; do not read an entire large file into one ArrayBuffer only to hash it. The implementation uses bounded slices and the SHA-256 known-vector test passes.
- Catch `QuotaExceededError` and transaction aborts. Do not auto-delete older reports or user data to make room.
- For multi-batch operations, keep incomplete/staged rows hidden from normal queries until finalization succeeds. On quota failure, preserve all previously committed data and offer retry or explicit cleanup of the incomplete operation.
- Use `navigator.storage.estimate()` where available and label usage/quota values as estimates, not exact capacity. These figures are browser-provided estimates, not a promise of free bytes.
- Check `navigator.storage.persisted()`; explain the eviction risk and provide a clear user-initiated action to request persistent storage with `navigator.storage.persist()`. Show granted, not granted, and unsupported/error states. Do not repeatedly prompt or imply that the request must be granted.
- Persistent-storage approval is not a backup. Users must still be warned that browser data clearing, uninstall/device loss or other user actions can remove local data. Storage persistence is browser-controlled and is not guaranteed to be granted.

## 6. Export and restore design

**Selected design:** encrypted, versioned .sfpbackup archive; safe additive restore. The PWA must not export unencrypted market/analysis records as its standard backup.

- Use fflate@0.8.3 streaming ZIP support for a fixed allowlisted archive layout. Do not extract archive member paths to the phone's filesystem. Reject unexpected paths, duplicate members, excessive entry counts, invalid lengths and malformed manifests.
- Encrypt the ZIP stream in bounded 1 MiB chunks using the browser's Web Crypto API: AES-256-GCM with a 128-bit authentication tag. Use a per-backup random salt and PBKDF2-HMAC-SHA-256 with 600,000 iterations to derive the AES key from the user's passphrase. Record the KDF algorithm, iteration count, salt, cipher, archive format version and chunk metadata in the unencrypted header; keep session dates, file names, records and manifest encrypted.
- Construct each 96-bit IV from a random 64-bit per-backup prefix plus a monotonically increasing 32-bit big-endian chunk counter. The derived AES key is unique per archive because the PBKDF2 salt is freshly random. This gives unique IVs within the archive without relying on collision-prone random IV selection. Bind the format version, archive ID and chunk sequence as authenticated additional data. Never reset/reuse a counter with the same derived key. Do not implement a custom cipher. The implementation must use Web Crypto primitives directly and must pass known-answer, wrong-passphrase and tamper tests.
- Never store the passphrase or derived encryption key in IndexedDB, localStorage, app preferences, logs or telemetry. Keep them in memory only for the active export/restore operation.
- Explain that a lost passphrase makes the backup unrecoverable. Require the user to confirm they have saved the passphrase separately.
- Use the browser's streaming download path where supported. Where the browser requires a final Blob, build it from bounded output chunks, check available storage estimates first and show a clear size warning; do not claim all mobile browsers can stream directly to Downloads.
- The archive manifest records format/schema versions, creation time, selected record groups, dependencies, record counts, per-source SHA-256 and sizes. Include dependency closure: if a selected run requires additional sessions, include those required inputs or clearly omit that run with an explanation. Model configurations are included only when selected or referenced by included runs.
- Restore is additive; it never overwrites or deletes existing records. Verify the passphrase and every authenticated chunk, archive structure, schema version, source hash and reference before publishing anything.
- Preflight primary-key collisions. An existing record with the same ID and identical content/hash is an idempotent duplicate and is skipped. The same ID with different content is a hard conflict; abort before modifying the active workspace and show a conflict report.
- Write new records in bounded batches with a restoreBatchId and an operationJournal entry. Normal queries hide all records for that batch while the journal is active. After every record and reference validates and all batches commit, remove the journal entry in one final transaction; this makes the restored batch visible. If quota or validation fails, roll back only that batch in bounded, resumable cleanup steps. Existing workspace records remain unchanged.
- Before export, show a clear warning that the user is creating a separate copy outside this PWA's browser-managed storage. The saved file can be copied, shared or synchronized by the phone/other apps. The application cannot control or delete those copies.

## 7. Deletion semantics and dependency rules

The UI must distinguish three different levels of deletion.

### A. Delete an individual original report (P03-09 and P03-14)

- Delete the original Blob from `sourceFiles`.
- Retain a minimal source manifest/tombstone with the hash, size, source identity and `blobState = deleted`.
- Retain normalized index/option rows and any runs that depend on those normalized rows.
- Tell the user plainly that the original file is deleted from this app, but previously normalized records and analysis history remain.
- A later full session deletion removes the retained manifest and dependent records.

### B. Delete a selected trading session (P03-10 and P03-13)

Delete all records belonging to the selected session and every derived result that used it:

1. Original source Blobs and source manifests for that session.
2. Normalized index and option rows for that session.
3. Analysis runs whose `inputSessionDates` include that session, including runs where it was a baseline observation.
4. Backtest runs whose input/training/validation/evaluation session set includes that session.
5. Report summaries belonging to the deleted analysis/backtest runs.
6. Any indexes or cached derived records belonging to the deleted records.

Preserve model configurations because they are configuration definitions, not outputs derived from that particular session.

Use a durable deletion operation in `operationJournal`: mark the target `sessionId` as deleting so queries cannot expose it, and require every write path in every tab to check that lock before inserting/updating data for that session. Remove dependent records in bounded batches; update the journal/checkpoint in the same transaction as each delete batch. Use IndexedDB transaction serialization plus a cross-tab notification for user feedback. Record counts and write a receipt only after all dependent records have been removed. If the app closes mid-operation, resume it on next open. Do not tell the user deletion is complete until all dependent records have been removed.

### C. Delete an individual analysis/backtest run (P03-11)

- Delete only the selected run and its dependent report summaries.
- Preserve source Blobs, manifests, normalized rows and model configurations.
- Record the deletion receipt.

### D. Clear all application market data (P03-12 and P03-15)

Selected scope: remove source Blobs, source manifests, normalized rows, analysis runs, backtest runs, report summaries and stored deletion receipts. Preserve model configurations, app preferences, appMeta, the database schema and the static app shell because they are not market data. The UI must state explicitly that model configurations and preferences remain.

Before clearing, display the exact store groups that will be removed and require a typed confirmation such as CLEAR MARKET DATA. Provide an option to export the deletion receipt first. The full clear removes locally stored deletion receipts too unless they were exported first. Do not delete/recreate the whole database; perform a journaled, resumable clear of market-data stores while preserving model configurations and app preferences. Keep the clear journal until the final transaction, then remove it and the local receipts as specified.

Do not claim to remove the original report copies in the phone's Downloads folder. Explain that the user must delete those separately using the phone's file manager.

## 8. Privacy and service-worker network boundaries

- Market data and derived records are read from/written to IndexedDB only.
- No market-data payload, file Blob, user record, score, report or backtest result is included in a network request.
- Keep the service worker cache limited to the application document, manifest, icons and built application JavaScript/CSS. Never cache IndexedDB content, report downloads, API payloads or analysis results.
- Add regression checks for fetch/XHR/sendBeacon/WebSocket/EventSource egress paths and third-party scripts; review the production build's external script/resource references.
- No analytics or telemetry package is to be added.
- Network tests must use synthetic fixtures and verify that application data is not serialized into request URLs, headers or bodies.

### Local-data protection and deletion limitations

- IndexedDB records are not application-level encrypted in v1. This is an intentional scope decision: there is no login or unlock secret in the approved product, and adding one would create a separate key-recovery and offline-unlock system. Local data protection therefore depends on the phone's screen lock, the browser profile and same-origin security. Do not claim that the IndexedDB database itself is encrypted by this application.
- The app must not include market data in URLs, logs, crash reports, analytics, telemetry, browser Cache API entries or outbound request bodies. Do not add third-party scripts. Keep production resources same-origin unless a separately reviewed non-data dependency is required.
- Deletion means the PWA removes the targeted records from its IndexedDB stores and all app-visible references. Browser storage is managed by the browser/operating system; the PWA cannot promise forensic secure erasure of underlying flash/storage blocks.
- Deleting an imported report from this app does not delete copies in Downloads, file-manager folders, backups or other apps. The user must delete those copies separately.
- Browser site-data clearing, uninstall, device loss, hardware failure or a browser eviction event can still result in data loss. Persistent storage reduces browser-initiated eviction risk when granted; it is not a backup or recovery guarantee.

## 9. Verification plan and target device

Use synthetic-only automated tests and owner-run mobile acceptance on the known Phase 2 device:

- Google Pixel 7a
- Android 17
- Chrome 158.0.8127.92

Acceptance tests must cover:

- Fresh database creation and every registered migration path.
- Multi-tab upgrade, blocked upgrade and retry.
- Blob storage, metadata/hash consistency and immutability.
- Persistence granted, denied and unsupported states.
- Usage/quota estimate display and unavailable estimate handling.
- Quota exhaustion during a write, aborted transactions and safe recovery.
- Large synthetic file and row-set processing without unbounded reads/writes.
- Browser restart and offline reopen with existing local records.
- Individual raw Blob deletion while normalized records remain available.
- Session deletion cascade across source files, normalized rows, dependent analysis/backtest runs and reports.
- Individual run deletion without deleting source/normalized history.
- Full clear, confirmation, receipt export warning, multi-tab blocking and empty-database recreation.
- Network egress audit and service-worker cache allowlist.
- Restore validation, interrupted restore and preservation of the pre-existing workspace on failure.

Do not check a P03 item complete until its corresponding automated/manual evidence exists. No real NSE reports or user market data may be used in CI.

## 10. Selected architecture decisions

The project owner delegated technical analysis and selection to the advisor on 1 December 2026. The following decisions are selected as the Phase 3 design baseline; they do not change the fixed P03 checklist or any analytical assumption.

| ID | Selected decision | Reason / safety consequence |
|---|---|---|
| D3-01 | **Encrypted backups.** Use Web Crypto AES-256-GCM in bounded 1 MiB chunks; derive the key with PBKDF2-HMAC-SHA-256 at 600,000 iterations and a random per-backup salt. Do not persist passphrases/keys. | Protects exported copies outside the PWA. Lost passphrases cannot be recovered. Uses standard browser cryptography rather than a custom cipher. |
| D3-02 | **Clear market data, preserve model configurations and preferences.** Clear source Blobs/manifests, normalized rows, analysis/backtest runs, report summaries and deletion receipts. Preserve model configurations, app preferences, schema and app metadata. | A model configuration is user-authored setup, not market data. A market-data clear must not unexpectedly erase the user's reusable configuration. |
| D3-03 | **Raw-report deletion removes only the Blob.** Retain the minimal manifest/tombstone and normalized rows. | Frees original-file space while retaining traceability and the already-normalized history. The UI must explain that the original cannot be re-parsed unless restored from backup or re-imported later. |
| D3-04 | **Resumable, locked session deletion.** Use operationJournal, per-session delete locks, bounded/idempotent transactions and startup recovery. Hide locked sessions and reject writes to them across tabs until deletion completes. | Prevents partial deletion from appearing complete and prevents another tab from recreating records during the cascade. |
| D3-05 | **Safe additive restore.** Never overwrite existing data. Preflight IDs/references/hashes; skip exact identical duplicates; reject conflicting IDs before writes; stage new records under a hidden restore batch and publish only after full validation. Roll back an interrupted/failed batch without affecting existing data. | Preserves current workspace data and makes repeated restore safe. It may require resolving genuine conflicting records rather than silently choosing one. |

### Dependency choices

- idb@8.0.4 — minimal promise-based TypeScript wrapper over the native IndexedDB API; no runtime dependencies.
- @noble/hashes@2.4.0 — incremental SHA-256 so large report Blobs can be hashed by bounded slices rather than one full in-memory buffer.
- fflate@0.8.3 — streaming ZIP archive generation and parsing for selected backup data.

Exact runtime/development versions are pinned in `frontend/package.json` and `frontend/package-lock.json` on the working branch. CI runs `npm audit --audit-level=moderate` across all dependencies. Do not use a CDN or runtime network import. No library may transmit user data.

### Implemented backup/restore bounds

The current implementation uses the following shared export/restore limits to bound mobile memory and reject suspicious archives consistently:

- Encrypted backup file: maximum 128 MiB.
- Individual ZIP entry: maximum 64 MiB.
- Total uncompressed archive content: maximum 256 MiB.
- Maximum aggregate compression ratio: 100:1, evaluated over the complete archive.
- Maximum ZIP entries: 10,000.

Export streams ZIP output into chunked AES-GCM encryption with backpressure, reads record keys in bounded pages, and reads/hashes source Blobs in bounded slices. Restore decrypts input incrementally into the ZIP parser, enforces per-entry and total limits, and retains validated entry Blobs until manifest validation and staged restore. The final export Blob and bounded restore entries still consume browser-managed memory; target-device performance acceptance remains mandatory.

### Browser-storage guarantees and limitations

IndexedDB and Cache API data are browser-managed and generally best-effort by default. Persistent storage can be requested, but the browser may deny the request. navigator.storage.estimate() reports estimates, not a guaranteed amount of free space. Even granted persistence is not a backup against device loss, user-initiated site-data deletion or hardware failure. The UI must communicate these limitations.

### Technical references

- MDN — [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- MDN — [StorageManager.persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist)
- MDN — [StorageManager.estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate)
- idb — [API and transaction lifetime guidance](https://github.com/jakearchibald/idb#api)
- @noble/hashes — [incremental SHA-256 API](https://github.com/paulmillr/noble-hashes)
- fflate — [streaming ZIP API](https://github.com/101arrowz/fflate)
- OWASP — [Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html) and [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

---

**Current status:** The approved architecture is implemented in substantial part on `phase/3-phone-local-storage-privacy-deletion`. Automated coverage now includes schema creation, hashing, quota rollback, deletion/recovery, encrypted backup/restore, truncated/oversized archive rejection and paged record export. Phase 3 remains open: the P03 checklist must be completed item by item, final CI must pass on the frozen branch head, and Pixel 7a manual restart/offline/multi-tab/quota/performance and network-egress acceptance must be recorded. See [PHASE-3-IMPLEMENTATION-AUDIT.md](../phase-reports/PHASE-3-IMPLEMENTATION-AUDIT.md).
