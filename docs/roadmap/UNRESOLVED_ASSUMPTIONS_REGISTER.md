# Unresolved Assumptions Register

**Version:** 1.0  
**Decision baseline date:** 30 November 2026  
**Repository:** https://github.com/naveenm2020it-glitch/SellersFootPrints  
**Status:** Owner-approved baseline under P01-22; merged into `main` through Phase 1 PRs #27 and #28.  
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)  
**Companions:** [NSE Data Catalogue](NSE_DATA_CATALOG.md), [Analytical Engine Specification](ANALYTICAL_ENGINE_SPEC.md), [Traceability Matrix](TRACEABILITY_MATRIX.md)

---

## 1. Purpose and authority

This is the canonical register of technical assumptions that have not yet been resolved by official source evidence, implementation-level validation, synthetic testing or chronological backtesting. The register prevents an unresolved assumption from being silently converted into a production formula, threshold, fallback, score or default.

The register supplements the approved requirements; it does not reopen or weaken any owner-approved rule. The Master Roadmap, analytical specification, data catalogue and report catalogue remain authoritative for fixed requirements.

## 2. Mandatory operating rules

1. **Review at every phase start.** Before work begins on any new phase, filter this register for DEFERRED, IN_REVIEW or BLOCKED items whose resolution phase includes the current phase or a prerequisite. List the matching IDs, evidence needed and any blocker. The same review is required even when no item is due.
2. **Do not guess values.** A DEFERRED item is not an approved default. Do not implement or report a production value for it until its resolution gate is met and the owner explicitly approves the evidence-backed decision.
3. **Use the correct evidence.** Use actual official NSE files for source/schema/unit questions, synthetic fixtures for deterministic formula and negative testing, and chronological training/validation/backtesting for model choices. Never use fabricated or silently substituted market data.
4. **Resolve transparently.** Present the evidence, viable alternatives, recommendation, limitations and downstream impact. After owner approval, update this register and every affected specification, checklist and traceability entry; add tests and record the PR/commit. Only then change the status to RESOLVED.
5. **Carry open items forward.** If evidence is incomplete, leave the item DEFERRED or mark it BLOCKED with the reason. Revisit it at the next applicable phase gate. Do not mark a phase complete merely because its dependent assumption was listed.
6. **Protect the final holdout.** Any thresholds or model-selection criteria that must be frozen before final-holdout evaluation must be decided from training/validation evidence and recorded before the untouched holdout is examined.

**Phase-start instruction:** “Start Phase N. Check the Unresolved Assumptions Register and list the pending items relevant to this phase.” The assistant must retrieve this repository document and perform the review; the owner does not need to remember or restate the individual assumption IDs.

### Status definitions

| Status | Meaning |
|---|---|
| DEFERRED | Deliberately not numerically decided yet; wait for the listed evidence gate. |
| IN_REVIEW | Relevant evidence is being collected or assessed; no production decision is approved yet. |
| BLOCKED | The evidence gate cannot be completed; record the blocker and keep dependent calculations unavailable. |
| RESOLVED | Evidence was reviewed, owner explicitly approved the decision, affected documents/tests were updated and the decision is traceable to a PR/commit. |

## 3. Owner-approved rules and clarifications

These are decisions, not deferred assumptions.

| Decision ID | Rule | Status | Change control |
|---|---|---|---|
| DEC-01 | **No previous-session MII fallback.** The selected analysis date D must use its own date-matched official NSE F&O-MII contract file. A previous-valid-session MII file, current contract master or other date/source must not replace a missing or invalid D-date file. If D-date MII is unavailable/invalid, disclose the gap and block standard contract/expiry-dependent analysis. Missing MII on earlier history dates must also remain disclosed; affected contract-history calculations are unavailable rather than substituted. | APPROVED — P01-22, 30-Nov-2026 | Any alternate-source/fallback exception requires a separate explicit owner-approved, versioned change request and tests. |
| DEC-02 | **No partial or degraded score output.** If an FSF or PPF aggregate is invalid, the aggregate remains invalid and CombinedScore is INSUFFICIENT_DATA. Do not generate partial/degraded aggregate scores or automatically redistribute weights. A zone requiring a valid combined score must not be selected from a degraded score. | NOT_PERMITTED under the current baseline — P01-13/P01-22, 30-Nov-2026 | Any future partial/degraded mode requires separate explicit owner approval, versioned requirements, documented minimum-coverage rules and acceptance tests before implementation. |

## 4. Deferred assumptions

Items below correspond to the owner's P01-22 review items 3–21. All remain DEFERRED; this register does not select numerical values, formulas or winning methods.

| Register ID | Original item | Unresolved decision | Resolution phase / gate | Evidence required before owner decision | Status |
|---|---:|---|---|---|---|
| UA-03 | 3 | Exact UDiFF/MII fields, NIFTY option instrument identifiers and contract-matching keys | Phase 4 and Phase 6 | Actual date-stamped official files; field dictionary; instrument/segment/type/option-side mapping; positive and conflicting-key reconciliation tests. Never guess a join key. | DEFERRED |
| UA-04 | 4 | Native units for OI, change in OI and volume, plus date-specific historical lot-size/quantity conventions | Phase 4 and Phase 6 | Actual NSE source headers and rows across relevant dates; compare native values with MII metadata; independently verify units and conversions; preserve original values. | DEFERRED |
| UA-05 | 5 | Historical MII file availability and contract-universe reconciliation across analysis/history dates | Phases 4–6 | Official archive availability audit by date; filename/hash/date provenance; UDiFF-to-date-matched-MII reconciliation; missing/new/expired contract coverage. No fallback. | DEFERRED |
| UA-06 | 6 | Historical coverage and field availability for NIFTY 50 dividend yield and RBI Treasury Bill auction YTM | Phases 4 and 6 | Official source catalogue and historical date coverage; field/schema audit; gaps, publication timing and source-date alignment. | DEFERRED |
| UA-07 | 7 | Maximum acceptable age of the RBI risk-free-rate observation | Phase 7 | Actual release/calendar behaviour, source-date alignment and sensitivity tests using stale/missing rate cases; select and version a defensible age rule. | DEFERRED |
| UA-08 | 8 | Exact conversion of RBI YTM and NIFTY dividend yield into the continuous-rate/carry inputs used by European BSM | Phase 7 | Documented financial convention, dimensional checks, independent reference calculations and synthetic pricing cases; record formula and conversion version. | DEFERRED |
| UA-09 | 9 | Minimum remaining time-to-expiry below which a contract is treated as too near expiry for IV repricing | Phase 7 | Verified expiry timestamp/time-zone handling; synthetic near-expiry boundary tests; solver stability and no-arbitrage behaviour around the boundary. | DEFERRED |
| UA-10 | 10 | IV solver lower/upper bounds, tolerance and maximum iterations | Phase 7 | Synthetic known-IV prices across moneyness/time/rate cases; convergence, fallback and failure tests; document numerical stability and chosen configuration. | DEFERRED |
| UA-11 | 11 | Exact stale-price and zero-volume contract rules for residual/eligibility calculations | Phases 6–7 | Actual file semantics and cross-session cases; synthetic stale/zero-volume/missing-price fixtures; define which dependent calculations become non-computable. | DEFERRED |
| UA-12 | 12 | Statistical normalization method: percentile, min-max, robust scaling or another justified transform | Phases 7–9 | Compare candidate transforms on identical comparable groups; test boundedness, ties, group isolation, stability and outlier sensitivity; select and version before production use. | DEFERRED |
| UA-13 | 13 | Outlier treatment and minimum comparison-group sample size | Phases 7–9 | Empirical distribution audit and synthetic small-group/extreme-value tests; compare robustness and stability without mixing expiry, side or session groups. | DEFERRED |
| UA-14 | 14 | Minimum prior-session OI denominator and near-neutral threshold for percentage OI change in FSF | Phase 7 | Actual OI unit/contract audit; synthetic zero/small/large-denominator and sign-boundary tests; calibrate and document the exact non-computable/neutral treatment. | DEFERRED |
| UA-15 | 15 | Recent-session consistency weights and relative-volume comparison baseline for FSF | Phase 7 | Verified ten-observation history and valid denominators; compare candidate recency/volume definitions on the same sample; synthetic missing-session and outlier tests. | DEFERRED |
| UA-16 | 16 | PPF concentration threshold, position-retention formula and activity/liquidity-quality calculation | Phase 8 | Actual normalized OI history and contract-coverage evidence; synthetic concentration, persistence, retention, unwinding and liquidity edge cases; version component definitions. | DEFERRED |
| UA-17 | 17 | Minimum evidence score, liquidity threshold and minimum FSF/PPF component coverage for zone eligibility | Phase 9; freeze before Phase 10 final evaluation | Full selected-expiry coverage audit; component availability/quality analysis; synthetic boundary and no-bridge tests; training/validation calibration. Never set by looking at untouched holdout results. | DEFERRED |
| UA-18 | 18 | Boundaries for HIGH_EVIDENCE, MODERATE_EVIDENCE and LOW_EVIDENCE confidence labels | Phase 9; verify in Phase 11 | Data-quality and component-agreement distributions; training/validation stability; boundary tests and evidence that labels are not interpreted as success probabilities. | DEFERRED |
| UA-19 | 19 | Best of the ten P01-15 expected-move/proximity formula and multiplier combinations | Phases 10–11 | Chronological, identical-sample comparison; coverage, touch/no-touch, gap-through, zone width, distance and regime stability; no selection from touch rate alone. NO_CLEAR_WINNER remains valid. | DEFERRED |
| UA-20 | 20 | Final FSF/PPF weights and component thresholds | Phases 10–11 | Train/validation comparisons against FSF-only, PPF-only and transparent OI baselines on identical samples; freeze configuration before untouched holdout. Do not force a winner. | DEFERRED |
| UA-21 | 21 | Required historical archive length, chronological training/validation/holdout dates, minimum sample counts and performance criteria | Phase 6 archive audit; define/freeze before Phase 11 final holdout | Actual locally available archive coverage by date/expiry/contract; missing-session profile; predeclared chronological split and denominator sufficiency analysis, frozen before final-holdout evaluation. | DEFERRED |

## 5. Phase-start review record

At the start of each phase, append a short dated review entry here or link the phase PR section that records:
- phase number and branch/starting commit;
- applicable UA-xx IDs found;
- items reviewed, evidence available and decisions requested;
- items left DEFERRED/BLOCKED, with reason;
- links to approved changes, tests and owner decisions.

No Phase 2 or later review is recorded by this initial P01-22 baseline. The first review must be made when the next phase is formally started; it must not be pre-filled or represented as completed.

### Phase 2 start review — 30 November 2026

- **Phase:** Phase 2 — Mobile PWA foundation and interface shell.
- **Working branch:** `phase/2-mobile-pwa-foundation`.
- **Starting branch/commit:** `main` at `67a92568ab1f5fb75e57090fd354e4f09a3fac40`; Phase 1 closeout is merged.
- **Applicable unresolved assumptions:** None. UA-03–UA-21 were reviewed; their recorded resolution phases begin in Phase 4 or later, so none is scheduled for resolution in Phase 2 or a prerequisite to the Phase 2 shell.
- **Items reviewed:** All deferred assumptions remain DEFERRED. DEC-01 (no previous-session MII fallback) remains approved; DEC-02 (no partial/degraded score output) remains prohibited.
- **Evidence available:** Owner-approved Phase 1 requirements baseline; Phase 2 checklist P02-01–P02-16 in the Master Roadmap.
- **Decisions requested:** None for Phase 2 start. No formula, threshold, market-data source or analytical default is selected by this review.
- **Deferred/blocked items:** UA-03–UA-21 remain DEFERRED for their existing evidence gates. They do not block the static PWA foundation.
- **Scope guard:** Work is limited to the existing Phase 2 checklist. No analytical engine, NSE report ingestion, market-data storage implementation or backtesting work is authorized by this phase start.

### Phase 3 start review — 1 December 2026

- **Phase:** Phase 3 — Phone-local storage, privacy and deletion.
- **Owner approval:** Explicitly approved by the project owner on 1 December 2026. This approval authorizes the Phase 3 start record, working branch creation and roadmap status update only; it does not authorize implementation, deployment or merging.
- **Working branch:** `phase/3-phone-local-storage-privacy-deletion`.
- **Starting branch/commit:** `main` at `ff4c6eb0c67c358c03956a3b2395028b9e36bda9`.
- **Applicable unresolved assumptions:** None scheduled for resolution in Phase 3 or identified as a prerequisite to its defined storage/privacy scope. UA-03–UA-21 were reviewed; their recorded resolution gates begin in Phase 4 or later.
- **Items reviewed:** UA-03 through UA-21 remain DEFERRED. No deferred assumption is converted into a production value, formula, threshold, fallback or default by this review. DEC-01 (no previous-session MII fallback) remains approved; DEC-02 (no partial/degraded aggregate score output) remains prohibited.
- **Evidence available:** Owner-approved requirements and data/privacy constraints in the Master Roadmap; completed Phase 2 mobile PWA foundation and its closeout report; current static PWA architecture on `main`.
- **Decisions requested:** None for Phase 3 start. Implementation-level storage schema, migration handling, quota behaviour, export and deletion design must follow the approved Phase 3 checklist and be verified with tests; this review does not select any unrecorded market-data or analytical assumption.
- **Deferred/blocked items:** UA-03–UA-21 remain DEFERRED for their existing evidence gates. No UA is marked RESOLVED or BLOCKED by this phase-start review.
- **Scope guard:** Phase 3 is limited to P03-01–P03-20: phone-local IndexedDB storage, storage/quota handling, explicit export and deletion controls, dependency-safe deletion, and privacy/network/cache verification. Do not implement NSE report importing (Phase 4), analytical calculations, or backtesting in this phase. At the time of this review, implementation has not begun.

## 6. Change history

- **v1.0 — 30-Nov-2026:** Created under owner-approved P01-22. Recorded UA-03–UA-21 as deferred; recorded the approved no-previous-session-MII-fallback and no-partial/degraded-score rules; established mandatory phase-start review and evidence-based resolution workflow.
