# Phase 3 — Phone-local Storage, Privacy and Deletion Design

**Document status:** DRAFT — pending owner review; not an implementation authorization  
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
- No application implementation has been authorized by this draft. Obtain owner approval of the design decisions in Section 10 before coding.

## 2. Existing foundation inspected

The current application is a static React/Vite PWA. The Phase 2 service worker precaches the application document, manifest, icons and built JavaScript/CSS assets. Its tests assert that report paths, API data and analysis results are not intercepted or cached. There is currently no IndexedDB database or storage dependency.

The Phase 3 design therefore adds a browser-local persistence layer without introducing a server or changing the app-shell cache policy.

## 3. Database identity and schema

**Proposed database name:** `seller-footprints-local`  
**Initial database version:** `1`  
**Storage technology:** Native IndexedDB, same-origin to the deployed HTTPS PWA.

Create the following required object stores:

| Object store | Purpose | Proposed key / important indexes |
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
| `operationJournal` | Durable migration/deletion operation state and checkpoints |
| `deletionReceipts` | Local receipts for completed deletions, with timestamp and per-store counts |

### Record-shape guardrails

- Every source manifest records a stable `sourceId`, original filename, MIME type, byte size, SHA-256, optional report/session metadata when validated, schema/parser version when applicable, and whether the original Blob is still present.
- Keep Blob bytes in `sourceFiles`; do not duplicate the full Blob in the manifest.
- Normalized rows carry a stable row ID, source-manifest reference, session date, record-schema version and a payload object. The actual payload fields and contract-matching keys must follow the later official NSE schema audit; Phase 3 must not guess them.
- Analysis and backtest records list every input session date and source-manifest reference they used. This supports reliable dependency deletion.
- Report summaries identify their parent analysis/backtest run.
- Keep source provenance when the original Blob is removed. This prevents retained normalized rows from becoming untraceable.
- Do not impose a unique SHA-256 rule or duplicate-report policy until the importer requirements and official source handling are reviewed in Phase 4.

## 4. Database versioning and migration strategy

1. Use the IndexedDB integer database version as the schema version. A new installation creates schema version 1 and all required stores/indexes.
2. Perform only structural changes (create/delete stores and indexes) in the IndexedDB `versionchange` upgrade transaction.
3. Keep forward-only, sequential migration functions in source control, for example `1 → 2`, `2 → 3`. Do not silently downgrade or delete user data to recover from an unsupported version.
4. For migrations that transform many records, use bounded batches and persist checkpoints in `operationJournal`. Each batch must be idempotent so it can safely resume after browser closure or interruption.
5. Mark storage as ready only after all required migrations finish. If migration fails, block storage-dependent operations, retain the existing records, and show a recoverable error; never reset the database automatically.
6. Handle multi-tab upgrades: close an open database connection on its `versionchange` event, notify the user if another tab blocks the upgrade, and provide a retry path.
7. Test upgrades using synthetic legacy database fixtures. Do not use real NSE data in CI.

## 5. Large-file, quota and storage handling

- Store original reports as IndexedDB Blobs; do not convert every report to a base64 string.
- Use bounded/chunked reads and writes for large records and row sets. Keep each transaction short and commit progress between batches.
- Use a locally computed SHA-256 for each original file. Select and pin an audited incremental hashing implementation during implementation so a large file does not need to be loaded into one large in-memory buffer solely for hashing.
- Catch `QuotaExceededError` and transaction aborts. Do not auto-delete older reports or user data to make room.
- For multi-batch operations, keep incomplete/staged rows hidden from normal queries until finalization succeeds. On quota failure, preserve all previously committed data and offer retry or explicit cleanup of the incomplete operation.
- Use `navigator.storage.estimate()` where available and label usage/quota values as estimates, not exact capacity.
- Check `navigator.storage.persisted()`; provide a clear user-initiated action to request persistent storage with `navigator.storage.persist()`. Show granted, not granted, and unsupported/error states.
- Persistent-storage approval is not a backup. Users must still be warned that browser data clearing, uninstall/device loss or other user actions can remove local data. Storage persistence is browser-controlled and is not guaranteed to be granted.

## 6. Export and restore design

**Proposed format:** versioned `.sfpbackup` archive containing a manifest plus selected data records and source Blobs.

The manifest identifies the archive format version, source database schema version, export timestamp, selected record groups, source-file hashes and record counts. Restore must validate archive structure and hashes, stage incoming records, and publish them only after the whole selected restore set passes validation. A failed restore must not overwrite or corrupt the existing workspace.

Before export, show a clear warning:

> Export creates another copy outside this PWA's browser-managed storage. The saved backup may contain original NSE files and derived market data. Anyone with access to that file may be able to read it. The app cannot delete copies saved elsewhere.

Encryption of exported backups is an owner decision recorded in Section 10; do not claim backups are encrypted unless that feature is implemented and tested.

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

Use a durable deletion operation in `operationJournal`: mark the target session as deleting so queries cannot expose it, remove dependent records in bounded batches, record counts, write a receipt, and then mark the operation complete. If the app closes mid-operation, resume it on the next open. Do not tell the user deletion is complete until all dependent records have been removed.

### C. Delete an individual analysis/backtest run (P03-11)

- Delete only the selected run and its dependent report summaries.
- Preserve source Blobs, manifests, normalized rows and model configurations.
- Record the deletion receipt.

### D. Clear all application market data (P03-12 and P03-15)

Proposed scope: remove all project-owned local workspace records, including source Blobs, manifests, normalized rows, analysis runs, backtest runs, model configurations, report summaries, operation records and stored deletion receipts. Keep the static app shell and static service-worker assets; they are not market data.

Before clearing, display the exact store groups that will be removed and require a typed or otherwise unambiguous confirmation. Provide an option to export a deletion receipt first. The full clear removes the locally stored receipt too unless it was exported first. If a full database deletion is used, handle open tabs/blocked connections and recreate an empty current-version database only after deletion succeeds.

Do not claim to remove the original report copies in the phone's Downloads folder. Explain that the user must delete those separately using the phone's file manager.

## 8. Privacy and service-worker network boundaries

- Market data and derived records are read from/written to IndexedDB only.
- No market-data payload, file Blob, user record, score, report or backtest result is included in a network request.
- Keep the service worker cache limited to the application document, manifest, icons and built application JavaScript/CSS. Never cache IndexedDB content, report downloads, API payloads or analysis results.
- Add regression checks for fetch/XHR/sendBeacon/WebSocket/EventSource egress paths and third-party scripts; review the production build's external script/resource references.
- No analytics or telemetry package is to be added.
- Network tests must use synthetic fixtures and verify that application data is not serialized into request URLs, headers or bodies.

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

## 10. Owner decisions required before implementation

The following are design choices, not new UA-03–UA-21 resolutions. Recommendations are shown for review.

| ID | Decision | Recommendation | Owner decision |
|---|---|---|---|
| D3-01 | Backup encryption | For v1, either implement passphrase-protected backup or explicitly label the archive unencrypted. Prefer passphrase protection if the owner expects exported files to receive privacy protection. | PENDING |
| D3-02 | Scope of “Clear all application market data” | Include model configurations and all project-owned workspace records in the clear; list every affected store before confirmation. | PENDING |
| D3-03 | Raw report deletion | Delete only the Blob while retaining provenance metadata and normalized rows; use session deletion to remove all dependent data. | PENDING |
| D3-04 | Session deletion recovery | Use a durable, resumable deletion journal; hide the session from queries until deletion finishes. | PENDING |
| D3-05 | Backup restore behaviour | Validate and stage the entire selected restore set before publishing; failed restore must leave the existing workspace unchanged. | PENDING |

**Approval gate:** Owner approval of this design (including D3-01 through D3-05) is required before Phase 3 implementation. Any change to the fixed P03 checklist requires separate owner approval and an updated traceability record.

---

**Current status:** Design draft only. No application source, dependencies, IndexedDB database, storage manager, export flow or deletion UI has been implemented.
