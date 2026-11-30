# SellersFootPrints — Master Roadmap and Phase Acceptance Checklists

**Document version:** 1.0  
**Baseline date:** 30 November 2026  
**Repository:** https://github.com/naveenm2020it-glitch/SellersFootPrints  
**Default branch:** `main`  
**Roadmap branch:** `docs/final-roadmap-checklists-2026-11-30`  
**Product:** NIFTY Seller Footprints — next-session EOD positioning analysis  
**Status:** Proposed controlled baseline — requires project-owner approval before implementation

---

## 1. Product objective

Build a free-first, mobile-first Progressive Web App (PWA) that uses verified official NSE end-of-day (EOD) reports to estimate fresh and persistent option-positioning footprints and derive evidence-backed, narrow NIFTY support and resistance zones for the next eligible trading session.

The intended output is:

- S1 and S2: two nearest qualifying Put-side support zones below the selected session's NIFTY 50 close.
- R1 and R2: two nearest qualifying Call-side resistance zones above that close.
- Separate Fresh Seller Footprint (FSF) and Persistent Positioning Footprint (PPF) evidence.
- Expiry-specific calculations, data coverage, quality flags, zone-width measurements and an explanation for every selected or unavailable level.
- Historical validation reports that measure what the EOD data can genuinely establish.

**Terminology safeguard:** Public EOD OI does not identify the aggressor or prove who owns the short side of an individual contract. The application must use terms such as *writing-consistent activity*, *fresh positioning evidence* and *persistent OI concentration*. It must never describe an EOD inference as a confirmed seller, named participant, defended level or guaranteed support/resistance.

## 2. Fixed project constraints

These are project-wide constraints and apply to every phase.

- Use only this repository: `naveenm2020it-glitch/SellersFootPrints`. Do not use another repository as a code or data source unless the owner explicitly changes this decision.
- Start with a React + Vite PWA and deploy it as a Render Static Site on a free tier, subject to the provider's current quotas and terms.
- No paid hosting, paid database, paid data provider or paid developer tool without explicit owner approval.
- NSE reports, imported source files, normalized market data, model runs and backtest datasets stay on the user's phone in browser-managed storage.
- No NSE market data may be uploaded to GitHub, Render, a remote database, object storage, analytics or telemetry.
- GitHub stores source code, documentation, synthetic test fixtures and non-market-data build evidence only.
- No backend or cloud database is required for the first release.
- Initial report acquisition is user-driven/manual from official NSE pages. Do not implement automated NSE scraping or undocumented endpoints.
- Use official NSE reports as the authoritative market-data source. A third-party repository may not silently replace or fill missing NSE data.
- Keep original source files immutable. Parsing is read-only.
- Never invent, interpolate, forward-fill or silently substitute missing EOD reports, contracts, prices, OI, volume, expiries or trading sessions.
- The default operational analysis window is 10 completed trading-session observations, including the selected EOD analysis date. One earlier session may be imported as a calculation baseline for the first observation; it is not counted as one of the ten analysis observations.
- Backtests must use a longer, locally imported history and strictly time-ordered evaluation. Ten sessions are not a sufficient model-validation sample.
- Analyse the full available NIFTY option chain for the selected expiry; do not limit discovery to ATM or a fixed number of strikes.
- Keep CE and PE separate, and keep every expiry separate until the explicitly documented ranking step.
- The user can select an EOD analysis date, receives a validated nearest eligible expiry automatically, and can manually select another expiry actually present in validated local data.
- A missing or weak level remains unavailable. The application must never force four levels.
- No live-market feed, intraday order-flow claim, broker integration, order placement, automated trading, alerts or P&L strategy is in scope.
- EOD data can test next-session range interaction and close-location proxies. It cannot establish intraday touch sequence or true intraday rejection without intraday observations. The app must disclose this limitation.
- Work on a branch and propose changes through a pull request. Do not merge, deploy, change repository visibility or approve a winning model without the owner's explicit approval.

## 3. Phase status and completion rules

### Stable checklist identifiers

For traceability, assign each phase-specific checkbox a stable ID in top-to-bottom order: Phase 0 uses `P00-01`, `P00-02`, and so on; Phase 14 uses `P14-01`, `P14-02`, and so on. The universal closeout checklist uses `U-01`, `U-02`, etc. The [Traceability Matrix](TRACEABILITY_MATRIX.md) uses these identifiers. Do not reorder or change the meaning of a checklist item without an owner-approved, versioned change record. The closeout report must record every ID and its evidence.

Each phase has one status:

- `NOT_STARTED`: work has not begun.
- `IN_PROGRESS`: work is active; unchecked items remain.
- `BLOCKED`: work cannot safely continue; the blocker and owner decision are recorded.
- `REVIEW_REQUIRED`: phase-specific items appear complete, but evidence or owner review is outstanding.
- `COMPLETED`: every applicable phase checklist item and the universal closeout checklist is checked, evidence is linked, the owner has approved the phase, and the phase PR is merged into `main`.

**A phase is not complete because code exists, a screen renders, a developer says it is done, or a CI job passes by itself.**

### Mandatory end-of-phase procedure

At the end of every phase, perform this exact procedure:

1. Freeze the phase work and identify the exact branch/commit being reviewed.
2. Walk through every checkbox in that phase, one by one. Check an item only after its acceptance evidence exists.
3. Run all phase-specific automated tests and required manual phone/browser tests.
4. Create the phase closeout report using [PHASE_CLOSEOUT_TEMPLATE.md](PHASE_CLOSEOUT_TEMPLATE.md).
5. Link test results, screenshots where useful, source-audit reports, build output and relevant commits/PRs. Do not attach raw NSE reports or user data.
6. Run the universal closeout checklist in Section 5.
7. If any required checkbox is unfinished, failed or lacks evidence:
   - leave it unchecked;
   - set the phase to `IN_PROGRESS`, `BLOCKED` or `REVIEW_REQUIRED`;
   - list the exact unfinished items and blockers in the closeout report;
   - do not mark the phase completed and do not begin a dependent phase that requires the missing acceptance.
8. If every required item is complete:
   - request project-owner review;
   - merge the approved phase PR;
   - update this roadmap's phase status to `COMPLETED`;
   - record completion date, PR URL, merge commit SHA, test evidence and closeout report link;
   - create/update the phase closeout report in `docs/phase-reports/`.
9. Keep the historical completion record. If a later defect invalidates an acceptance, open a corrective issue/change record; do not silently erase the original phase history.

### Checklist change control — no ad hoc checklist expansion

This document, the analytical specification, data catalogue and report catalogue form the complete baseline checklist pack for the currently defined product scope.

- Do not invent additional checklist categories during implementation.
- A defect found by an existing test is recorded against the relevant existing checklist item and in the defect log; it does not automatically create a new feature requirement.
- A genuinely new requirement, source report, data field, formula, output or feature requires an owner-approved change request before it is added.
- A change request must state the reason, affected phase/checklist IDs, data/privacy impact, testing impact and whether an already completed phase must be reopened.
- Do not silently change formulas, weights, tolerances, report requirements, phase gates or acceptance definitions.
- If an item is not applicable, it may be marked `N/A` only with a written reason and owner approval. It is not considered complete merely by leaving it blank.
- Once this baseline is approved, implement against it. Do not ask the owner to invent new checklists during routine development.

## 4. Phase roadmap and phase-specific checklists

Phase statuses below begin as `NOT_STARTED`. Checkboxes remain unchecked until evidence is reviewed.

---

## Phase 0 — Repository and project foundation

**Status:** NOT_STARTED  
**Objective:** Establish a controlled, reproducible project in the supplied repository.

### Checklist
- [ ] Confirm repository identity is exactly `naveenm2020it-glitch/SellersFootPrints`.
- [ ] Confirm `main` is the base branch and inspect its current contents before each new phase.
- [ ] Record the owner-approved project name, objective and fixed constraints in the README.
- [ ] Create the documented folder structure for frontend, public assets, tests, documentation and synthetic fixtures.
- [ ] Establish branch and pull-request naming conventions.
- [ ] Establish code formatting, linting and test commands.
- [ ] Establish frontend dependency and lockfile policy.
- [ ] Add a strict `.gitignore` for local market data, raw/processed archives, browser exports, databases, secrets and build output.
- [ ] Add a repository data-handling warning stating that real NSE reports and user data must never be committed.
- [ ] Configure CI to use synthetic fixtures only.
- [ ] Verify the repository has no user NSE reports, personal data, credentials or database dumps.
- [ ] Record the exact build/test commands in the README.
- [ ] Confirm no paid service, backend or database is provisioned.

**Deliverables:** README, folder structure, development standards, ignore rules and CI baseline.

---

## Phase 1 — Complete requirements, data contract and methodology approval

**Status:** NOT_STARTED  
**Objective:** Freeze all analytical definitions and acceptance requirements before implementation.

### Checklist
- [ ] Approve the product objective and every project-wide constraint in Section 2.
- [ ] Approve the distinction between writing-consistent inference and confirmed seller identity.
- [ ] Approve the 10-session convention: analysis date plus nine prior completed sessions.
- [ ] Approve the extra earlier baseline observation needed to compute the first session's OI/premium changes, where available.
- [ ] Approve the next eligible exchange session as the forecast/observation target date.
- [ ] Approve the exact core, conditional and supplementary NSE report inventory in `NSE_DATA_CATALOG.md`.
- [ ] Approve the normalized option-contract field contract and source-unit audit requirement.
- [ ] Approve expiry-specific, CE/PE-separated calculation.
- [ ] Approve full-chain coverage and prohibit ATM-only/fixed-strike discovery.
- [ ] Approve FSF component definitions and candidate weights in `ANALYTICAL_ENGINE_SPEC.md`.
- [ ] Approve PPF component definitions and candidate weights in `ANALYTICAL_ENGINE_SPEC.md`.
- [ ] Approve that the initial 60:40 FSF/PPF combination is a baseline candidate, not an empirically proven winner.
- [ ] Approve that all score inputs are normalized within comparable expiry/side/session groups and that missing inputs are flagged, not fabricated.
- [ ] Approve the option repricing/residual assumptions, rate/carry source policy and non-computable conditions.
- [ ] Approve the volatility/proximity candidate definitions and the test grid for expected-move scaling.
- [ ] Approve the candidate zone-construction, width, separation, proximity and ranking rules.
- [ ] Approve the exact definitions of next-session touch, close-hold, close-break, no-touch and ambiguous daily outcomes.
- [ ] Approve EOD-only limitations and prohibit claims of intraday rejection/order flow without intraday data.
- [ ] Approve model-selection metrics, chronological splits, baseline comparisons and minimum reporting requirements.
- [ ] Approve the full report catalogue in `BACKTEST_AND_REPORT_CATALOG.md`.
- [ ] Approve the phase checklists and universal closeout procedure.
- [ ] Record every unresolved assumption explicitly; no unresolved assumption may be silently converted into a production formula.

**Deliverables:** Approved analytical specification, NSE data catalogue, report catalogue, traceability matrix and signed-off baseline.

---

## Phase 2 — Mobile PWA foundation and interface shell

**Status:** NOT_STARTED  
**Objective:** Deliver an installable, usable mobile application shell.

### Checklist
- [ ] Create the React + Vite application in the supplied repository.
- [ ] Implement a responsive mobile-first layout for the owner's phone.
- [ ] Add the web app manifest with application name, short name, theme, background, display mode and icons.
- [ ] Add a service worker that caches application assets only.
- [ ] Ensure the service worker never caches imported NSE reports, normalized market data or analysis results.
- [ ] Configure HTTPS hosting on a Render Static Site using the approved free tier.
- [ ] Configure SPA route fallback for direct navigation and refresh.
- [ ] Implement the approved navigation: Home, Analysis Setup, NSE Data, Footprints, S/R Levels, Backtesting, Model Manager and Settings.
- [ ] Display clear states for loading, empty data, validation errors, unsupported browser features and offline status.
- [ ] Add install guidance for the supported mobile browser.
- [ ] Verify installed standalone mode and browser mode.
- [ ] Verify the PWA reopens after its application assets have been cached.
- [ ] Verify no login, API server or database is required.
- [ ] Verify the UI contains no live-price claims, broker links or order-execution controls.
- [ ] Verify initial screen works with no market data imported.
- [ ] Record mobile browser/device versions used for acceptance.

**Deliverables:** Installable PWA shell, Render static deployment configuration, mobile test report.

---

## Phase 3 — Phone-local storage, privacy and deletion

**Status:** NOT_STARTED  
**Objective:** Keep all market data and analytical state under the user's local browser storage.

### Checklist
- [ ] Implement a versioned IndexedDB database and migration mechanism.
- [ ] Define separate stores for source-file Blobs, source manifests, normalized index rows, normalized option rows, analysis runs, backtest runs, model configurations and report summaries.
- [ ] Store raw imported reports as immutable Blobs with metadata and SHA-256.
- [ ] Request persistent browser storage where supported and display whether the request was granted.
- [ ] Display storage usage/quota estimates where supported.
- [ ] Handle quota errors without corrupting existing records.
- [ ] Use bounded/chunked reads and writes for large files.
- [ ] Provide export/backup of selected local data with a clear warning that backup files leave browser-managed storage when the user saves them.
- [ ] Provide deletion of an individual source report.
- [ ] Provide deletion of selected sessions and all dependent derived records.
- [ ] Provide deletion of an individual analysis/backtest run.
- [ ] Provide a clearly confirmed “Clear all application market data” operation.
- [ ] Ensure deletion removes relevant Blobs, normalized rows, results and dependent indexes.
- [ ] Ensure deleting raw files alone does not silently delete normalized history.
- [ ] Provide a local deletion receipt with counts and timestamp; explain that a full clear also deletes its local receipt unless exported first.
- [ ] Explain that the PWA cannot automatically delete the original copy in the phone's Downloads folder.
- [ ] Audit all network requests and confirm no user data, reports, records, scores or results are transmitted.
- [ ] Confirm the service worker cache contains app assets only.
- [ ] Confirm no analytics/telemetry or third-party script receives market data.
- [ ] Test browser restart, offline reopen, quota exhaustion and storage migration.

**Deliverables:** IndexedDB schema, storage manager, export/deletion controls, local-data privacy test report.

---

## Phase 4 — Official NSE report importer and file validation

**Status:** NOT_STARTED  
**Objective:** Import official NSE reports manually and reject invalid or incomplete data before analysis.

### Checklist
- [ ] Implement phone file-picker import for ZIP, GZ, CSV and other explicitly approved report formats.
- [ ] Implement ZIP/GZIP magic-byte and decompression validation.
- [ ] Detect HTML pages, login pages, error pages and non-report content renamed as ZIP/CSV.
- [ ] Validate archive member names and prevent path traversal.
- [ ] Read CSV headers without changing the original file.
- [ ] Maintain versioned header mappings for the audited UDiFF schema.
- [ ] Validate report type, exchange/segment, business/trade date and filename/date agreement.
- [ ] Validate required columns, data types, date formats and numeric formats.
- [ ] Detect duplicate records, duplicate contract identifiers and conflicting files for the same source/date.
- [ ] Validate minimum row/contract coverage against the selected report type and date.
- [ ] Detect missing, malformed, non-finite and negative numeric values where invalid.
- [ ] Validate OHLC consistency and option premium price rules.
- [ ] Record native OI and volume units; do not assume they are interchangeable.
- [ ] Validate OI, change in OI, volume and lot-size conventions using the official report specification and contract file.
- [ ] Preserve zero-volume records without inventing OHLC values.
- [ ] Compute SHA-256 and byte size for every imported source file.
- [ ] Show a per-file validation status: valid, warning, rejected or not applicable.
- [ ] Generate the Data Import Validation Report defined in `BACKTEST_AND_REPORT_CATALOG.md`.
- [ ] Keep rejected files available for inspection until the user deletes them.
- [ ] Prevent rejected or warning-blocked data from being used by the analytical engine.
- [ ] Test valid, malformed, truncated, duplicate, wrong-date, wrong-schema and HTML-error fixtures.
- [ ] Confirm all processing remains on the phone.

**Deliverables:** Local importer, schema registry, source manifest, validation report and synthetic test suite.

---

## Phase 5 — Analysis-date, trading-session and expiry resolver

**Status:** NOT_STARTED  
**Objective:** Validate the user's EOD date and select the correct eligible NIFTY expiry.

### Checklist
- [ ] Provide a user-selectable EOD analysis date.
- [ ] Reject future dates.
- [ ] Reject weekends.
- [ ] Validate exchange holidays using a versioned official NSE calendar.
- [ ] Accept a special session only when official EOD source reports confirm it and the calendar marks it correctly.
- [ ] Require the selected date's core reports to pass validation.
- [ ] Resolve exactly ten completed analysis observations ending on the selected date.
- [ ] Resolve the earlier baseline observation for first-window change calculations when available.
- [ ] Display every included session date and any missing date.
- [ ] Do not forward-fill or replace missing sessions.
- [ ] Read the actual NIFTY contract universe from the selected-date MII contract file or explicitly documented validated fallback.
- [ ] Filter to NIFTY index options and valid CE/PE contracts using audited instrument identifiers and fields.
- [ ] Derive eligible expiry dates from actual contract data; do not hardcode a weekday.
- [ ] Default to the nearest expiry strictly after the analysis date that is present and eligible in the validated data.
- [ ] Allow a manual override only from the available validated expiry list.
- [ ] Display auto/manual selection mode and why the expiry was selected.
- [ ] Display per-session contract and CE/PE coverage for the selected expiry.
- [ ] Mark contracts that were not listed or not available in earlier sessions as unavailable; do not fabricate records.
- [ ] When analysis date changes, reset the expiry to the new nearest eligible expiry.
- [ ] When expiry changes, preserve the date/window and reload only the relevant contract set.
- [ ] Generate the Session Coverage and Expiry/Contract Coverage reports.
- [ ] Test expiry holidays, weekly/monthly dates, newly introduced contracts, expiry changes, missing contract files and historical selections.

**Deliverables:** Date validator, trading calendar, expiry resolver and coverage reports.

---

## Phase 6 — Normalized historical data and quality audit

**Status:** NOT_STARTED  
**Objective:** Convert verified source files into consistent local analytical records.

### Checklist
- [ ] Normalize NIFTY 50 OHLC using the official historical index report.
- [ ] Normalize India VIX OHLC using the official historical VIX report.
- [ ] Normalize NIFTY option CE/PE contracts from UDiFF.
- [ ] Normalize expiry, strike, option type, underlying, trade date and contract identifiers.
- [ ] Use the contract master to validate contract identity, lot size and actual expiry details.
- [ ] Preserve source values and source units alongside normalized values.
- [ ] Reconcile option underlying close with the official NIFTY 50 close within an approved tolerance.
- [ ] Reconcile UDiFF and MII contract identifiers and expiry/strike/option type.
- [ ] Preserve original close, settlement price, previous close, volume, OI and change in OI as separate fields.
- [ ] Do not replace close with settlement price or vice versa.
- [ ] Retain zero-volume records with explicit liquidity flags.
- [ ] Exclude invalid or stale premium observations from repricing without deleting the source row.
- [ ] Validate ten analysis sessions plus baseline dependency.
- [ ] Record source file hash and row provenance for every normalized record.
- [ ] Implement deterministic, idempotent local normalization.
- [ ] Reject conflicting normalized records instead of silently overwriting them.
- [ ] Generate the Normalized Data Quality and Contract Reconciliation reports.
- [ ] Test multiple expiries, all available strikes, both option types, zero-volume contracts, missing sessions and conflicting sources.
- [ ] Verify that normalized records remain on the phone.

**Deliverables:** Versioned normalized schema, reconciliation engine, quality report and local history store.

---

## Phase 7 — Fresh Seller Footprint Engine (FSF)

**Status:** NOT_STARTED  
**Objective:** Identify new contract-level positioning whose EOD behaviour is consistent with option writing.

### Checklist
- [ ] Implement per-contract OI change from verified consecutive sessions.
- [ ] Handle zero/invalid previous OI denominators without creating infinite percentage changes.
- [ ] Normalize fresh OI build-up within comparable expiry, option type and session groups.
- [ ] Identify positive build-up, unwinding and inconclusive OI changes separately.
- [ ] Derive previous-session implied volatility from valid option close and approved pricing inputs.
- [ ] Derive current-session implied volatility where the option price supports a valid solution.
- [ ] Calculate option Greeks using the approved pricing model and versioned inputs.
- [ ] Reprice the previous implied volatility using current underlying, current time-to-expiry and approved carry/rate assumptions.
- [ ] Calculate the premium pricing residual and preserve its sign and units.
- [ ] Separate effects due to spot movement, time decay and volatility change as far as the approved model permits.
- [ ] Mark residual as non-computable for stale, zero, illiquid, invalid or non-convergent contracts.
- [ ] Calculate volume relative to a comparable rolling baseline; report the number of observations used.
- [ ] Treat volume as activity/liquidity confirmation, never as directional proof.
- [ ] Calculate recent multi-session consistency over the approved recent-session window.
- [ ] Apply the approved candidate FSF component weights and normalization.
- [ ] Prevent volume alone or OI alone from producing a high writing-consistent classification.
- [ ] Produce separate Call-side and Put-side FSF outputs.
- [ ] Preserve component scores, raw measurements, coverage and exclusion reasons.
- [ ] Generate the FSF Diagnostic Report.
- [ ] Validate calculations with hand-calculated synthetic cases and independent test fixtures.
- [ ] Verify that output labels remain probabilistic/inferential, not confirmed seller identity.

**Deliverables:** FSF engine, component-level diagnostics, tests and methodology version.

---

## Phase 8 — Persistent Positioning Footprint Engine (PPF)

**Status:** NOT_STARTED  
**Objective:** Identify persistent open-interest concentrations without asserting that OI belongs to sellers.

### Checklist
- [ ] Calculate current OI concentration within each selected expiry and CE/PE side.
- [ ] Calculate cross-strike relative rank/percentile using the full available chain.
- [ ] Calculate the number of sessions with material OI concentration.
- [ ] Calculate persistence of rank/concentration across the ten-session window.
- [ ] Calculate position retention and latest-session change/unwinding.
- [ ] Distinguish new positions from retained existing OI.
- [ ] Apply liquidity and contract-coverage quality flags.
- [ ] Handle contracts first listed partway through the ten-session window.
- [ ] Do not forward-fill absent contracts.
- [ ] Apply the approved candidate PPF component weights and normalization.
- [ ] Produce separate Call-side and Put-side PPF outputs.
- [ ] Keep expiry-specific PPF results separate.
- [ ] Include current OI, prior OI, changes, persistence count and retention inputs in diagnostics.
- [ ] Generate the PPF Diagnostic Report.
- [ ] Validate known synthetic build-up, stable OI, unwinding and newly listed contract cases.
- [ ] Ensure the PPF label says persistent positioning/concentration, not confirmed seller exposure.

**Deliverables:** PPF engine, component diagnostics, tests and methodology version.

---

## Phase 9 — Combined ranking and narrow S1/S2/R1/R2 zone engine

**Status:** NOT_STARTED  
**Objective:** Convert independent FSF and PPF evidence into four nearby, narrow and auditable candidate zones.

### Checklist
- [ ] Combine FSF and PPF only after independent scores and validity flags are available.
- [ ] Apply the approved baseline combined weights; keep weights configurable and versioned.
- [ ] Compare multiple FSF/PPF weight candidates during backtesting.
- [ ] Keep CE and PE scores separate until the documented ranking logic.
- [ ] Keep each expiry separate; never sum weekly and monthly OI.
- [ ] Analyse every available strike in the selected expiry before candidate selection.
- [ ] Use previous NIFTY close as the proximity reference.
- [ ] Calculate the agreed volatility/expected-move context from verified India VIX data.
- [ ] Test the agreed VIX annualization/day-count conventions and proximity multipliers.
- [ ] Apply a versioned, backtested maximum search distance; disclose candidates outside it.
- [ ] Apply a maximum zone-width constraint no wider than the approved initial strike-interval rule.
- [ ] Group only adjacent, eligible strikes of the same expiry and option side.
- [ ] Do not bridge low-score, missing, illiquid or invalid strike gaps.
- [ ] Keep each zone entirely on its intended side of the previous close.
- [ ] Require a minimum combined evidence threshold.
- [ ] Require minimum FSF/PPF component coverage; report any degraded score.
- [ ] Select S1 as the nearest qualifying Put-side zone below close.
- [ ] Select S2 as the next distinct qualifying Put-side zone below S1.
- [ ] Select R1 as the nearest qualifying Call-side zone above close.
- [ ] Select R2 as the next distinct qualifying Call-side zone above R1.
- [ ] If no qualifying zone exists, report unavailable; do not force a level.
- [ ] Record zone lower/upper bounds, constituent strikes, selected expiry, FSF, PPF, combined score, distance, expected-move units and width.
- [ ] Record all excluded candidates with reason codes.
- [ ] Distinguish evidence score from probability of success; do not display a success probability without calibrated validation.
- [ ] Generate the Zone Derivation and Ranking Report.
- [ ] Test narrow/wide cluster, same-side, cross-close, adjacent gaps, insufficient scores and missing-signal cases.

**Deliverables:** Combined ranking engine, zone engine, exclusion audit and S/R derivation report.

---

## Phase 10 — Historical backtesting engine

**Status:** NOT_STARTED  
**Objective:** Measure the methodology on historical dates without look-ahead or fabricated data.

### Checklist
- [ ] Support local import of a longer verified historical archive than the ten-session analysis window.
- [ ] Keep backtesting data entirely on the phone.
- [ ] Use a deterministic backtest run ID and configuration snapshot.
- [ ] Generate each historical signal using only reports available on or before that historical analysis date.
- [ ] For each simulated date, use the ten-session window including that date and the required earlier calculation baseline.
- [ ] Resolve expiry using contract data available as of the simulated analysis date.
- [ ] Use the next actual exchange session as the target outcome session.
- [ ] Do not use future data to select strikes, expiries, thresholds, weights or zones.
- [ ] Keep train, validation and final test periods strictly chronological.
- [ ] Preserve an untouched final holdout period.
- [ ] Implement walk-forward evaluation where sample size permits.
- [ ] Compare against a simple maximum-OI/nearest-OI baseline and any approved transparent benchmark.
- [ ] Define zone touch using the target session's OHLC range intersection.
- [ ] Define support close-hold proxy: target close finishes above the support zone's upper boundary.
- [ ] Define resistance close-hold proxy: target close finishes below the resistance zone's lower boundary.
- [ ] Define support close-break proxy: target close finishes below the support zone's lower boundary.
- [ ] Define resistance close-break proxy: target close finishes above the resistance zone's upper boundary.
- [ ] Define close-inside-zone and missing-data outcomes as ambiguous/unclassified.
- [ ] Mark daily OHLC touch order as unknown when multiple zones are inside the same day's range.
- [ ] Do not claim intraday rejection or first-touch ordering from daily OHLC.
- [ ] Calculate S/R coverage, touch rate, close-hold proxy, close-break rate, no-touch rate and ambiguous rate.
- [ ] Calculate average/median zone width, distance from previous close and distance in expected-move units.
- [ ] Report sample counts and denominators for every metric.
- [ ] Break results down by expiry, CE/PE side, volatility regime and date period.
- [ ] Include failed/missing predictions in coverage calculations; do not remove them to inflate results.
- [ ] Run memory-bounded, cancellable batches in a Web Worker.
- [ ] Support resume/retry without duplicating or corrupting a run.
- [ ] Generate the Backtest Results and Daily Outcome reports.
- [ ] Validate with synthetic chronological data designed to expose look-ahead leakage.

**Deliverables:** Local backtest runner, event-label definitions, benchmark results and reproducible run records.

---

## Phase 11 — Model comparison, selection and model card

**Status:** NOT_STARTED  
**Objective:** Select a robust candidate using out-of-sample evidence, not the highest in-sample score.

### Checklist
- [ ] Define and freeze the candidate model/parameter grid before inspecting final holdout results.
- [ ] Compare FSF/PPF weight candidates, including the initial 60:40 baseline.
- [ ] Compare 5-, 10- and 20-session windows where the dataset supports them.
- [ ] Compare approved premium residual, volume, persistence and proximity thresholds.
- [ ] Compare approved maximum zone widths and score thresholds.
- [ ] Use validation data to select a candidate.
- [ ] Evaluate the selected candidate exactly once on the untouched holdout or follow a predeclared walk-forward protocol.
- [ ] Compare against the approved simple baseline.
- [ ] Report coverage, touch, close-hold proxy, close-break, no-touch and ambiguous outcomes.
- [ ] Report zone width and proximity, not accuracy alone.
- [ ] Report sample size, missingness and excluded observations.
- [ ] Test stability across market-volatility regimes and sub-periods.
- [ ] Identify overfitting, parameter sensitivity and unstable results.
- [ ] Do not call a model “best” when differences are statistically/operationally inconclusive.
- [ ] Create a versioned Model Card with formulas, parameters, data period, splits, metrics and limitations.
- [ ] Store the selected configuration and non-market-data summary locally and allow user export.
- [ ] Obtain explicit owner approval before making any candidate the default.
- [ ] Preserve the prior approved model configuration for rollback.
- [ ] Generate the Model Comparison and Model Approval reports.

**Deliverables:** Model comparison, approved model card, selected configuration and rollback record.

---

## Phase 12 — Final dashboard and user reports

**Status:** NOT_STARTED  
**Objective:** Present outputs in a clear, explainable mobile interface.

### Checklist
- [ ] Display analysis date, target session and selected expiry.
- [ ] Display automatic/manual expiry selection mode.
- [ ] Display data-source and ten-session coverage status.
- [ ] Display previous NIFTY close and India VIX reference.
- [ ] Display FSF and PPF separately for each relevant Call/Put strike.
- [ ] Display S1, S2, R1 and R2 with lower/upper bounds.
- [ ] Display unavailable levels explicitly.
- [ ] Display zone width, distance from close and expected-move distance.
- [ ] Display expiry and constituent strike(s) for each zone.
- [ ] Display FSF, PPF and combined evidence scores without representing them as success probabilities.
- [ ] Display confidence/data-quality labels with the exact reasons.
- [ ] Provide “Why this zone?” explanation with key source measurements.
- [ ] Provide excluded-candidate explanations.
- [ ] Provide links to local import, session coverage, expiry and diagnostic reports.
- [ ] Provide export of analysis summaries without automatically uploading data.
- [ ] Provide clear disclaimer that EOD-derived levels are estimates, not intraday order-flow observations or guaranteed trading levels.
- [ ] Verify phone-sized screens, accessibility, readable numeric formatting and error states.
- [ ] Verify that results remain local and no market data is sent to the host.

**Deliverables:** Mobile dashboard, zone cards, diagnostic views and local report export.

---

## Phase 13 — Full quality, privacy, performance and recovery testing

**Status:** NOT_STARTED  
**Objective:** Verify the complete product on the user's phone before release.

### Checklist
- [ ] Run all unit tests for date, calendar and expiry resolution.
- [ ] Run all importer, schema, checksum and archive security tests.
- [ ] Run all normalization and source-reconciliation tests.
- [ ] Run all FSF component and classification tests.
- [ ] Run all PPF concentration and persistence tests.
- [ ] Run all combined ranking and zone-width tests.
- [ ] Run all backtest and leakage tests.
- [ ] Run complete end-to-end tests with synthetic archives.
- [ ] Run a controlled end-to-end test with verified official NSE reports imported by the user.
- [ ] Reconcile selected test contracts manually against the source rows.
- [ ] Reconcile selected index closes to the official NIFTY 50 data.
- [ ] Test no-report, one-report-missing and one-session-missing conditions.
- [ ] Test wrong date, wrong expiry, duplicate file and schema-version change.
- [ ] Test low storage, quota failure and large ZIP handling.
- [ ] Test interrupted import and interrupted backtest recovery.
- [ ] Test browser restart and PWA offline reopen.
- [ ] Test individual deletion, session deletion and clear-all deletion.
- [ ] Verify deletion removes every dependent local data object.
- [ ] Verify raw reports, normalized data and backtest datasets never appear in network requests.
- [ ] Verify application cache contains static assets only.
- [ ] Verify no credentials, market data or personal data are in repository commits/build logs.
- [ ] Measure memory and execution time on the owner's actual phone.
- [ ] Set an evidence-based supported maximum archive/backtest size.
- [ ] Verify exports/imports and recovery from a user-created backup.
- [ ] Review all disclaimers and seller-inference terminology.
- [ ] Complete the security/privacy and performance reports.
- [ ] Resolve all release-blocking defects.

**Deliverables:** Complete QA report, phone performance report, privacy/network audit and release-candidate evidence.

---

## Phase 14 — Render deployment, release and user handover

**Status:** NOT_STARTED  
**Objective:** Publish the validated static PWA and hand over a phone-only operating workflow.

### Checklist
- [ ] Confirm the owner-approved commit is on the release branch.
- [ ] Confirm all required phase closeout records are completed.
- [ ] Confirm no unresolved release-blocking defects remain.
- [ ] Confirm Render Static Site is the selected free-tier service.
- [ ] Confirm the correct repository and approved branch are connected to Render.
- [ ] Confirm the build command matches the repository structure.
- [ ] Confirm the publish directory is correct.
- [ ] Confirm SPA route fallback and HTTPS work.
- [ ] Confirm the PWA manifest, icons and service worker are served correctly.
- [ ] Confirm Render hosts static application assets only.
- [ ] Confirm no API server, hosted database, object storage or paid service is deployed.
- [ ] Confirm Render/GitHub receive no imported NSE data or derived market records.
- [ ] Confirm current free-tier quotas and billing safeguards before release.
- [ ] Install the deployed PWA on the owner's phone.
- [ ] Verify normal and offline reopening.
- [ ] Verify import, analysis, reports and deletion on the deployed build.
- [ ] Provide a non-technical user guide with screenshots and exact steps.
- [ ] Provide a data-source download guide with official NSE links.
- [ ] Provide a model limitations and interpretation guide.
- [ ] Provide backup, restore and deletion instructions.
- [ ] Record release version, commit, deployment URL and deployment evidence.
- [ ] Obtain explicit owner release approval.

**Deliverables:** Deployed PWA, release record, user guide and final project handover.

---

## 5. Universal phase closeout checklist

This checklist is mandatory for every phase and is completed in addition to that phase's specific checklist.

- [ ] Every phase-specific checkbox has been reviewed.
- [ ] Every checked item has a verifiable evidence link or test record.
- [ ] Every failed or incomplete item remains unchecked.
- [ ] All required automated tests for the phase have passed.
- [ ] All required manual/mobile tests for the phase have passed.
- [ ] No known release-blocking defect is hidden or omitted.
- [ ] No unapproved requirement, formula, source or scope change was introduced.
- [ ] No raw NSE report or user market data was committed or uploaded.
- [ ] Documentation and README links are current.
- [ ] Phase closeout report is complete using the standard template.
- [ ] Closeout report lists unfinished items and blockers, or explicitly states none.
- [ ] Pull request contains only the approved phase scope.
- [ ] Project owner has reviewed and approved the phase.
- [ ] Approved pull request has been merged into `main`.
- [ ] Master roadmap status, completion date, merge commit and report link have been updated.

**Completion rule:** The phase may be marked `COMPLETED` only when every applicable item above is checked and the evidence is present. If any item is unchecked, the phase stays open.

## 6. Mandatory project reports and where they live

The report definitions and required fields are fixed in [BACKTEST_AND_REPORT_CATALOG.md](BACKTEST_AND_REPORT_CATALOG.md).

### Reports generated locally by the application
- Data Import Validation Report
- Trading Session Coverage Report
- Expiry and Contract Coverage Report
- Normalized Data Quality and Reconciliation Report
- FSF Diagnostic Report
- PPF Diagnostic Report
- Combined Candidate Ranking Report
- S1/S2/R1/R2 Zone Derivation Report
- Next-Session Outcome Report
- Backtest Results and Model Comparison Report
- Model Card and Model Approval Record
- Local Data Deletion Receipt

These reports and all market-specific values remain in IndexedDB or a user-exported file. They are not committed to GitHub.

### Project control records stored in GitHub
- Master Roadmap and Phase Acceptance Checklists
- NSE Data Catalogue
- Analytical Engine Specification
- Backtest and Report Catalogue
- Traceability Matrix
- One Phase Closeout Report per phase
- Approved change records and defect log (without market-data payloads)

## 7. Change request and defect handling

Every defect discovered during development must be linked to an existing phase and checklist item wherever possible. The defect record must include:

- ID and severity.
- Phase and checklist item.
- Expected behaviour.
- Actual behaviour.
- Reproduction steps using synthetic data where possible.
- Root cause.
- Fix commit/PR.
- Regression test.
- Verification evidence.

A genuinely new requirement must use an owner-approved change request. The request must include the affected documents, checklists, phases, tests and reports. No developer may add a new checklist type, report category, scoring feature or data source without approval.

## 8. Project-wide release blockers

The project cannot be declared complete or ready for use if any of the following remains true:

- The application uploads user market data off the phone.
- A core report is missing, unverified or silently substituted.
- OI/volume units are assumed rather than audited.
- Expiry or historical-session selection uses hardcoded guesses.
- Weekly and monthly expiry OI are combined.
- Any formula uses future data during historical simulation.
- A score is labelled as confirmed seller identity.
- A zone is widened or fabricated merely to force S1/S2/R1/R2.
- Intraday rejection or touch order is claimed from daily OHLC alone.
- Model selection is based only on in-sample hit rate.
- The user's local delete operation leaves dependent market data behind.
- A phase is marked completed without all required evidence and owner approval.

## 9. Roadmap history

| Version | Date | Change | Approval |
|---|---|---|---|
| 1.0 | 30-Nov-2026 | Initial complete phase roadmap and fixed acceptance checklist baseline | Pending owner approval |

---

**End of master roadmap.** All project work must trace back to a phase checklist, analytical requirement, data contract or approved change record in this roadmap pack.
