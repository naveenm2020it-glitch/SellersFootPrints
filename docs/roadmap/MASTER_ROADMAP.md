# SellersFootPrints — Master Roadmap and Phase Acceptance Checklists

**Document version:** 3.4  
**Baseline date:** 30 November 2026  
**Repository:** https://github.com/naveenm2020it-glitch/SellersFootPrints  
**Default branch:** `main`  
**Roadmap branch:** `main`  
**Product:** NIFTY Seller Footprints — EOD-derived next-session intraday reference levels  
**Status:** Owner-approved controlled baseline — implementation remains gated by phase acceptance and PR review

---

## 1. Product objective

Build a free-first, mobile-first Progressive Web App (PWA) that uses verified official NSE end-of-day (EOD) reports to estimate fresh and persistent option-positioning footprints and derive evidence-backed, narrow NIFTY support and resistance zones after the selected session closes, for use as reference levels during the next eligible trading session.

The intended output is:

- S1 and S2: two nearest qualifying Put-side support zones below the selected session's NIFTY 50 close.
- R1 and R2: two nearest qualifying Call-side resistance zones above that close.
- Separate Fresh Seller Footprint (FSF) and Persistent Positioning Footprint (PPF) evidence.
- Expiry-specific calculations, data coverage, quality flags, zone-width measurements and an explanation for every selected or unavailable level.
- Historical validation reports that measure what the EOD data can genuinely establish.
- Levels are calculated from the completed prior-session EOD data and are intended for intraday reference during the next eligible session; they are not live intraday signals and do not refresh from live OI or order flow.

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
- The owner-approved daily operational analysis window is 10 completed trading-session observations: the selected EOD analysis date plus the nine previous valid NSE F&O/index sessions. One immediately preceding valid NSE F&O/index session is the separate calculation baseline for the oldest observation; it is additional to, and not counted among, the ten observations. The intended source window therefore contains 11 sessions. If baseline data is missing or invalid, do not invent or forward-fill it; mark only the baseline-dependent features for the oldest observation non-computable and disclose the limitation. The earlier 22-session (17 + 4 + 1) split is not the selected routine daily signal window. Any later change requires an owner-approved, versioned change record.
- Backtests must use a longer, locally imported history and strictly time-ordered evaluation. Ten sessions are not a sufficient model-validation sample.
- Analyse the full available NIFTY option chain for the selected expiry; do not limit discovery to ATM or a fixed number of strikes.
- Keep CE and PE separate, and keep every expiry separate until the explicitly documented ranking step.
- The user can select an EOD analysis date, receives a validated nearest eligible expiry automatically, and can manually select another expiry actually present in validated local data.
- A missing or weak level remains unavailable. The application must never force four levels.
- The first release generates prior-EOD-derived reference levels for use during the next session. No live-market feed, live OI refresh, live intraday seller detection, intraday order-flow claim, broker integration, order placement, automated trading, alerts or P&L strategy is in scope.
- EOD data can test whether the next session's daily range intersects a level and where that session closes relative to it. Daily OHLC cannot establish intraday touch sequence, first-touch order, true intraday rejection or live seller activity. The app must disclose these limitations and describe levels only as next-session reference zones.
- Work on a branch and propose changes through a pull request. Do not merge, deploy, change repository visibility or approve a winning model without the owner's explicit approval.

## 3. Phase status and completion rules

### Stable checklist identifiers

Every checkbox has a visible stable ID at the start of its line. Phase-specific items use `P00-01`, `P00-02`, ... `P14-xx`, numbered top-to-bottom within each phase. Universal closeout items use `U-01`, `U-02`, etc. The [Traceability Matrix](TRACEABILITY_MATRIX.md) uses these identifiers. Do not reorder or change the meaning of a checklist item without an owner-approved, versioned change record. The closeout report must record every ID and its evidence.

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

### Mandatory phase-start assumption review

Before starting work on **every** new phase, review the [Unresolved Assumptions Register](UNRESOLVED_ASSUMPTIONS_REGISTER.md):

1. Filter the register for DEFERRED, IN_REVIEW or BLOCKED items whose resolution phase includes the phase being started or a prerequisite phase.
2. List the matching IDs, the evidence needed and whether each item blocks planned work. Do not ask the owner to re-decide already approved items.
3. Resolve an item only after the relevant source audit, testing or chronological validation is available; present the evidence, alternatives and recommendation for owner approval.
4. Until explicitly resolved, keep the item open and do not silently choose a production formula, threshold, fallback or default. Where the unresolved item is mandatory for a calculation, keep that calculation unavailable.
5. Carry every still-open item into the next applicable phase review and record any decision in the register and affected specification/traceability documents.

**Standard phase-start instruction:** “Start Phase N. Check the Unresolved Assumptions Register and list the pending items relevant to this phase.” The assistant must perform this review against the repository register whenever a new phase is started.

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

**Status:** COMPLETED — 30 November 2026  
**Completion PR:** [#2](https://github.com/naveenm2020it-glitch/SellersFootPrints/pull/2)  
**Merge commit:** [`04dca5b647983c3389457477d5d16ac8d67a5028`](https://github.com/naveenm2020it-glitch/SellersFootPrints/commit/04dca5b647983c3389457477d5d16ac8d67a5028)  
**Closeout report:** [Phase 0 verification report](../phase-reports/PHASE-0-CLOSEOUT.md)  
**Objective:** Establish a controlled, reproducible project in the supplied repository.


**Owner approval recorded — 30 November 2026 (P01-16):** The owner approved the baseline zone-construction and level-selection rules. Assess the entire valid selected-expiry chain before applying the P01-15 proximity search radius; eligibility is limited to validated contracts with sufficient FSF/PPF component coverage and the applicable evidence/liquidity requirements. Keep PE and CE calculations separate: PE candidates below the previous NIFTY close are support-only, and CE candidates above it are resistance-only. Group only adjacent listed strikes within the same expiry and option side; never bridge a missing, invalid, illiquid or below-threshold strike. The initial maximum zone width is no wider than one observed adjacent strike interval and may be tightened after testing, but not widened to force a level. A single-strike zone uses half-step boundaries at the midpoints to the nearest listed strike on either side; do not extrapolate at a chain edge, and reject a band that exceeds the width cap. Multi-strike zone bounds use the outer qualifying constituent strikes and remain subject to the same width cap. A zone must not cross the previous close: clip a crossing boundary at the close and record CLOSE_BOUNDARY_CLIPPED; reject the zone if clipping leaves no positive width. S1/R1 are the nearest qualifying support/resistance zones; S2/R2 are the next distinct zones farther from the close. Equal-distance ties are resolved by higher combined score, then higher data quality, then narrower width. Never force an unavailable level; retain constituent strikes, scores, exclusions and reasons. Each output records its boundaries, selected expiry and selection mode, side, scores, confidence/data-quality reasons, distance, width, coverage and methodology version. The P01-15 formula/multiplier grid remains a comparison set; P01-16 selects no winner. Numeric evidence/liquidity thresholds and confidence cutoffs are not fixed by this approval and must be calibrated, versioned and frozen before holdout evaluation. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-17):** The owner approved the next-valid-session daily OHLC outcome rules for each predicted zone independently. A touch occurs when target-session High is greater than or equal to the zone lower boundary and Low is less than or equal to the zone upper boundary; equality counts as an intersection. For PE support, a non-intersecting range entirely above the zone is `NO_TOUCH`, while a range entirely below the zone is separately `GAP_THROUGH_SUPPORT`. For CE resistance, a non-intersecting range entirely below the zone is `NO_TOUCH`, while a range entirely above the zone is separately `GAP_THROUGH_RESISTANCE`. After a touch, support close above the zone upper boundary is `TOUCH_CLOSE_HOLD_PROXY`, support close below the lower boundary is `TOUCH_CLOSE_BREAK_PROXY`; resistance close below the lower boundary is `TOUCH_CLOSE_HOLD_PROXY`, and resistance close above the upper boundary is `TOUCH_CLOSE_BREAK_PROXY`. A close within or exactly on either zone boundary is `TOUCH_CLOSE_INSIDE`. Missing, mismatched, malformed or inconsistent target OHLC/zone data is `AMBIGUOUS_MISSING_OR_INVALID`, with a reason; it is never counted as no-touch. Evaluate S1/S2/R1/R2 independently. If multiple zones intersect the same daily range, touch order is `UNKNOWN` from daily OHLC. These daily labels are measurement proxies only and do not establish intraday touch order, rejection, seller defence or trading success. Report counts, denominators and gap-through separately. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-18):** The owner approved the EOD-only operating boundary as a permanent first-release rule. Levels are calculated only after the selected analysis date's official EOD data is complete and are frozen for the full next valid trading session. The application may display these static prior-EOD levels as reference zones, but it does not ingest or monitor live index/option prices, live OI or intraday order flow; it does not refresh or recalculate levels during the target session and does not provide live seller detection or touch/rejection alerts. A user may compare the fixed levels with a separate external market chart, but the application does not receive that live chart data. Daily OHLC is limited to the P01-17 range-intersection and closing-location proxies; it cannot establish intraday touch sequence, first-touch order, a true rejection path, seller identity/defence or order flow. The interface and exports must state these limits and must not present an EOD estimate as a live signal, guaranteed level or confirmed seller activity. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-19):** The owner approved the model-evaluation and selection protocol. Historical observations must be split chronologically into training, validation and an untouched final holdout; do not random-shuffle dates. Exact date boundaries, proportions and minimum sample/performance thresholds will be defined only after the locally available historical archive has been audited, then documented and frozen before final-holdout results are examined. The FSF+PPF candidate (initial 60:40 weighting), transparent maximum-OI/nearest-OI baseline, PPF-only candidate and FSF-only candidate must be compared on the same dates, selected-expiry conditions, data coverage and P01-17 next-session outcome definitions. Report coverage and valid/expected sample counts; touch and no-touch; favourable/adverse close-side proxies; support and resistance gap-through separately; close-inside and ambiguous outcomes; zone width; distance from previous close and expected-move units; denominators; and stability by historical period and volatility regime. Do not select a model by touch rate alone: account for coverage, adverse outcomes, zone width and stability so wider zones do not appear better merely because they are easier to intersect. Candidate experiments may vary FSF/PPF weights, analysis lookback, premium-residual and volume thresholds, persistence/zone-width thresholds, and all ten P01-15 expected-move/proximity combinations. Five- and twenty-session lookbacks, where data supports them, are experimental alternatives only; the routine operational baseline remains the approved ten-observation window unless separately changed by owner approval. Use training for fitting/tuning and validation for candidate selection; freeze the chosen configuration before a single final evaluation on the untouched holdout. A predeclared chronological walk-forward protocol is an allowed alternative only when its folds and evaluation rules are specified before results are examined and no evaluation fold is reused for tuning. Do not force a winner: where evidence is inconclusive or differences are not meaningful, record `NO_CLEAR_WINNER` and keep candidates experimental. P&L, Sharpe ratio and trading win-rate are out of scope unless a separate trading strategy is explicitly approved. This approval does not approve the remaining Phase 1 items or close Phase 1.

### Checklist
- [x] `P00-01` Confirm repository identity is exactly `naveenm2020it-glitch/SellersFootPrints`.
- [x] `P00-02` Confirm `main` is the base branch and inspect its current contents before each new phase.
- [x] `P00-03` Record the owner-approved project name, objective and fixed constraints in the README. Owner approved the objective and fixed constraints.
- [x] `P00-04` Create the documented folder structure for frontend, public assets, tests, documentation and synthetic fixtures.
- [x] `P00-05` Establish branch and pull-request naming conventions.
- [x] `P00-06` Establish code formatting, linting and test commands.
- [x] `P00-07` Establish frontend dependency and lockfile policy.
- [x] `P00-08` Add a strict `.gitignore` for local market data, raw/processed archives, browser exports, databases, secrets and build output.
- [x] `P00-09` Add a repository data-handling warning stating that real NSE reports and user data must never be committed.
- [x] `P00-10` Configure CI to use synthetic fixtures only.
- [x] `P00-11` Verify the repository has no user NSE reports, personal data, credentials or database dumps.
- [x] `P00-12` Record the exact build/test commands in the README.
- [x] `P00-13` Confirm no paid service, backend or database is provisioned. Owner confirmed no additional external service is needed; repository and connected Render workspace audit found no project-specific backend/database or paid service.

**Deliverables:** README, folder structure, development standards, ignore rules and CI baseline.

---

## Phase 1 — Complete requirements, data contract and methodology approval

**Status:** COMPLETED  
**Objective:** Freeze all analytical definitions and acceptance requirements before implementation.

**Completion record — 30 November 2026:** Phase 1 completed after explicit owner approval of the closeout report and merge of [PR #28](https://github.com/naveenm2020it-glitch/SellersFootPrints/pull/28) into `main`. **Merge commit SHA:** `0822121b0e60204768834a9622e4163f50b96768`. **Closeout evidence:** [PHASE-1-CLOSEOUT.md](../phase-reports/PHASE-1-CLOSEOUT.md). P01-01–P01-22 and applicable U-01–U-15 are closed with evidence. U-04 application automated tests and U-05 manual/mobile tests were approved N/A because Phase 1 introduced no application code, UI or build. This completion records requirements and methodology approval only; it does not claim NSE archive verification, model calibration, backtesting or application implementation are complete. Phase 2 remains NOT_STARTED and must pass its own phase-start gate.

**Owner decision recorded — 30 November 2026:** The product is for previous-session official NSE EOD analysis that generates reference support/resistance levels for use during the next eligible session's intraday observation. The owner approved the 10+1 session structure under P01-03 and P01-04: ten analysis observations (selected completed EOD date D plus the nine previous valid NSE F&O/index sessions), and one immediately preceding valid session as a separate baseline for the oldest analysis observation. The baseline is not counted among the ten. If its report/data is missing or invalid, baseline-dependent features for the oldest observation are non-computable; no imputation or forward-fill is allowed. The 22-session (17 + 4 + 1) split is not the routine daily signal window. This approval does not add live intraday data, live seller detection or intraday order-flow claims.

**Owner approval recorded — 30 November 2026 (P01-01):** The owner explicitly approved the product objective and the fixed constraints presented for review: official NSE EOD-only data; the 10-session analysis window plus one separate earlier baseline; prior-session EOD-derived levels for use during the next eligible session; no live intraday data, live seller detection or intraday recalculation; all market data remains on the phone; no backend, paid data provider or paid infrastructure without approval; full-chain analysis with CE/PE and expiries kept separate; and a longer locally imported archive for backtesting.

**Owner approvals recorded — 30 November 2026 (P01-03 and P01-04):** The owner explicitly approved (P01-03) ten analysis observations consisting of selected completed EOD date D plus the nine previous valid NSE F&O/index sessions, and (P01-04) one immediately preceding valid NSE F&O/index session as a separate baseline for calculations requiring the prior observation. The baseline is additional to, not part of, the ten-observation analysis window. If the baseline report/data is missing or invalid, affected baseline-dependent features for the oldest observation are non-computable; no fabricated, interpolated or forward-filled values are permitted. These approvals do not approve the remaining Phase 1 methodology/data-contract items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-02):** The owner explicitly approved the distinction between writing-consistent inference and confirmed seller identity. Official NSE EOD OI, premium repricing, volume and persistence may support a *writing-consistent activity* inference and evidence ranking, but cannot identify the trader, prove the aggressor/initiating side, or establish confirmed seller ownership. OI increase alone and volume alone are insufficient to classify writing-consistent activity. FSF and PPF are evidence scores/rankings, not confirmed-seller measures, guaranteed support/resistance or calibrated probabilities. This approval does not approve the remaining Phase 1 items or close Phase 1.



**Owner approval recorded — 30 November 2026 (P01-05):** The owner explicitly approved the target-session convention: for analysis date D, the target is the first valid NSE exchange trading session after D. Weekends and exchange holidays are skipped. Reference levels are generated only after D's completed EOD data is available and remain fixed throughout the target session; there is no live OI refresh or intraday recalculation. In backtests, target-session data is used only to evaluate outcomes and never to generate or revise that session's levels. This approval does not approve the remaining Phase 1 items or close Phase 1.



**Owner approval recorded — 30 November 2026 (P01-06):** The owner approved the NSE source inventory and manual download procedure in `NSE_DATA_CATALOG.md`: core inputs are (1) F&O UDiFF Common Bhavcopy Final, (2) date-matched NSE-exclusive F&O-MII contract files where historically available, (3) official NIFTY 50 historical OHLC, (4) official India VIX history for the full volatility-aware mode, and (5) official F&O holiday circulars and special-session notices. Conditional sources are NIFTY 50 dividend-yield history (only if the approved carry model requires it), F&O Daily Settlement Prices and F&O Daily Volatility (diagnostics only after schema/use approval). Participant-wise reports, clearing-member reports, NCL/combined OI reports, market-activity reports and spread-contract files are excluded from routine analysis. Missing files or fields are not reconstructed or substituted; source coverage and historical contract-master availability must be disclosed. This approval does not approve the remaining Phase 1 items or close Phase 1.



**Owner approval recorded — 30 November 2026 (P01-07):** The owner approved the normalized option-contract field policy and seven source-data safeguards: (1) preserve original NSE source values; (2) audit OI, change in OI and traded-volume units independently; (3) use the lot size applicable to the contract date; (4) calculate CE and PE separately; (5) keep each expiry separate; (6) never convert a missing value or missing contract row into zero; and (7) never guess a contract mapping when UDiFF and MII details conflict. This approves the policy only; it does not claim that actual NSE units, field definitions or historical files have already been audited. The real-file/schema/unit audit remains required in the relevant data-validation phase. This approval does not approve the remaining Phase 1 items or close Phase 1.



**Owner approval recorded — 30 November 2026 (P01-08, selected-expiry decision):** The owner approved the selected-expiry output-isolation rule: calculate S1/S2/R1/R2 only from the expiry explicitly selected by the user; do not use OI or other observations from a different expiry to improve, supplement or alter those levels. This was the first of the two decisions that together completed P01-08; the separate CE/PE approval is recorded below.



**Owner approval recorded — 30 November 2026 (P01-08):** The owner also approved the CE/PE calculation separation: calculate PE contracts independently and use PE-side evidence only for support candidates; calculate CE contracts independently and use CE-side evidence only for resistance candidates. Do not mix CE and PE OI, volume or scores in their individual calculations, and retain separate, auditable side-specific results. Together with the previously recorded selected-expiry output-isolation decision, the P01-08 requirement is complete.



**Owner approval recorded — 30 November 2026 (P01-09):** The owner selected Option 2: analyse every valid available strike across the full strike range in the user-selected expiry. Do not restrict initial strike discovery or analysis to ATM, nearby strikes, a fixed number of strikes, or a fixed pre-analysis price-distance band. Apply any separately approved evidence, liquidity or proximity filters only after full-chain coverage has been assessed. Reconcile the listed contract universe with daily UDiFF observations; missing or invalid rows remain disclosed as missing/non-computable and are never fabricated or converted to zero. This completes P01-09; it does not approve the remaining Phase 1 items or close Phase 1.



**Owner approval recorded — 30 November 2026 (P01-10):** The owner approved the four FSF evidence components and their initial candidate weights: Fresh OI build-up (40%), premium repricing residual (30%), relative volume/activity (20%) and recent-session consistency (10%). These weights total 100% and are an experimental baseline candidate only, not a historically validated optimum or a probability of success. Score normalization, missing-component treatment and comparable-group rules remain under P01-13; option-pricing, rate/carry, IV-solver and residual computability assumptions remain under P01-14. Alternative weights must be evaluated during backtesting before any final model selection. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-11):** The owner approved the four PPF components and their initial candidate weights: current OI concentration (40%), ten-session persistence (30%), position retention (20%) and contract activity/liquidity quality (10%). These weights total 100% and are an experimental baseline candidate, not a historically validated optimum, confirmed seller-ownership measure or probability of success. Current concentration is ranked only within the full selected-expiry and option-side chain; persistence uses valid observed sessions and exposes its denominator; retention shows current OI against observed recent levels and flags latest-session unwinding; activity/liquidity qualifies data usability but does not establish trade direction. Missing contract observations are never treated as zero or forward-filled. The detailed PPF diagnostics and labels remain as defined in `ANALYTICAL_ENGINE_SPEC.md`; normalization and missing-component handling remain subject to P01-13. Alternative weights must be compared using chronological backtests before model selection. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-12):** The owner approved the initial combined evidence-score formula as a baseline candidate: `CombinedScore = 0.60 × FSF + 0.40 × PPF`. This is a starting configuration for reproducible comparison, not an empirically proven winner, calibrated probability or confirmation of seller ownership. FSF and PPF must remain separately visible and auditable; store the weights, normalized inputs and methodology version used. Alternative predeclared combinations and FSF-only/PPF-only and transparent OI baselines must be compared on the same samples using chronological backtests before a final model is selected. The missing/invalid-score treatment and permitted component coverage are governed separately by P01-13; do not silently substitute missing scores with zero or renormalize weights. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-13):** The owner approved the score-normalization and missing-data policy: transform component inputs to a documented common 0–100 scale within comparable expiry, option-side and session groups; preserve raw values and expose normalized scores, sample counts, missing-data reasons and normalization version; mark missing/invalid components `NON_COMPUTABLE`, never zero or fabricated; do not automatically increase or redistribute remaining weights; and mark the combined score `INSUFFICIENT_DATA` when either the FSF or PPF aggregate score is invalid. Partial scoring or weight renormalization is prohibited unless a separate minimum-component-coverage rule is explicitly approved by the owner. This approval sets the policy, not a specific statistical normalization formula; the exact method must be documented and versioned before implementation and validation. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-14):** The owner approved the option-premium repricing baseline: European Black–Scholes–Merton (BSM) pricing for NIFTY 50 index options, using official NIFTY 50 EOD close as spot and UDiFF closing premium as the primary observed option price. Previous-session IV is solved from previous-session EOD inputs; the option is then repriced using current spot, current time-to-expiry and current approved rate/carry inputs while holding previous-session IV constant. The residual is actual current close minus this constant-previous-IV theoretical value; current-session IV is also solved and retained as a diagnostic. Use RBI Treasury Bill auction results as the risk-free-rate source (91/182/364-day weighted-average YTM), with an explicitly flagged 91-day proxy for maturities below 91 days, interpolation only between available bracketing tenors within 91–364 days, and no extrapolation beyond 364 days. Use official NIFTY 50 historical dividend yield as an annualized index-level carry proxy; it is not an exact forecast of future constituent dividends. Use calendar time to the contract's verified expiry timestamp, annualized on a 365-day basis. Use a bounded Brent solver with bisection fallback, versioned IV bounds/tolerances/iteration limits and European no-arbitrage checks. Missing/stale rate or dividend inputs, missing prior-session inputs, invalid/stale/zero-volume option prices, no-arbitrage violations, solver failure, unsupported rate tenor and expiry/near-expiry conditions make the residual `NON_COMPUTABLE`; never substitute India VIX, zero or settlement price. Actual historical source coverage/schema, maximum acceptable rate age, near-expiry time threshold and solver numeric bounds/tolerances must be audited, documented and versioned before implementation; these are not claimed to have been validated by this approval. This approval does not approve the remaining Phase 1 items or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-15):** The owner accepted the recommended volatility/proximity approach as a predeclared backtest candidate grid: compare (A) calendar-day annualized-volatility scaling, `EM = S × (IndiaVIX / 100) × sqrt(Δcalendar_days / 365)`, using actual elapsed calendar days from analysis EOD to target-session EOD; and (B) trading-session scaling, `EM = S × (IndiaVIX / 100) × sqrt(N_trading_sessions / 252)`, using the actual number of valid exchange sessions in the forecast horizon. For each method, test search multipliers 0.50, 0.75, 1.00, 1.25 and 1.50, with `SearchRadius = EM × multiplier`. This creates ten predeclared formula/multiplier combinations; none is selected as the final winner by this approval. India VIX must be the validated analysis-date value from the official source, with no forward-fill or fabricated substitute; if missing/invalid, the standard volatility-aware run is blocked under P01-06. Assess the entire valid selected-expiry chain before applying the symmetric proximity band around the previous NIFTY close; PE candidates below close are support-only and CE candidates above close are resistance-only. Compare all combinations using the same chronological backtest dates, selected-expiry rules and data coverage. Expected-move scaling is an approximation, not a guaranteed range, direction signal or calibrated probability. This approval does not approve the remaining Phase 1 items or close Phase 1.


**Owner approval recorded — 30 November 2026 (P01-20):** The owner approved the complete report catalogue, including its shared report-design/privacy rules and all fourteen application reports (RPT-01 through RPT-14), as documented in `BACKTEST_AND_REPORT_CATALOG.md` version 1.5. This approval includes the P01-20 clarifications: (1) RPT-02 permits standard mode only under the current approved baseline; if a mandatory input is missing or invalid, the affected standard analysis/calculation is unavailable. No degraded mode, substitution, zero replacement or forward-fill is permitted; any future degraded mode requires separate explicit owner approval, versioned requirements and tests. (2) RPT-03 requires date-matched historical MII contract availability and disclosure of historical gaps; a current contract master or alternate source must not silently replace missing historical MII data. Any alternate source requires separate explicit owner approval and versioning. Reports remain generated and stored locally; real NSE source files, normalized market records, strike-level outputs and backtest data must never be uploaded to GitHub, cloud storage or telemetry. GitHub may contain report definitions/templates and synthetic fixtures only. This approval freezes report definitions and acceptance expectations; it does not mean reports are implemented or actual NSE files have been validated. This approval does not approve the remaining Phase 1 items or close Phase 1.


**Owner approval recorded — 30 November 2026 (P01-21):** The owner approved the phase-specific checklist governance and universal closeout procedure. Every phase-specific checklist item must retain its stable ID and exact acceptance meaning; each phase must be audited item by item and checked only when verifiable evidence exists. The mandatory nine-step end-of-phase procedure must be followed: freeze the reviewed branch/commit; audit every phase checkbox; run required automated and manual/mobile tests; prepare the phase closeout report; link non-market-data evidence; audit U-01 through U-15; keep incomplete work open and document blockers; when all applicable checks pass, obtain owner approval and merge the approved phase PR into `main`; then record the completion date, PR, merge SHA, evidence and closeout report while preserving historical records. The U-01–U-15 list in this Master Roadmap is a reusable unchecked template and must be evaluated afresh for every phase. Phase 0's completed universal-closeout evidence remains in its historical closeout report and must not be treated as satisfying later phases. The standard Phase Closeout Template now carries the same stable U IDs and the evidence, test, privacy, defect, owner-decision and merge-record sections. A phase cannot be marked `COMPLETED` until all applicable phase-specific and universal checks have evidence, owner approval is recorded, and the approved PR is merged into `main`. This approval does not approve P01-22 or close Phase 1.

**Owner approval recorded — 30 November 2026 (P01-22):** The owner approved the [Unresolved Assumptions Register](UNRESOLVED_ASSUMPTIONS_REGISTER.md) as the canonical record for unresolved technical decisions. Original items 3–21 are recorded as DEFERRED; no numerical values, thresholds, transforms or formulas are selected by this register. Each item must be revisited at the listed phase gate using the specified official-source audit, synthetic tests, calibration or chronological backtesting, then resolved only after evidence and explicit owner approval. The owner also approved two clarifications: (1) remove the selected-analysis-date previous-valid-session MII fallback; use only the date-matched MII contract file for that date, and treat a missing D-date file as a contract/expiry-coverage failure that blocks the standard dependent analysis rather than substituting another date's file; (2) do not produce partial or degraded aggregate scores—when an FSF or PPF aggregate is invalid, CombinedScore is INSUFFICIENT_DATA, and future partial/degraded behaviour requires a separate explicit, versioned owner approval and tests. The register must be reviewed at the start of every phase, and unresolved items must not be silently converted into production assumptions. P01-22's register and tracking requirement is owner-approved; this does not complete the Phase 1 closeout or mark Phase 1 COMPLETED.

### Checklist
- [x] `P01-01` Approve the product objective and every project-wide constraint in Section 2. Owner approved on 30-Nov-2026; see the P01-01 owner approval record above.
- [x] `P01-02` Approve the distinction between writing-consistent inference and confirmed seller identity. Owner approved on 30-Nov-2026; see the P01-02 owner approval record above.
- [x] `P01-03` Approve the daily operational window of 10 observations for next-session reference levels: selected completed EOD date D plus the nine previous valid NSE F&O/index sessions. Owner approved on 30-Nov-2026; actual exchange sessions must be resolved from the validated NSE calendar and report coverage.
- [x] `P01-04` Approve one immediately preceding valid NSE F&O/index session as a separate calculation baseline for the oldest analysis observation's OI/premium changes; it is additional to and not counted among the ten observations. If its data is missing or invalid, affected baseline-dependent features remain non-computable; no imputation or forward-fill. Owner approved on 30-Nov-2026.
- [x] `P01-05` Approve the first valid NSE exchange session after analysis date D as the target session. Skip weekends and exchange holidays; generate levels only from D's completed EOD data and keep them fixed throughout the target session, with no live OI refresh or intraday recalculation. Use target-session data only for backtest outcome evaluation, never signal generation. Owner approved on 30-Nov-2026.
- [x] `P01-06` Approve the core, conditional and supplementary official NSE source inventory and the manual download/coverage procedure in `NSE_DATA_CATALOG.md`. Owner approved on 30-Nov-2026; missing files are not reconstructed or substituted and historical MII contract-master availability must be disclosed.
- [x] `P01-07` Approve the normalized option-contract field policy and mandatory source-unit audit: preserve original values; independently verify OI, change-in-OI and volume units; use date-specific lot size; keep CE/PE and expiries separate; never convert missing data to zero; and never guess conflicting UDiFF/MII mappings. Owner approved on 30-Nov-2026. Actual source-unit/schema verification remains pending for the data-validation phase.
- [x] `P01-08` Approve expiry-specific, CE/PE-separated calculation. Owner approved both selected-expiry output isolation and CE/PE separation on 30-Nov-2026; see the P01-08 owner approval records above.
- [x] `P01-09` Approve full-chain coverage and prohibit ATM-only/fixed-strike discovery. Owner selected Option 2 on 30-Nov-2026: analyse every valid available strike across the full range of the selected expiry; do not pre-truncate discovery to ATM, nearby strikes, a fixed strike count or a fixed price-distance band. Apply approved candidate filters only after full-chain coverage is assessed; disclose missing/invalid rows without fabrication.
- [x] `P01-10` Approve the four FSF evidence components and initial candidate weights in `ANALYTICAL_ENGINE_SPEC.md`: Fresh OI build-up 40%, premium repricing residual 30%, relative volume/activity 20%, recent-session consistency 10%. Owner approved on 30-Nov-2026. These are experimental candidate weights; normalization/missing-input rules remain under P01-13 and pricing/residual assumptions remain under P01-14.
- [x] `P01-11` Approve the four PPF components and initial candidate weights in `ANALYTICAL_ENGINE_SPEC.md`: current OI concentration 40%, ten-session persistence 30%, position retention 20%, and contract activity/liquidity quality 10%. Owner approved on 30-Nov-2026. These are experimental candidate weights, not a validated winner or confirmed seller-ownership measure; normalization/missing-input treatment remains under P01-13.
- [x] `P01-12` Approve the initial combined evidence-score formula as a baseline candidate: `CombinedScore = 0.60 × FSF + 0.40 × PPF`. Owner approved on 30-Nov-2026. The ratio is not an empirically proven winner or probability; retain separate FSF/PPF outputs and compare predeclared alternatives and baselines using chronological backtests. Missing/invalid-score treatment remains under P01-13.
- [x] `P01-13` Approve normalization to a documented common 0–100 scale within comparable expiry/side/session groups and the strict missing-data policy: preserve raw/normalized values and audit metadata; mark missing/invalid components `NON_COMPUTABLE`, never zero; do not automatically redistribute weights; and mark the combined score `INSUFFICIENT_DATA` if FSF or PPF is invalid. Partial scoring/renormalization requires a separate explicit owner-approved minimum-coverage rule. Owner approved on 30-Nov-2026; the exact statistical normalization method remains to be documented and versioned before implementation.
- [x] `P01-14` Approve the European BSM option repricing baseline for NIFTY 50 options, UDiFF close as primary premium, previous-session IV held constant during current-session repricing, RBI 91/182/364-day T-Bill weighted-average YTM as the risk-free source (91-day proxy below 91 days; interpolate only within 91–364 days; no extrapolation beyond 364), official NIFTY 50 historical dividend yield as an index-level carry proxy, calendar-time/365 convention, bounded Brent IV solver with bisection fallback, and strict `NON_COMPUTABLE` conditions. Owner approved on 30-Nov-2026. Source coverage/schema, rate-age limit, near-expiry threshold and solver numeric parameters remain validation/versioning items before implementation.
- [x] `P01-15` Approve both expected-move formula candidates—calendar-day scaling `S × (IndiaVIX/100) × sqrt(Δcalendar_days/365)` and trading-session scaling `S × (IndiaVIX/100) × sqrt(N/252)`—and the five proximity multipliers `0.50, 0.75, 1.00, 1.25, 1.50` for a ten-combination chronological backtest grid. Use validated analysis-date India VIX only; missing/invalid VIX blocks the standard volatility-aware run. Complete full-chain coverage before applying the proximity band; PE below close is support-only and CE above close is resistance-only. Owner accepted the recommendation on 30-Nov-2026. No final formula/multiplier winner is selected; expected move is an approximation, not a guaranteed range or probability.
- [x] `P01-16` Approve zone construction and selection: selected-expiry, full-chain-first eligibility; post-coverage P01-15 proximity filtering; separate PE-below-close support and CE-above-close resistance; adjacent-strike-only grouping with no gap bridging; maximum width of one observed adjacent strike interval; single-strike half-step bands and qualifying-constituent multi-strike bounds; no zone crossing the previous close; nearest distinct S1/S2 and R1/R2 ranking with score/quality/width tie-breaks; explicit unavailable levels and auditable output fields. Owner approved on 30-Nov-2026. Numeric evidence/liquidity thresholds and confidence cutoffs remain to be calibrated/versioned; no P01-15 formula/multiplier winner is selected.
- [x] `P01-17` Approve next-session daily OHLC outcomes for each level independently: inclusive zone-range intersection; ordinary no-touch on the favourable side; separate gap-through support/resistance when the entire range is beyond the zone on the adverse side; touch + favourable close-side proxy; touch + adverse close-side proxy; close-inside including exact boundary closes; missing/invalid data as ambiguous with reasons; multiple-zone touch order unknown. Owner approved on 30-Nov-2026. These are EOD measurement proxies, not intraday rejection or trading-success claims.
- [x] `P01-18` Approve permanent first-release EOD-only limits: calculate after completed analysis-date EOD and freeze levels for the whole next valid session; display as static reference zones only; no live index/option feed, live OI, intraday recalculation, live seller detection or touch/rejection alerts; external live-chart comparison remains outside the app; daily OHLC cannot prove touch order, first touch, true intraday rejection, seller defence or order flow; display these limitations in the UI and exports. Owner approved on 30-Nov-2026.
- [x] `P01-19` Approve the chronological training/validation/untouched-holdout or predeclared walk-forward protocol; compare FSF+PPF (60:40 candidate), maximum-OI/nearest-OI, PPF-only and FSF-only on identical samples; report coverage, sample counts/denominators, P01-17 outcomes (including separate gap-through and ambiguous cases), zone width, distance and regime/period stability; test predeclared weight/lookback/threshold/proximity alternatives without changing the ten-session operational baseline; never select on touch rate alone or force a winner (`NO_CLEAR_WINNER`); keep P&L/Sharpe/win-rate out of scope absent separate approval. Owner approved on 30-Nov-2026.
- [x] `P01-20` Approve the complete report catalogue (RPT-01–RPT-14), shared report-design/privacy rules, mandatory metadata/provenance/denominators, local-only reporting/export boundaries, RPT-02 no-degraded-mode/missing-mandatory-input rules, and RPT-03 historical-MII/no-silent-fallback rules. Owner approved on 30-Nov-2026.
- [x] `P01-21` Approve stable phase-specific checklist IDs and evidence-based item review; require the nine-step end-of-phase procedure; use U-01–U-15 as an unchecked reusable template and re-evaluate them for every phase; preserve Phase 0's completed closeout evidence only in its historical report; use the standard closeout report with checklist, test, privacy, defect, owner decision and merge evidence; never mark a phase COMPLETED until all applicable checks have evidence, the owner approves, and the approved PR is merged into main. Owner approved on 30-Nov-2026.
- [x] `P01-22` Create and maintain the [Unresolved Assumptions Register](UNRESOLVED_ASSUMPTIONS_REGISTER.md); record all unresolved items with status, target phase and evidence gate; record the owner-approved no-MII-fallback and no-partial/degraded-score rules; require a register review at the start of every phase. Owner approved on 30-Nov-2026.

**Deliverables:** Approved analytical specification, NSE data catalogue, report catalogue, traceability matrix, Unresolved Assumptions Register and signed-off baseline.

---

## Phase 2 — Mobile PWA foundation and interface shell

**Status:** COMPLETED — owner-approved and merged on 1 December 2026  
**Working branch:** `phase/2-mobile-pwa-foundation`  
**Starting commit (main):** `67a92568ab1f5fb75e57090fd354e4f09a3fac40`  
**Objective:** Deliver an installable, usable mobile application shell.

**Closeout report:** [PHASE-2-CLOSEOUT.md](../phase-reports/PHASE-2-CLOSEOUT.md)  
**Reviewed implementation head:** `4e779ac7db66a84141b1ab9cf51f8bb27babb006`  
**Completion record — 1 December 2026:** Phase 2 completed after explicit owner approval of the closeout report and merge of [PR #29](https://github.com/naveenm2020it-glitch/SellersFootPrints/pull/29) into `main`. **Merge commit SHA:** [`15d8e3e27a494d244f5e47a6f98d6e85a2c93bfb`](https://github.com/naveenm2020it-glitch/SellersFootPrints/commit/15d8e3e27a494d244f5e47a6f98d6e85a2c93bfb). **Merged at:** 1 December 2026, 11:12:22 UTC (16:42:22 IST). **Closeout evidence:** [PHASE-2-CLOSEOUT.md](../phase-reports/PHASE-2-CLOSEOUT.md). P02-01–P02-16 and U-01–U-15 are complete with evidence. This completion covers the static React/Vite PWA foundation only; NSE report import, phone-local market-data storage, FSF/PPF calculations and backtesting remain in later phases. No production deployment was performed.

**Owner-approved interface direction — 30 November 2026:** Use a premium, restrained iPhone-inspired visual language without copying Apple's proprietary interface assets. Provide a blue-and-white light theme and a near-black dark theme. Default appearance follows the device/system appearance preference; Settings may offer System, Light and Dark overrides, with System as the default. Use a consistent set of clean, minimal line icons with restrained stroke weight, clear alignment and no decorative clutter. Apply consistent rounded surfaces, subtle borders, restrained shadows, readable system-style typography, accessible contrast and touch-friendly controls. The visual treatment applies across navigation, cards, buttons, inputs, dialogs and charts. Treat this as the design direction for P02-02 and the UI shell; it does not add or change checklist IDs.

### Checklist
- [x] `P02-01` Create the React + Vite application in the supplied repository.

**P02-01 verification evidence — 1 December 2026:** The React 19 + Vite + TypeScript foundation, strict TypeScript configuration, ESLint/Prettier configuration, baseline synthetic-data-free shell test and committed `frontend/package-lock.json` are present on `phase/2-mobile-pwa-foundation`. GitHub Actions **Frontend Checks**, run [#239](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46443030697), completed successfully against commit `a0e3bdd69b46f328a914988b9f1b3cf05afdc1c0`. The repository hygiene check, `npm ci`, TypeScript typecheck, Prettier format check, ESLint, Vitest tests and production build all passed. P02-01 is checked on the basis of this evidence. This does not close Phase 2, approve or merge PR #29, or claim mobile/PWA acceptance.
- [x] `P02-02` Implement a responsive mobile-first layout for the owner's phone.

**P02-02 responsive review — 1 December 2026 (partial evidence):** The current shell markup and stylesheet were reviewed in a local Chromium viewport harness at 320×720, 360×780, 375×812, 390×844, 414×896, 430×932, 768×1024, 1024×900 and 1440×1000 CSS pixels, in both light and dark color schemes. No horizontal overflow or header overlap was observed. The review identified low-contrast light-theme secondary/muted text; this was corrected in commit `63c119ea7fee738f7e770298865ee33aeb030bf7`. Calculated contrast ratios against applicable light page/card surfaces are 4.73:1 and 5.08:1 for secondary text, and 4.59:1 and 4.93:1 for muted text. The contrast-fix commit passed GitHub Actions [Frontend Checks run #249](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46569844074), including repository data-boundary checks, `npm ci`, TypeScript, Prettier, ESLint, tests and production build. Owner-device verification was subsequently completed on 1 December 2026 using owner-supplied screenshots from a physical Android phone in Chrome, portrait orientation, in both Light and Dark themes. The screenshots show the header, hero text, workspace card and footer fitting the screen without visible clipping or horizontal overflow. Combined with the simulated viewport review and passing CI, this satisfies P02-02 responsive-layout acceptance. The exact owner-reported device and browser versions were subsequently recorded under P02-16. This does not close Phase 2.
- [x] `P02-03` Add the web app manifest with application name, short name, theme, background, display mode and icons.

**P02-03 PWA install verification — 1 December 2026:** The web app manifest and Android icon assets are committed on `phase/2-mobile-pwa-foundation`. The 192×192, 512×512 and 512×512 maskable PNG files were inspected for PNG signature and declared dimensions. The temporary Render Static Site preview was redeployed from commit `7f0c2386558cacc777fe14ca52d6b995af68d268` and reached LIVE status at https://sellers-footprints-phase2-preview.onrender.com (deploy `dep-dc76ojtg1s2s73amc8pg`). The owner confirmed that Android Chrome successfully offers the app installation path and installation is working. This satisfies P02-03. Device model, Android version and Chrome version were subsequently recorded under P02-16. This does not close Phase 2 or authorize merging PR #29.

- [x] `P02-04` Add a service worker that caches application assets only.
- [x] `P02-05` Ensure the service worker never caches imported NSE reports, normalized market data or analysis results.


**P02-04 service worker implementation — 1 December 2026:** Added `frontend/public/sw.js` and registered it from `frontend/src/main.tsx`. Installation precaches the root application document, web manifest, approved app icons and only the same-origin built JavaScript/CSS asset paths discovered in the built HTML. Runtime caching is restricted to the manifest, listed app icons and same-origin `/assets/*.js` or `/assets/*.css` resources. Navigation to the app root is network-first with the precached app document as offline fallback. Activation removes older caches belonging to this app-shell cache namespace. The worker does not cache arbitrary requests.

**P02-05 cache-boundary verification — 1 December 2026:** Added executable service-worker tests in `frontend/src/service-worker.test.ts`. Tests verify that precaching excludes API scripts and data files, report-download requests and analysis-result API requests are not intercepted or cached, and JSON market-data paths under `/assets/` are not treated as application assets. The test suite also verifies that a same-origin built JavaScript asset is cached. GitHub Actions **Frontend Checks**, [PR run #294](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46593867296), completed successfully against commit `a6c0308f9e95b4f954091d6af0f8fb9a21ca3bfd`: repository data-boundary check, `npm ci`, TypeScript typecheck, Prettier, ESLint, Vitest tests and production build all passed. This closes P02-04 and P02-05. It does not by itself satisfy later offline device-reopen or full local-data privacy acceptance items.

- [x] `P02-06` Configure HTTPS hosting on a Render Static Site using the approved free tier.

**P02-06 hosting verification — 1 December 2026:** The preview service `sellers-footprints-phase2-preview` is configured as a Render Static Site for repository `naveenm2020it-glitch/SellersFootPrints`, branch `phase/2-mobile-pwa-foundation`, publishing `frontend/dist`. Render reports the service is LIVE at https://sellers-footprints-phase2-preview.onrender.com. Render's current official documentation states static sites are free to deploy and include managed TLS certificates, with HTTP automatically redirected to HTTPS. Static-site bandwidth and build pipeline usage still count against the workspace's included monthly allowances. No paid web-service, API server or database was created for this preview. This satisfies the approved static hosting and HTTPS checklist item. Source: [Render Static Sites](https://render.com/docs/static-sites), [Render free resources](https://render.com/docs/free).

- [x] `P02-07` Configure SPA route fallback for direct navigation and refresh.

**P02-07 owner-device route-refresh verification — 1 December 2026:** The owner tested the direct Analysis Setup route on the Render preview (`/analysis-setup`) in Chrome and confirmed that refreshing the page did not produce a 404 error. This satisfies the SPA direct-navigation/refresh acceptance check on the basis of owner-device confirmation. The existing free Render Static Site has the SPA rewrite configured in `render.yaml` (`/*` to `/index.html`).
- [x] `P02-08` Implement the approved navigation: Home, Analysis Setup, NSE Data, Footprints, S/R Levels, Backtesting, Model Manager and Settings.

**P02-08 navigation implementation — 1 December 2026:** Added all eight approved destinations to the mobile-first workspace navigation: Home, Analysis Setup, NSE Data, Footprints, S/R Levels, Backtesting, Model Manager and Settings. The navigation uses consistent inline line icons, an accessible active-page state, keyboard focus styling, browser back/forward state handling and horizontal scrolling on narrow screens. The existing Home screen remains the empty, no-market-data workspace. The other seven sections deliberately show planned/not-yet-available placeholders; no unfinished analysis or data-import functionality is represented as complete. Added a test asserting the primary navigation and all seven non-home destination paths. GitHub Actions **Frontend Checks**, [PR run #312](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46596100412), passed on commit `dbabe9d3e846316eb67eb8a21c7af7e22c751368`: repository data-boundary check, `npm ci`, TypeScript, Prettier, ESLint, Vitest and production build. P02-08 is checked. This does not complete P02-07 SPA server fallback or the later device-verification items.

- [x] `P02-09` Display clear states for loading, empty data, validation errors, unsupported browser features and offline status.

**P02-09 feedback-state implementation — 1 December 2026:** Added `frontend/src/FeedbackState.tsx` with accessible `role="status"` / `role="alert"` variants for loading, empty data, validation errors, unsupported service-worker capability and offline status. The Home workspace renders the empty state. The app listens to browser `online` / `offline` events and displays an offline notice when the browser reports loss of connectivity; it checks service-worker support and displays a limited-functionality notice when that feature is unavailable. The workspace readiness indicator reflects those conditions. Automated tests cover all five variants and their accessible roles. GitHub Actions **Frontend Checks**, [run #333](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46627649007), passed on commit `87d13433d7cf3db16d187faf288ec7b9fc69e638`: repository data-boundary check, `npm ci`, TypeScript typecheck, Prettier, ESLint, Vitest (14 tests) and production build all passed. Loading and validation-error variants are reusable presentation states for the relevant local workflows when those are implemented; no fake import or analysis operation was added. Device-specific standalone/offline-reopen acceptance remains separately open under P02-11/P02-12, and P02-07 was subsequently verified by the owner; see the P02-07 evidence entry above.
- [x] `P02-10` Add install guidance for the supported mobile browser.

**P02-10 Android Chrome install guidance — 1 December 2026:** Added `frontend/src/InstallGuide.tsx` and displayed the guide on the Home screen. It gives three steps for Android Chrome: open the site in Chrome, open the three-dot More menu, then choose the available install action. The copy includes both “Install and create shortcut” and “Install app” because the wording can vary by Chrome version, and it explains how to launch the installed app from the Home screen or app list. Added a Home-screen test for both supported menu labels. GitHub Actions **Frontend Checks**, [run #346](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46628519804), passed on commit `87ffbac835b465c5bb2c88cd93221b36c72a442e`: repository data-boundary check, `npm ci`, TypeScript typecheck, Prettier, ESLint, Vitest and production build. The guidance follows [Google Chrome Help for Android web app installation](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en-2) and accounts for [Chrome's alternate install menu wording](https://developer.chrome.com/blog/how_chrome_helps_users_install_the_apps_they_value?authuser=31&hl=en). P02-10 is checked. This records that guidance is present and tested; P02-11/P02-12 separately cover owner-device standalone and offline-reopen verification.
- [x] `P02-11` Verify installed standalone mode and browser mode.

**P02-11 owner-device verification — 1 December 2026:** The owner confirmed that the installed Seller Footprints PWA opens in an app-like standalone presentation (without the normal Chrome address bar), and that the same preview URL also opens in Chrome browser mode with the browser address bar visible. The owner further confirmed that the Home screen and navigation work in both modes. P02-11 is checked on the basis of this owner confirmation. Exact phone model, Android version and Chrome version were subsequently supplied and recorded under P02-16. Offline reopening after cached assets remains a separate test under P02-12.
- [x] `P02-12` Verify the PWA reopens after its application assets have been cached.

**P02-12 owner-device offline reopen verification — 1 December 2026:** The owner confirmed that after the application had been opened and its assets cached, the installed Seller Footprints app successfully reopened with the network disabled. This satisfies the app-shell offline-reopen check for the installed PWA. This does not claim that report import, market-data operations, analysis or other network-dependent features work offline; those workflows are not implemented in this phase and must remain explicit about their requirements. P02-12 is checked on the basis of owner confirmation.
- [x] `P02-13` Verify no login, API server or database is required.

**P02-13 static-only architecture verification — 1 December 2026:** Reviewed the complete Phase 2 repository tree (45 tracked files) and the frontend entry point, React application, package manifest, HTML entry document, service worker, Render Blueprint and deployed Render service configuration. The frontend contains no authentication/login flow, API client/server route, backend package, database driver or database configuration. Its production dependencies are React and React DOM; the hosting resource is a Render `static_site` publishing `frontend/dist`, with no web API process or database service. The service worker performs only same-origin static app-shell/document and built-asset requests; it does not call a market-data API. The current Phase 2 shell therefore does not require login, an API server or a database. This verifies the current foundation only and does not prohibit the separately planned phone-local storage implementation in Phase 3. P02-13 is checked.
- [x] `P02-14` Verify the UI contains no live-price claims, broker links or order-execution controls.
- [x] `P02-15` Verify initial screen works with no market data imported.

**P02-14 UI safety-boundary verification — 1 December 2026:** Reviewed the full rendered Phase 2 React shell and related UI components. The interface presents no live market-price/OI display, broker links, buy/sell/order-entry actions or execution controls. The only rendered links are same-origin app navigation links. Added an automated regression test asserting the next-session/live-data disclaimer, absence of button/form/input controls and order-execution labels, and that all rendered anchors are same-origin root paths. GitHub Actions **Frontend Checks**, [run #356](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46631127538), passed on commit `f1202aa100f2955b89c1b58f3a99f56966d9b247`. P02-14 is checked.

**P02-15 no-market-data initial-screen verification — 1 December 2026:** The default Home route renders the empty workspace with “No analysis yet” and “No market data has been imported”; it does not require imported market data to render. Automated render test coverage confirms the initial state. The owner had also previously verified the Home shell on a physical Android phone in Chrome portrait mode in Light and Dark themes under P02-02. GitHub Actions **Frontend Checks**, [run #356](https://github.com/naveenm2020it-glitch/SellersFootPrints/actions/runs/46631127538), passed including Vitest and production build. P02-15 is checked.
- [x] `P02-16` Record mobile browser/device versions used for acceptance.

**P02-16 owner-device version record — 1 December 2026:** The owner supplied the following device/browser details for the Android Chrome acceptance checks: **Google Pixel 7a**, **Android 17**, and **Chrome 158.0.8127.92**. These are recorded exactly as supplied by the owner; they are not independently read from the device. P02-16 is checked.

**Deliverables:** Installable PWA shell, Render static deployment configuration, mobile test report.

---

## Phase 3 — Phone-local storage, privacy and deletion

**Status:** IN_PROGRESS — implementation and automated acceptance largely complete; Pixel 7a and runtime network acceptance remain open as of 1 December 2026  
**Implementation audit:** [Phase 3 implementation audit](../phase-reports/PHASE-3-IMPLEMENTATION-AUDIT.md) — blockers, evidence and remaining acceptance work.
**Objective:** Keep all market data and analytical state under the user's local browser storage.

### Checklist
- [x] `P03-01` Implement a versioned IndexedDB database and migration mechanism.
- [x] `P03-02` Define separate stores for source-file Blobs, source manifests, normalized index rows, normalized option rows, analysis runs, backtest runs, model configurations and report summaries.
- [x] `P03-03` Store raw imported reports as immutable Blobs with metadata and SHA-256.
- [x] `P03-04` Request persistent browser storage where supported and display whether the request was granted.
- [x] `P03-05` Display storage usage/quota estimates where supported.
- [x] `P03-06` Handle quota errors without corrupting existing records.
- [x] `P03-07` Use bounded/chunked reads and writes for large files.
- [x] `P03-08` Provide export/backup of selected local data with a clear warning that backup files leave browser-managed storage when the user saves them.
- [x] `P03-09` Provide deletion of an individual source report.
- [x] `P03-10` Provide deletion of selected sessions and all dependent derived records.
- [x] `P03-11` Provide deletion of an individual analysis/backtest run.
- [x] `P03-12` Provide a clearly confirmed “Clear all application market data” operation.
- [x] `P03-13` Ensure deletion removes relevant Blobs, normalized rows, results and dependent indexes.
- [x] `P03-14` Ensure deleting raw files alone does not silently delete normalized history.
- [x] `P03-15` Provide a local deletion receipt with counts and timestamp; explain that a full clear also deletes its local receipt unless exported first.
- [x] `P03-16` Explain that the PWA cannot automatically delete the original copy in the phone's Downloads folder.
- [ ] `P03-17` Audit all network requests and confirm no user data, reports, records, scores or results are transmitted.
- [x] `P03-18` Confirm the service worker cache contains app assets only.
- [x] `P03-19` Confirm no analytics/telemetry or third-party script receives market data.
- [ ] `P03-20` Test browser restart, offline reopen, quota exhaustion and storage migration.

**Deliverables:** IndexedDB schema, storage manager, export/deletion controls, local-data privacy test report.

---

## Phase 4 — Official NSE report importer and file validation

**Status:** NOT_STARTED  
**Objective:** Import official NSE reports manually and reject invalid or incomplete data before analysis.

### Checklist
- [ ] `P04-01` Implement phone file-picker import for ZIP, GZ, CSV and other explicitly approved report formats.
- [ ] `P04-02` Implement ZIP/GZIP magic-byte and decompression validation.
- [ ] `P04-03` Detect HTML pages, login pages, error pages and non-report content renamed as ZIP/CSV.
- [ ] `P04-04` Validate archive member names and prevent path traversal.
- [ ] `P04-05` Read CSV headers without changing the original file.
- [ ] `P04-06` Maintain versioned header mappings for the audited UDiFF schema.
- [ ] `P04-07` Validate report type, exchange/segment, business/trade date and filename/date agreement.
- [ ] `P04-08` Validate required columns, data types, date formats and numeric formats.
- [ ] `P04-09` Detect duplicate records, duplicate contract identifiers and conflicting files for the same source/date.
- [ ] `P04-10` Validate minimum row/contract coverage against the selected report type and date.
- [ ] `P04-11` Detect missing, malformed, non-finite and negative numeric values where invalid.
- [ ] `P04-12` Validate OHLC consistency and option premium price rules.
- [ ] `P04-13` Record native OI and volume units; do not assume they are interchangeable.
- [ ] `P04-14` Validate OI, change in OI, volume and lot-size conventions using the official report specification and contract file.
- [ ] `P04-15` Preserve zero-volume records without inventing OHLC values.
- [ ] `P04-16` Compute SHA-256 and byte size for every imported source file.
- [ ] `P04-17` Show a per-file validation status: valid, warning, rejected or not applicable.
- [ ] `P04-18` Generate the Data Import Validation Report defined in `BACKTEST_AND_REPORT_CATALOG.md`.
- [ ] `P04-19` Keep rejected files available for inspection until the user deletes them.
- [ ] `P04-20` Prevent rejected or warning-blocked data from being used by the analytical engine.
- [ ] `P04-21` Test valid, malformed, truncated, duplicate, wrong-date, wrong-schema and HTML-error fixtures.
- [ ] `P04-22` Confirm all processing remains on the phone.

**Deliverables:** Local importer, schema registry, source manifest, validation report and synthetic test suite.

---

## Phase 5 — Analysis-date, trading-session and expiry resolver

**Status:** NOT_STARTED  
**Objective:** Validate the user's EOD date and select the correct eligible NIFTY expiry.

### Checklist
- [ ] `P05-01` Provide a user-selectable EOD analysis date.
- [ ] `P05-02` Reject future dates.
- [ ] `P05-03` Reject weekends.
- [ ] `P05-04` Validate exchange holidays using a versioned official NSE calendar.
- [ ] `P05-05` Accept a special session only when official EOD source reports confirm it and the calendar marks it correctly.
- [ ] `P05-06` Require the selected date's core reports to pass validation.
- [ ] `P05-07` Resolve exactly ten completed analysis observations ending on the selected date.
- [ ] `P05-08` Resolve the earlier baseline observation for first-window change calculations when available.
- [ ] `P05-09` Display every included session date and any missing date.
- [ ] `P05-10` Do not forward-fill or replace missing sessions.
- [ ] `P05-11` Read the actual NIFTY contract universe from the selected-date MII contract file or explicitly documented validated fallback.
- [ ] `P05-12` Filter to NIFTY index options and valid CE/PE contracts using audited instrument identifiers and fields.
- [ ] `P05-13` Derive eligible expiry dates from actual contract data; do not hardcode a weekday.
- [ ] `P05-14` Default to the nearest expiry strictly after the analysis date that is present and eligible in the validated data.
- [ ] `P05-15` Allow a manual override only from the available validated expiry list.
- [ ] `P05-16` Display auto/manual selection mode and why the expiry was selected.
- [ ] `P05-17` Display per-session contract and CE/PE coverage for the selected expiry.
- [ ] `P05-18` Mark contracts that were not listed or not available in earlier sessions as unavailable; do not fabricate records.
- [ ] `P05-19` When analysis date changes, reset the expiry to the new nearest eligible expiry.
- [ ] `P05-20` When expiry changes, preserve the date/window and reload only the relevant contract set.
- [ ] `P05-21` Generate the Session Coverage and Expiry/Contract Coverage reports.
- [ ] `P05-22` Test expiry holidays, weekly/monthly dates, newly introduced contracts, expiry changes, missing contract files and historical selections.

**Deliverables:** Date validator, trading calendar, expiry resolver and coverage reports.

---

## Phase 6 — Normalized historical data and quality audit

**Status:** NOT_STARTED  
**Objective:** Convert verified source files into consistent local analytical records.

### Checklist
- [ ] `P06-01` Normalize NIFTY 50 OHLC using the official historical index report.
- [ ] `P06-02` Normalize India VIX OHLC using the official historical VIX report.
- [ ] `P06-03` Normalize NIFTY option CE/PE contracts from UDiFF.
- [ ] `P06-04` Normalize expiry, strike, option type, underlying, trade date and contract identifiers.
- [ ] `P06-05` Use the contract master to validate contract identity, lot size and actual expiry details.
- [ ] `P06-06` Preserve source values and source units alongside normalized values.
- [ ] `P06-07` Reconcile option underlying close with the official NIFTY 50 close within an approved tolerance.
- [ ] `P06-08` Reconcile UDiFF and MII contract identifiers and expiry/strike/option type.
- [ ] `P06-09` Preserve original close, settlement price, previous close, volume, OI and change in OI as separate fields.
- [ ] `P06-10` Do not replace close with settlement price or vice versa.
- [ ] `P06-11` Retain zero-volume records with explicit liquidity flags.
- [ ] `P06-12` Exclude invalid or stale premium observations from repricing without deleting the source row.
- [ ] `P06-13` Validate ten analysis sessions plus baseline dependency.
- [ ] `P06-14` Record source file hash and row provenance for every normalized record.
- [ ] `P06-15` Implement deterministic, idempotent local normalization.
- [ ] `P06-16` Reject conflicting normalized records instead of silently overwriting them.
- [ ] `P06-17` Generate the Normalized Data Quality and Contract Reconciliation reports.
- [ ] `P06-18` Test multiple expiries, all available strikes, both option types, zero-volume contracts, missing sessions and conflicting sources.
- [ ] `P06-19` Verify that normalized records remain on the phone.

**Deliverables:** Versioned normalized schema, reconciliation engine, quality report and local history store.

---

## Phase 7 — Fresh Seller Footprint Engine (FSF)

**Status:** NOT_STARTED  
**Objective:** Identify new contract-level positioning whose EOD behaviour is consistent with option writing.

### Checklist
- [ ] `P07-01` Implement per-contract OI change from verified consecutive sessions.
- [ ] `P07-02` Handle zero/invalid previous OI denominators without creating infinite percentage changes.
- [ ] `P07-03` Normalize fresh OI build-up within comparable expiry, option type and session groups.
- [ ] `P07-04` Identify positive build-up, unwinding and inconclusive OI changes separately.
- [ ] `P07-05` Derive previous-session implied volatility from valid option close and approved pricing inputs.
- [ ] `P07-06` Derive current-session implied volatility where the option price supports a valid solution.
- [ ] `P07-07` Calculate option Greeks using the approved pricing model and versioned inputs.
- [ ] `P07-08` Reprice the previous implied volatility using current underlying, current time-to-expiry and approved carry/rate assumptions.
- [ ] `P07-09` Calculate the premium pricing residual and preserve its sign and units.
- [ ] `P07-10` Separate effects due to spot movement, time decay and volatility change as far as the approved model permits.
- [ ] `P07-11` Mark residual as non-computable for stale, zero, illiquid, invalid or non-convergent contracts.
- [ ] `P07-12` Calculate volume relative to a comparable rolling baseline; report the number of observations used.
- [ ] `P07-13` Treat volume as activity/liquidity confirmation, never as directional proof.
- [ ] `P07-14` Calculate recent multi-session consistency over the approved recent-session window.
- [ ] `P07-15` Apply the approved candidate FSF component weights and normalization.
- [ ] `P07-16` Prevent volume alone or OI alone from producing a high writing-consistent classification.
- [ ] `P07-17` Produce separate Call-side and Put-side FSF outputs.
- [ ] `P07-18` Preserve component scores, raw measurements, coverage and exclusion reasons.
- [ ] `P07-19` Generate the FSF Diagnostic Report.
- [ ] `P07-20` Validate calculations with hand-calculated synthetic cases and independent test fixtures.
- [ ] `P07-21` Verify that output labels remain probabilistic/inferential, not confirmed seller identity.

**Deliverables:** FSF engine, component-level diagnostics, tests and methodology version.

---

## Phase 8 — Persistent Positioning Footprint Engine (PPF)

**Status:** NOT_STARTED  
**Objective:** Identify persistent open-interest concentrations without asserting that OI belongs to sellers.

### Checklist
- [ ] `P08-01` Calculate current OI concentration within each selected expiry and CE/PE side.
- [ ] `P08-02` Calculate cross-strike relative rank/percentile using the full available chain.
- [ ] `P08-03` Calculate the number of sessions with material OI concentration.
- [ ] `P08-04` Calculate persistence of rank/concentration across the ten-session window.
- [ ] `P08-05` Calculate position retention and latest-session change/unwinding.
- [ ] `P08-06` Distinguish new positions from retained existing OI.
- [ ] `P08-07` Apply liquidity and contract-coverage quality flags.
- [ ] `P08-08` Handle contracts first listed partway through the ten-session window.
- [ ] `P08-09` Do not forward-fill absent contracts.
- [ ] `P08-10` Apply the approved candidate PPF component weights and normalization.
- [ ] `P08-11` Produce separate Call-side and Put-side PPF outputs.
- [ ] `P08-12` Keep expiry-specific PPF results separate.
- [ ] `P08-13` Include current OI, prior OI, changes, persistence count and retention inputs in diagnostics.
- [ ] `P08-14` Generate the PPF Diagnostic Report.
- [ ] `P08-15` Validate known synthetic build-up, stable OI, unwinding and newly listed contract cases.
- [ ] `P08-16` Ensure the PPF label says persistent positioning/concentration, not confirmed seller exposure.

**Deliverables:** PPF engine, component diagnostics, tests and methodology version.

---

## Phase 9 — Combined ranking and narrow S1/S2/R1/R2 zone engine

**Status:** NOT_STARTED  
**Objective:** Convert independent FSF and PPF evidence into four nearby, narrow and auditable candidate zones.

### Checklist
- [ ] `P09-01` Combine FSF and PPF only after independent scores and validity flags are available.
- [ ] `P09-02` Apply the approved baseline combined weights; keep weights configurable and versioned.
- [ ] `P09-03` Compare multiple FSF/PPF weight candidates during backtesting.
- [ ] `P09-04` Keep CE and PE scores separate until the documented ranking logic.
- [ ] `P09-05` Keep each expiry separate; never sum weekly and monthly OI.
- [ ] `P09-06` Analyse every available strike in the selected expiry before candidate selection.
- [ ] `P09-07` Use previous NIFTY close as the proximity reference.
- [ ] `P09-08` Calculate the agreed volatility/expected-move context from verified India VIX data.
- [ ] `P09-09` Test the agreed VIX annualization/day-count conventions and proximity multipliers.
- [ ] `P09-10` Apply a versioned, backtested maximum search distance; disclose candidates outside it.
- [ ] `P09-11` Apply a maximum zone-width constraint no wider than the approved initial strike-interval rule.
- [ ] `P09-12` Group only adjacent, eligible strikes of the same expiry and option side.
- [ ] `P09-13` Do not bridge low-score, missing, illiquid or invalid strike gaps.
- [ ] `P09-14` Keep each zone entirely on its intended side of the previous close.
- [ ] `P09-15` Require a minimum combined evidence threshold.
- [ ] `P09-16` Require the applicable owner-approved FSF/PPF component-coverage rule; if either aggregate is invalid, set CombinedScore to INSUFFICIENT_DATA. Do not emit partial/degraded aggregate scores or renormalize weights; any future exception requires separate explicit owner approval, versioned requirements and tests.
- [ ] `P09-17` Select S1 as the nearest qualifying Put-side zone below close.
- [ ] `P09-18` Select S2 as the next distinct qualifying Put-side zone below S1.
- [ ] `P09-19` Select R1 as the nearest qualifying Call-side zone above close.
- [ ] `P09-20` Select R2 as the next distinct qualifying Call-side zone above R1.
- [ ] `P09-21` If no qualifying zone exists, report unavailable; do not force a level.
- [ ] `P09-22` Record zone lower/upper bounds, constituent strikes, selected expiry, FSF, PPF, combined score, distance, expected-move units and width.
- [ ] `P09-23` Record all excluded candidates with reason codes.
- [ ] `P09-24` Distinguish evidence score from probability of success; do not display a success probability without calibrated validation.
- [ ] `P09-25` Generate the Zone Derivation and Ranking Report.
- [ ] `P09-26` Test narrow/wide cluster, same-side, cross-close, adjacent gaps, insufficient scores and missing-signal cases.

**Deliverables:** Combined ranking engine, zone engine, exclusion audit and S/R derivation report.

---

## Phase 10 — Historical backtesting engine

**Status:** NOT_STARTED  
**Objective:** Measure the methodology on historical dates without look-ahead or fabricated data.

### Checklist
- [ ] `P10-01` Support local import of a longer verified historical archive than the ten-session analysis window.
- [ ] `P10-02` Keep backtesting data entirely on the phone.
- [ ] `P10-03` Use a deterministic backtest run ID and configuration snapshot.
- [ ] `P10-04` Generate each historical signal using only reports available on or before that historical analysis date.
- [ ] `P10-05` For each simulated date, use the ten-session window including that date and the required earlier calculation baseline.
- [ ] `P10-06` Resolve expiry using contract data available as of the simulated analysis date.
- [ ] `P10-07` Use the next actual exchange session as the target outcome session.
- [ ] `P10-08` Do not use future data to select strikes, expiries, thresholds, weights or zones.
- [ ] `P10-09` Keep train, validation and final test periods strictly chronological.
- [ ] `P10-10` Preserve an untouched final holdout period.
- [ ] `P10-11` Implement walk-forward evaluation where sample size permits.
- [ ] `P10-12` Compare against a simple maximum-OI/nearest-OI baseline and any approved transparent benchmark.
- [ ] `P10-13` Classify touch using inclusive target-session OHLC range intersection: High >= zone lower boundary and Low <= zone upper boundary; exact range-boundary contact counts as a touch.
- [ ] `P10-14` Classify support close-hold proxy only after a touch when target close is strictly above the support zone's upper boundary.
- [ ] `P10-15` Classify resistance close-hold proxy only after a touch when target close is strictly below the resistance zone's lower boundary.
- [ ] `P10-16` Classify support close-break proxy only after a touch when target close is strictly below the support zone's lower boundary.
- [ ] `P10-17` Classify resistance close-break proxy only after a touch when target close is strictly above the resistance zone's upper boundary.
- [ ] `P10-18` Classify a touched zone with target close inside or exactly on either boundary as close-inside; missing, mismatched, malformed or inconsistent OHLC/zone inputs are ambiguous with reason codes, never no-touch.
- [ ] `P10-19` Mark ordinary no-touch separately from gap-through: support no-touch when the entire range is above the zone and gap-through support when the entire range is below it; reverse these directions for resistance.
- [ ] `P10-20` Mark daily OHLC touch order as UNKNOWN when multiple zones intersect the same day's range; do not infer sequence.
- [ ] `P10-21` Do not claim intraday rejection, seller defence, first-touch ordering or trading success from daily OHLC.
- [ ] `P10-22` Calculate average/median zone width, distance from previous close and distance in expected-move units.
- [ ] `P10-23` Report sample counts and denominators for every metric.
- [ ] `P10-24` Break results down by expiry, CE/PE side, volatility regime and date period.
- [ ] `P10-25` Include failed/missing predictions in coverage calculations; do not remove them to inflate results.
- [ ] `P10-26` Run memory-bounded, cancellable batches in a Web Worker.
- [ ] `P10-27` Support resume/retry without duplicating or corrupting a run.
- [ ] `P10-28` Generate the Backtest Results and Daily Outcome reports.
- [ ] `P10-29` Validate with synthetic chronological data designed to expose look-ahead leakage.

**Deliverables:** Local backtest runner, event-label definitions, benchmark results and reproducible run records.

---

## Phase 11 — Model comparison, selection and model card

**Status:** NOT_STARTED  
**Objective:** Select a robust candidate using out-of-sample evidence, not the highest in-sample score.

### Checklist
- [ ] `P11-01` Define and freeze the candidate model/parameter grid before inspecting final holdout results.
- [ ] `P11-02` Compare FSF/PPF weight candidates, including the initial 60:40 baseline.
- [ ] `P11-03` Compare 5-, 10- and 20-session windows where the dataset supports them.
- [ ] `P11-04` Compare approved premium residual, volume, persistence and proximity thresholds.
- [ ] `P11-05` Compare approved maximum zone widths and score thresholds.
- [ ] `P11-06` Use validation data to select a candidate.
- [ ] `P11-07` Evaluate the selected candidate exactly once on the untouched holdout or follow a predeclared walk-forward protocol.
- [ ] `P11-08` Compare against the approved simple baseline.
- [ ] `P11-09` Report coverage, touch, close-hold proxy, close-break, no-touch and ambiguous outcomes.
- [ ] `P11-10` Report zone width and proximity, not accuracy alone.
- [ ] `P11-11` Report sample size, missingness and excluded observations.
- [ ] `P11-12` Test stability across market-volatility regimes and sub-periods.
- [ ] `P11-13` Identify overfitting, parameter sensitivity and unstable results.
- [ ] `P11-14` Do not call a model “best” when differences are statistically/operationally inconclusive.
- [ ] `P11-15` Create a versioned Model Card with formulas, parameters, data period, splits, metrics and limitations.
- [ ] `P11-16` Store the selected configuration and non-market-data summary locally and allow user export.
- [ ] `P11-17` Obtain explicit owner approval before making any candidate the default.
- [ ] `P11-18` Preserve the prior approved model configuration for rollback.
- [ ] `P11-19` Generate the Model Comparison and Model Approval reports.

**Deliverables:** Model comparison, approved model card, selected configuration and rollback record.

---

## Phase 12 — Final dashboard and user reports

**Status:** NOT_STARTED  
**Objective:** Present outputs in a clear, explainable mobile interface.

### Checklist
- [ ] `P12-01` Display analysis date, target session and selected expiry.
- [ ] `P12-02` Display automatic/manual expiry selection mode.
- [ ] `P12-03` Display data-source and ten-session coverage status.
- [ ] `P12-04` Display previous NIFTY close and India VIX reference.
- [ ] `P12-05` Display FSF and PPF separately for each relevant Call/Put strike.
- [ ] `P12-06` Display S1, S2, R1 and R2 with lower/upper bounds.
- [ ] `P12-07` Display unavailable levels explicitly.
- [ ] `P12-08` Display zone width, distance from close and expected-move distance.
- [ ] `P12-09` Display expiry and constituent strike(s) for each zone.
- [ ] `P12-10` Display FSF, PPF and combined evidence scores without representing them as success probabilities.
- [ ] `P12-11` Display confidence/data-quality labels with the exact reasons.
- [ ] `P12-12` Provide “Why this zone?” explanation with key source measurements.
- [ ] `P12-13` Provide excluded-candidate explanations.
- [ ] `P12-14` Provide links to local import, session coverage, expiry and diagnostic reports.
- [ ] `P12-15` Provide export of analysis summaries without automatically uploading data.
- [ ] `P12-16` Display a clear disclaimer that levels are static prior-EOD estimates for next-session reference only, not live-market monitoring, live seller detection, intraday order-flow observations or guaranteed trading levels; explain that daily OHLC cannot prove intraday touch order or rejection.
- [ ] `P12-17` Verify phone-sized screens, accessibility, readable numeric formatting and error states.
- [ ] `P12-18` Verify that results remain local and no market data is sent to the host.

**Deliverables:** Mobile dashboard, zone cards, diagnostic views and local report export.

---

## Phase 13 — Full quality, privacy, performance and recovery testing

**Status:** NOT_STARTED  
**Objective:** Verify the complete product on the user's phone before release.

### Checklist
- [ ] `P13-01` Run all unit tests for date, calendar and expiry resolution.
- [ ] `P13-02` Run all importer, schema, checksum and archive security tests.
- [ ] `P13-03` Run all normalization and source-reconciliation tests.
- [ ] `P13-04` Run all FSF component and classification tests.
- [ ] `P13-05` Run all PPF concentration and persistence tests.
- [ ] `P13-06` Run all combined ranking and zone-width tests.
- [ ] `P13-07` Run all backtest and leakage tests.
- [ ] `P13-08` Run complete end-to-end tests with synthetic archives.
- [ ] `P13-09` Run a controlled end-to-end test with verified official NSE reports imported by the user.
- [ ] `P13-10` Reconcile selected test contracts manually against the source rows.
- [ ] `P13-11` Reconcile selected index closes to the official NIFTY 50 data.
- [ ] `P13-12` Test no-report, one-report-missing and one-session-missing conditions.
- [ ] `P13-13` Test wrong date, wrong expiry, duplicate file and schema-version change.
- [ ] `P13-14` Test low storage, quota failure and large ZIP handling.
- [ ] `P13-15` Test interrupted import and interrupted backtest recovery.
- [ ] `P13-16` Test browser restart and PWA offline reopen.
- [ ] `P13-17` Test individual deletion, session deletion and clear-all deletion.
- [ ] `P13-18` Verify deletion removes every dependent local data object.
- [ ] `P13-19` Verify raw reports, normalized data and backtest datasets never appear in network requests.
- [ ] `P13-20` Verify application cache contains static assets only.
- [ ] `P13-21` Verify no credentials, market data or personal data are in repository commits/build logs.
- [ ] `P13-22` Measure memory and execution time on the owner's actual phone.
- [ ] `P13-23` Set an evidence-based supported maximum archive/backtest size.
- [ ] `P13-24` Verify exports/imports and recovery from a user-created backup.
- [ ] `P13-25` Review all disclaimers and seller-inference terminology.
- [ ] `P13-26` Complete the security/privacy and performance reports.
- [ ] `P13-27` Resolve all release-blocking defects.

**Deliverables:** Complete QA report, phone performance report, privacy/network audit and release-candidate evidence.

---

## Phase 14 — Render deployment, release and user handover

**Status:** NOT_STARTED  
**Objective:** Publish the validated static PWA and hand over a phone-only operating workflow.

### Checklist
- [ ] `P14-01` Confirm the owner-approved commit is on the release branch.
- [ ] `P14-02` Confirm all required phase closeout records are completed.
- [ ] `P14-03` Confirm no unresolved release-blocking defects remain.
- [ ] `P14-04` Confirm Render Static Site is the selected free-tier service.
- [ ] `P14-05` Confirm the correct repository and approved branch are connected to Render.
- [ ] `P14-06` Confirm the build command matches the repository structure.
- [ ] `P14-07` Confirm the publish directory is correct.
- [ ] `P14-08` Confirm SPA route fallback and HTTPS work.
- [ ] `P14-09` Confirm the PWA manifest, icons and service worker are served correctly.
- [ ] `P14-10` Confirm Render hosts static application assets only.
- [ ] `P14-11` Confirm no API server, hosted database, object storage or paid service is deployed.
- [ ] `P14-12` Confirm Render/GitHub receive no imported NSE data or derived market records.
- [ ] `P14-13` Confirm current free-tier quotas and billing safeguards before release.
- [ ] `P14-14` Install the deployed PWA on the owner's phone.
- [ ] `P14-15` Verify normal and offline reopening.
- [ ] `P14-16` Verify import, analysis, reports and deletion on the deployed build.
- [ ] `P14-17` Provide a non-technical user guide with screenshots and exact steps.
- [ ] `P14-18` Provide a data-source download guide with official NSE links.
- [ ] `P14-19` Provide a model limitations and interpretation guide.
- [ ] `P14-20` Provide backup, restore and deletion instructions.
- [ ] `P14-21` Record release version, commit, deployment URL and deployment evidence.
- [ ] `P14-22` Obtain explicit owner release approval.

**Deliverables:** Deployed PWA, release record, user guide and final project handover.

---

## 5. Universal phase closeout checklist

This is a reusable checklist template for every phase and is completed in addition to that phase's specific checklist. The items below are intentionally unchecked in the Master Roadmap template. Evaluate all 15 IDs separately for each phase and record their actual status and evidence in that phase's closeout report; never carry a previous phase's checked status forward. Phase 0's historical completion evidence remains recorded in [PHASE-0-CLOSEOUT.md](../phase-reports/PHASE-0-CLOSEOUT.md).

- [ ] `U-01` Every phase-specific checkbox has been reviewed.
- [ ] `U-02` Every checked item has verifiable evidence linked or recorded.
- [ ] `U-03` Every failed or incomplete item remains unchecked.
- [ ] `U-04` All required automated tests for the phase have passed, or any approved non-applicability is documented with evidence.
- [ ] `U-05` All required manual/mobile tests for the phase have passed, or any approved non-applicability is documented with evidence.
- [ ] `U-06` No known release-blocking defect is hidden or omitted; open defects and blockers are recorded.
- [ ] `U-07` No unapproved requirement, formula, source, scope or acceptance change was introduced.
- [ ] `U-08` No raw NSE report, user market data or backtest data was committed or uploaded to a remote service.
- [ ] `U-09` Documentation and README links are current.
- [ ] `U-10` The phase closeout report is complete using the standard template.
- [ ] `U-11` The closeout report lists unfinished items and blockers, or explicitly states none.
- [ ] `U-12` The phase PR contains only approved phase scope.
- [ ] `U-13` The project owner has reviewed and explicitly approved the phase.
- [ ] `U-14` The approved phase PR has been merged into `main`.
- [ ] `U-15` The Master Roadmap records the phase status, completion date, PR URL, merge commit SHA, evidence and closeout report link.

**Completion rule:** A phase may be marked `COMPLETED` only when every applicable phase-specific item and all applicable universal items have verifiable evidence, the project owner has approved the phase, and the approved phase PR has been merged into `main`. If any required item is unchecked, failed, blocked or lacks evidence, the phase stays open.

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
| 1.0 | 30-Nov-2026 | Initial complete phase roadmap and fixed acceptance checklist baseline | Owner approved project objective and constraints |
| 1.1 | 30-Nov-2026 | Recorded Phase 0 approval, PR #2 merge, merge SHA and closeout evidence | Owner approved; PR #2 merged |
| 1.2 | 30-Nov-2026 | Recorded owner direction for previous-EOD-derived next-session intraday reference levels, the candidate 10+1 operational window and explicit exclusion of live intraday monitoring; Phase 1 approvals remain pending | Owner-directed scope decision; full Phase 1 approval pending |
| 1.3 | 30-Nov-2026 | Recorded explicit owner approval of the product objective and reviewed fixed constraints under P01-01; kept P01-03 and P01-04 pending full methodology/data-contract approval | Owner approved P01-01; Phase 1 remains IN_PROGRESS |

---

| 1.7 | 30-Nov-2026 | Recorded owner approval of the core, conditional and supplementary official NSE source inventory and manual download/coverage procedure under P01-06 | Owner approved P01-06; Phase 1 remains IN_PROGRESS |

| 1.8 | 30-Nov-2026 | Recorded owner approval of normalized option-contract fields and seven source-data safeguards under P01-07 | Owner approved P01-07; actual source-unit audit remains pending; Phase 1 remains IN_PROGRESS |

| 1.9 | 30-Nov-2026 | Recorded partial owner approval under P01-08: S1/S2/R1/R2 use only the user-selected expiry; other-expiry data cannot alter those levels | Partial rule approved; P01-08 remains pending completion |

| 2.0 | 30-Nov-2026 | Completed P01-08 after owner approval of selected-expiry-only S1/S2/R1/R2 derivation and separate PE-support / CE-resistance calculations | Owner approved P01-08; Phase 1 remains IN_PROGRESS |

| 2.1 | 30-Nov-2026 | Recorded owner approval under P01-09 for full available strike-range analysis in the selected expiry, without ATM-only or fixed pre-analysis truncation | Owner approved Option 2; P01-09 completed; Phase 1 remains IN_PROGRESS |

| 2.2 | 30-Nov-2026 | Recorded owner approval under P01-10 of FSF components and 40:30:20:10 candidate weights; retained experimental status pending backtest comparison | Owner approved P01-10; Phase 1 remains IN_PROGRESS |
| 2.3 | 30-Nov-2026 | Completed Phase 1 after owner approval of U-04/U-05 N/A and overall closeout; merged closeout PR #28 and recorded final merge SHA and closeout evidence | Owner approved; PR #28 merged; Phase 1 COMPLETED |
| 2.4 | 1-Dec-2026 | Recorded owner confirmation that refreshing the deployed `/analysis-setup` route does not return a 404; checked P02-07. | Owner-device confirmation; Phase 2 REVIEW_REQUIRED pending closeout approval/merge |
| 2.5 | 1-Dec-2026 | Recorded owner-supplied Android device and Chrome versions (Google Pixel 7a, Android 17, Chrome 158.0.8127.92); checked P02-16 | Owner-supplied device details; Phase 2 REVIEW_REQUIRED pending closeout approval/merge |
| 2.6 | 1-Dec-2026 | Completed the Phase 2 checklist/evidence audit; corrected README status; added PHASE-2-CLOSEOUT.md; recorded U-01–U-12 complete and U-13–U-15 pending | Phase 2 REVIEW_REQUIRED pending owner approval and merge |
| 2.7 | 1-Dec-2026 | Recorded explicit owner approval of the Phase 2 closeout; marked U-13 satisfied; updated closeout report | U-14 PR merge and U-15 final record remain pending |
| 2.8 | 1-Dec-2026 | Completed Phase 2 after owner approval; merged PR #29 into `main`; recorded completion date, merge SHA, successful CI evidence and final closeout report | Owner approved; PR #29 merged; Phase 2 COMPLETED |

**End of master roadmap.** All project work must trace back to a phase checklist, analytical requirement, data contract or approved change record in this roadmap pack.
