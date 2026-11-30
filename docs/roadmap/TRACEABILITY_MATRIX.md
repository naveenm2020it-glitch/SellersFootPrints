# Requirements Traceability Matrix

**Version:** 3.1  
**Status:** Owner approval recorded for P01-02 (writing-consistent inference only), P01-03 and P01-04 (10 analysis sessions plus one separate baseline), P01-05 (next valid exchange session as fixed-level target), P01-06 (official NSE source inventory and manual download procedure), P01-07 (normalized contract-field policy and source-data safeguards), P01-08 (selected-expiry output isolation and CE/PE calculation separation), P01-09 (full selected-expiry strike-range coverage without ATM/fixed pre-truncation), P01-10 (FSF candidate components and weights), P01-11 (PPF candidate components and weights), P01-12 (60:40 FSF/PPF combined-score baseline candidate), P01-13 (comparable-group normalization and strict missing-data policy), P01-14 (European BSM repricing and official rate/carry source policy), P01-15 (India VIX expected-move formula candidates and proximity-multiplier test grid), P01-16 (selected-expiry, adjacent-strike zone construction and level ranking), P01-17 (next-session daily OHLC outcomes with separate gap-through classifications), and P01-18 (permanent first-release EOD-only/static-reference limitations), P01-19 (chronological model-evaluation and selection protocol), and P01-20 (complete RPT-01–RPT-14 report catalogue, including the no-degraded-mode rule for missing mandatory inputs and historical-MII no-silent-fallback rule); P01-21 (stable phase-specific checklist governance and reusable U-01–U-15 closeout procedure) is owner-approved; P01-22 remains pending.
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)

This matrix maps each fixed product requirement to its phase checklist, test evidence and report. It is a navigation/traceability aid, not a separate source of requirements. The Master Roadmap and its companion specifications remain authoritative.

## 1. Stable checklist IDs

For every checkbox in the Master Roadmap:
- Assign IDs in top-to-bottom order within the phase: `P00-01`, `P00-02`, ... `P14-xx`.
- Universal closeout items use `U-01`, `U-02`, etc.
- IDs do not change when text is clarified without changing meaning.
- Reordering or changing an acceptance item requires an owner-approved versioned change record.
- The phase closeout report must use these IDs and exact checklist wording.

### 1.1 Phase checklist and closeout governance

| Requirement ID | Requirement | Phase/checklist | Verification | Output/evidence |
|---|---|---|---|---|
| GOV-01 | Every phase-specific checklist item has a stable ID and is reviewed individually; items are checked only when verifiable evidence exists; failed/incomplete items remain open; N/A requires a written reason and owner approval | All phases, P01-21 | Checklist-ID audit, evidence-link review and N/A approval review | Master Roadmap and phase closeout report |
| GOV-02 | U-01 through U-15 are reusable universal closeout checks and must be evaluated afresh for each phase; no phase may inherit another phase's checked status | All phases, P01-21 | Verify all 15 IDs appear in the closeout template and each phase report records its own status/evidence | Phase Closeout Template and phase report |
| GOV-03 | Phase completion requires the nine-step closeout procedure, all applicable checklist evidence, required tests, owner approval, approved PR merge into main, and a final roadmap/report record | All phases, P01-21 | Closeout audit of branch/commit, tests, defects, privacy, owner decision, merged PR SHA and roadmap record | Master Roadmap and phase closeout report |

## 2. Product, privacy and deployment requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/evidence |
|---|---|---|---|---|
| SYS-01 | Only the supplied SellersFootPrints repository is used | P00 | Repository identity and PR review | Repository/branch evidence |
| SYS-02 | React/Vite installable mobile PWA | P02 | Mobile install and manifest test | PWA build/test record |
| SYS-03 | Render Static Site only for first deployment | P02, P14 | Render configuration inspection | Release record |
| SYS-04 | No paid service without owner approval | P00, P14, U | Service/plan review | Phase closeout |
| DAT-01 | Source reports stay on phone | P03, P13 | Network request audit | Privacy audit |
| DAT-02 | Normalized market data/backtest data stay on phone | P03, P10, P13 | Network request audit and storage inspection | Privacy audit |
| DAT-03 | GitHub CI uses synthetic fixtures only | P00, P13 | Repository and workflow inspection | CI report |
| DAT-04 | User can delete raw imports, normalized sessions and all data separately | P03, P13 | Deletion tests | RPT-13 |
| DAT-05 | User can export/restore local data under their control | P03, P13 | Backup/restore tests | RPT-14 |
| DAT-06 | Browser storage quota/eviction is handled transparently | P03, P13 | Quota and recovery tests | Storage test report |
| SYS-05 | First release uses only completed prior-session EOD inputs and displays fixed reference zones for the next valid session; no live index/option feed, live OI/order-flow ingestion, intraday recalculation, live seller detection, touch/rejection alerts, broker integration or order execution; external live-chart comparison is outside the app | P01, P02, P12, P14 | Verify level boundaries remain unchanged throughout target session; inspect source/network for polling, WebSocket, live market APIs and third-party chart data; verify UI/export wording and no prohibited live actions | Release checklist, P12 disclaimer

## 3. NSE source and data requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/report |
|---|---|---|---|---|
| NSE-01 | UDiFF Common Bhavcopy Final is the authoritative contract EOD source | P01, P04, P06 | Owner-approved inventory; real-file schema and date validation | RPT-01, RPT-04 |
| NSE-02 | Date-matched NSE F&O-MII contract file validates the historical NSE contract universe, identity, expiry and metadata; historical gaps are disclosed rather than reconstructed | P01, P04, P05, P06 | Owner-approved inventory; date-specific contract reconciliation and availability audit | RPT-03, RPT-04 |
| NSE-03 | Official NIFTY 50 historical OHLC is used | P01, P04, P06 | Owner-approved inventory; date and close reconciliation | RPT-01, RPT-04 |
| NSE-04 | Official India VIX history is required for the standard volatility-aware run; it is not contract-specific IV | P01, P04, P06, P09 | Owner-approved inventory; date/value validation and explicit missing-data handling | RPT-01, RPT-04 |
| NSE-05 | Participant-wise OI and volume reports are supplementary aggregate context only and excluded from routine strike-level analysis | P01, P04, P12 | Owner-approved exclusion; schema/scope inspection if a later approved context panel is added | Context panel and RPT-01 |
| NSE-06 | Old discontinued Bhavcopy format is not the primary parser; UDiFF Final is the post-discontinuation source | P01, P04 | Owner-approved source choice; importer schema/version tests | RPT-01 |
| NSE-07 | Raw report units and lot-size conventions are audited; settlement prices remain a conditional diagnostic and do not replace UDiFF close | P01, P04, P06 | Actual official schema evidence and unit tests; conditional report use requires feature approval | RPT-01, RPT-04 |
| NSE-08 | Source checksum/date/schema and provenance are retained for every core and conditionally imported file | P01, P03, P04, P06 | Re-import and tampering tests | RPT-01, RPT-04 |
| NSE-09 | Missing or invalid reports are rejected/flagged, not fabricated or substituted; historical MII master gaps are disclosed | P01, P04–P06 | Negative fixtures and date-coverage tests | RPT-01, RPT-02 |
| NSE-10 | F&O calendar and special-session validity are sourced from official F&O circulars/notices, not a different segment's calendar | P01, P05 | Owner-approved inventory; holiday/special-session test cases | RPT-02 |
| NSE-11 | NIFTY 50 historical `Div Yield %` is the owner-approved index-level carry proxy (q) for European BSM under P01-14; F&O Daily Volatility and Daily Settlement Prices remain conditional diagnostics only | P01, P04, P06, P07 | Owner approval record; date/schema/value audit; no future values or forward-fill; missing/invalid required carry input makes residual non-computable | RPT-01, RPT-05 |
| CON-01 | Preserve raw NSE values; independently audit OI/change-in-OI/volume units; use date-specific lot size; isolate CE/PE and expiries; keep missing distinct from zero; reject guessed UDiFF/MII mappings | P01, P04, P06 | Owner approval of policy; real-file schema/unit audit, date-specific MII reconciliation and negative fixtures remain required before analytics | RPT-01, RPT-03, RPT-04 |

## 4. Date, expiry and historical-window requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/report |
|---|---|---|---|---|
| DATE-01 | User selects a completed EOD analysis date | P05 | Valid/invalid date tests | RPT-02 |
| DATE-02 | Weekends/holidays/future dates are validated | P05 | Calendar tests | RPT-02 |
| DATE-03 | Daily next-session reference-level run uses 10 observations: selected completed EOD date plus nine previous valid NSE F&O/index sessions (owner-approved under P01-03) | P01, P05, P06 | Exact 10-session list tests | RPT-02 |
| DATE-04 | One immediately preceding valid session is a separate baseline for the oldest analysis observation, additional to the ten observations; missing baseline-dependent changes remain non-computable (owner-approved under P01-04) | P01, P05, P06 | OI/premium delta and missing-baseline tests | RPT-02 |
| DATE-05 | First valid NSE exchange session after analysis date D is the target; skip weekends/holidays, freeze prior-EOD levels unchanged for the full session, and use target-session data only for P01-17 outcome evaluation (owner-approved under P01-05/P01-18) | P01, P05, P10 | Holiday/next-session alignment; verify static boundaries for the entire target session, no live OI/feed input, no intraday recalculation, no signal leakage or intraday-order claim | RPT-02, RPT-09 |
| EXP-01 | Nearest expiry is derived from date-specific verified contract data | P05 | Historical expiry-resolution tests | RPT-03 |
| EXP-02 | User can override only to an available expiry | P05 | Override tests | RPT-03 |
| EXP-03 | Changing date resets default expiry; changing expiry preserves date/window | P05 | UI/state tests | RPT-03 |
| EXP-04 | Keep expiry observations separate; S1/S2/R1/R2 use only the user-selected expiry, with no cross-expiry OI/score pooling (owner-approved under P01-08) | P01, P05–P09 | Cross-expiry contamination tests proving other expiries cannot alter selected-expiry levels | RPT-03, RPT-04, RPT-08 |
| EXP-05 | Contract absence is not forward-filled | P05, P06 | Missing/new-listing contract fixtures | RPT-03, RPT-04 |

## 5. Analytical requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/report |
|---|---|---|---|---|
| ANA-01 | Full available strike range of the user-selected expiry is analysed before candidate filtering; ATM-only, nearby-strike, fixed-count or fixed pre-analysis distance truncation is prohibited (owner-approved under P01-09) | P01, P06–P09 | Reconcile MII listed contracts and UDiFF rows; report total eligible strikes, CE/PE counts, matched rows and missing/invalid rows; prove no pre-analysis truncation | RPT-03, RPT-04, RPT-07, RPT-08 |
| ANA-02 | PE calculations independently produce support-side evidence; CE calculations independently produce resistance-side evidence; OI, volume and scores are never mixed between sides (owner-approved under P01-08) | P01, P06–P09 | Side-isolation tests, support/resistance side mapping and auditability checks | RPT-05, RPT-06, RPT-08 |
| ANA-03 | FSF measures fresh writing-consistent evidence, not confirmed sellers; owner approved this distinction under P01-02 | P01, P07 | Owner approval record; synthetic classification tests and wording audit | RPT-05 |
| ANA-04 | FSF includes owner-approved candidate components and weights: Fresh OI build-up 40%, premium repricing residual 30%, relative volume/activity 20%, recent-session consistency 10% (P01-10); weights remain experimental pending chronological comparison | P01, P07, P11 | Owner approval record; component unit tests, versioned configuration and predeclared alternative-weight backtest comparisons | RPT-05, RPT-11, RPT-12 |
| ANA-05 | OI or volume alone cannot establish seller writing | P07 | Adversarial tests | RPT-05 |
| ANA-06 | PPF measures current OI concentration (40%), ten-session persistence (30%), position retention (20%) and contract activity/liquidity quality (10%) using the owner-approved experimental candidate weights under P01-11; it describes positioning concentration, not confirmed seller ownership | P01, P08 | Owner approval record; component/unit tests for concentration, persistence denominator, retention/unwinding, activity quality and missing/new listings; versioned weights and chronological alternative-weight comparison | RPT-06, RPT-11, RPT-12 |
| ANA-07 | PPF never describes OI as confirmed seller-owned | P08, P12 | Text/label audit | RPT-06 |
| ANA-08 | FSF and PPF remain separately visible and auditable | P07–P12 | Output schema tests | RPT-05–RPT-07 |
| ANA-09 | Initial combined-score baseline is `0.60 × FSF + 0.40 × PPF` (owner-approved under P01-12) and remains a candidate, not a proven winner; retain separate FSF/PPF diagnostics and version exact weights/configuration | P01, P09, P11 | Owner approval record; reproducibility/configuration audit; chronological comparison against alternative weights, FSF-only, PPF-only and transparent OI baselines on identical samples | RPT-07, RPT-11, RPT-12 |
| ANA-10 | Normalize component inputs to a documented 0–100 scale only within comparable expiry/side/session groups; preserve raw values and audit metadata; missing/invalid components are `NON_COMPUTABLE`, never zero or imputed; do not redistribute weights; if FSF or PPF aggregate is invalid, CombinedScore is `INSUFFICIENT_DATA`; partial scoring/renormalization requires a separate explicit owner-approved minimum-coverage rule (P01-13) | P01, P04–P11 | Owner approval record; normalization-group isolation tests; raw/normalized provenance and denominator audit; missing/invalid-input tests proving no zero substitution, forward-fill, automatic reweighting or partial score without approval | RPT-01, RPT-04–RPT-08 |
| ANA-11 | India VIX is market-level context, not contract IV | P06, P07, P09 | Feature-scope tests | RPT-04, RPT-05 |
| ANA-12 | Owner-approved P01-14 European BSM residual reprices the NIFTY 50 option using current spot/time/rate/carry while holding prior-session IV constant; primary price is UDiFF close, risk-free input is RBI 91/182/364-day T-Bill WAY YTM with flagged 91-day short-tenor proxy/in-range interpolation only, dividend carry is official NIFTY 50 historical `Div Yield %`, and time uses calendar days/365; unsupported/missing/stale inputs or solver/no-arbitrage failures are `NON_COMPUTABLE` | P01, P07 | Owner approval record; official source/date/schema audits; rate-tenor and quote-conversion tests; synthetic spot-only/time-only/IV-change cases; solver, no-arbitrage, stale/zero-volume and near-expiry negative fixtures | RPT-05 |
| ANA-13 | Scores are evidence scores, not success probabilities | P07–P12 | UI/report wording audit | RPT-05–RPT-08 |
| ANA-14 | Candidate confidence reflects data quality and component agreement | P09, P12 | Confidence rule tests | RPT-08 |
| ANA-15 | Every candidate/exclusion has an explanation | P09, P12 | Candidate audit test | RPT-07, RPT-08 |

## 6. Support/resistance requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/report |
|---|---|---|---|---|
| ZONE-01 | Previous NIFTY close is the proximity reference; after full-chain coverage, candidate eligibility is limited to the validated selected expiry, required evidence/liquidity and component coverage, and the approved P01-15 search radius | P01, P09 | Full-chain-before-filter test; selected-expiry isolation; eligibility and radius-boundary tests; confirm thresholds are configured/versioned separately | RPT-03, RPT-08 |
| ZONE-02 | Owner-approved P01-15 expected-move candidates use calendar-day `S × (VIX/100) × sqrt(Δcalendar_days/365)` and trading-session `S × (VIX/100) × sqrt(N/252)` scaling; test each with multipliers 0.50/0.75/1.00/1.25/1.50 (ten combinations), with full-chain coverage before proximity filtering and no final winner selected before chronological validation | P01, P09–P11 | Owner approval record; calendar/holiday elapsed-time tests; India VIX missing/stale-date tests; ten-combination reproducible sensitivity tests on identical chronological samples; report coverage/candidate/unavailable-level counts | RPT-08, RPT-11 |
| ZONE-03 | Zone width is no wider than one observed adjacent strike interval; the cap may be tightened after testing but never widened to force a level | P01, P09 | Width-cap tests for single- and multi-strike zones; reject over-width candidates | RPT-08 |
| ZONE-04 | Group only adjacent listed strikes within the same expiry and side; missing, invalid, illiquid or below-threshold strikes break adjacency and must never be bridged | P01, P09 | Adjacent grouping tests and negative gap/no-bridge fixtures for every exclusion reason | RPT-08 |
| ZONE-05 | PE supports remain below close and CE resistances above close; single-strike bands use midpoint half-step boundaries with no edge extrapolation; zones cannot cross close and clipped boundaries are recorded | P01, P09 | Side/boundary tests, missing-neighbor edge tests, close-clipping reason-code tests and zero-width rejection tests | RPT-08 |
| ZONE-06 | S1/S2 are the nearest and next distinct qualifying PE support zones below close; ties use combined score, data quality, then narrower width | P01, P09 | PE-only ordering, distinct-zone and deterministic tie-break tests; never force unavailable levels | RPT-08 |
| ZONE-07 | R1/R2 are the nearest and next distinct qualifying CE resistance zones above close; ties use combined score, data quality, then narrower width | P01, P09 | CE-only ordering, distinct-zone and deterministic tie-break tests; never force unavailable levels | RPT-08 |
| ZONE-08 | Missing/weak levels remain unavailable; numeric evidence/liquidity thresholds and confidence cutoffs must be calibrated and versioned before holdout evaluation | P01, P09, P11 | Insufficient-evidence tests; threshold/version audit; verify no forced S1/S2/R1/R2 output | RPT-08, RPT-11 |
| ZONE-09 | Every zone exposes label, bounds, analysis/target dates, selected expiry and auto/manual mode, side, constituent strikes, FSF/PPF/combined scores, quality/confidence reasons, distance, width, source coverage, exclusions and methodology version | P01, P09, P12 | Complete output-schema and provenance tests, including excluded-strike reason codes and boundary-clipping status | RPT-08 |

## 7. Backtesting and model governance requirements

| Requirement ID | Requirement | Phase/checklist | Verification | Output/report |
|---|---|---|---|---|
| BT-01 | Historical input remains local | P03, P10, P13 | Network/storage audit | Privacy report |
| BT-02 | Prediction uses only data known on or before analysis date | P10 | Leakage tests | RPT-10 |
| BT-03 | Outcome uses only the first next valid exchange session and validated NIFTY 50 daily OHLC; every available S/R zone is evaluated independently and never recalculated from target-session data | P01, P10 | Holiday/session alignment, OHLC source/date validation, per-zone independence and no-lookahead tests (P01-05/P01-17) | RPT-02, RPT-09 |
| BT-04 | Use inclusive OHLC range intersection for touch; distinguish favourable-side NO_TOUCH from adverse-side GAP_THROUGH_SUPPORT/GAP_THROUGH_RESISTANCE; after touch classify strict favourable/adverse close-side proxies or close-inside (including exact boundary closes); missing/invalid data is AMBIGUOUS_MISSING_OR_INVALID with a reason; daily OHLC never proves touch order, true intraday rejection, seller defence or order flow; displayed levels remain static prior-EOD references, not live monitoring outputs | P01, P10, P12 | Synthetic boundary, support/resistance symmetry, gap-through, close-location, malformed/missing-data, multi-zone UNKNOWN-order tests, static-session and no-live-data audits, plus wording tests under P01-17/P01-18 | RPT-09, RPT-10, P12 disclaimer |
| BT-05 | Historical data is split chronologically into contiguous training, validation and untouched final-holdout periods; no random shuffling. Exact boundaries/proportions are set after archive audit and frozen before holdout evaluation; a predeclared chronological walk-forward protocol is an allowed alternative | P01, P10, P11 | Split/date-order tests; archive-coverage audit; verify predeclared boundaries and no look-ahead/random shuffle | RPT-10, RPT-11 |
| BT-06 | Freeze formula, weights, thresholds and full configuration after training/validation selection; evaluate the untouched final holdout exactly once and never tune against its results | P01, P10, P11 | Configuration/commit audit and holdout access log; verify no post-holdout tuning | RPT-11, RPT-12 |
| BT-07 | Compare FSF+PPF (initial 60:40 candidate), transparent maximum-OI/nearest-OI, PPF-only and FSF-only on identical dates, selected-expiry conditions, data coverage and P01-17 outcomes | P01, P10, P11 | Identical-sample and candidate-parity tests; include non-computable predictions rather than silently dropping them | RPT-11 |
| BT-08 | Report expected/valid counts and coverage, every outcome count/rate/denominator (touch, no-touch, favourable/adverse close proxy, close-inside, ambiguous, support gap-through and resistance gap-through separately), zone width, distance from close/expected move, and stability by period/regime; never hide unavailable predictions | P01, P10, P11 | Denominator reconciliation; validate separate P01-17 classes, coverage accounting, width/distance calculations and period/regime breakdowns | RPT-09, RPT-10, RPT-11 |
| BT-09 | No model is selected on training score or touch rate alone; selection weighs coverage, adverse/gap-through outcomes, zone width and stability, and records `NO_CLEAR_WINNER` when evidence is inconclusive; candidates remain experimental absent a defensible winner | P01, P11 | Model approval review; verify selection rationale, stability evidence and no forced promotion | RPT-11, RPT-12 |
| BT-10 | Model config and rollback version are retained locally | P11 | Re-run/rollback test | RPT-12 |
| BT-11 | Backtest is chunked, cancellable, resumable and bounded | P10, P13 | Interrupted-run/performance tests | RPT-10 |

## 8. Required report traceability

| Report ID | Name | Requirement groups | Defined in |
|---|---|---|---|
| RPT-01 | Data Import Validation | NSE, DAT | Report Catalogue §3 |
| RPT-02 | Trading Session Coverage | DATE | Report Catalogue §4 |
| RPT-03 | Expiry and Contract Coverage | EXP | Report Catalogue §5 |
| RPT-04 | Normalized Data Quality/Reconciliation | NSE, ANA | Report Catalogue §6 |
| RPT-05 | FSF Diagnostic | ANA-03/04/05/11/12/13 | Report Catalogue §7 |
| RPT-06 | PPF Diagnostic | ANA-06/07 | Report Catalogue §8 |
| RPT-07 | Combined Candidate Ranking | ANA-08/09/15 | Report Catalogue §9 |
| RPT-08 | S1/S2/R1/R2 Derivation | ZONE | Report Catalogue §10 |
| RPT-09 | Next-Session Outcome | BT-03/04 | Report Catalogue §11 |
| RPT-10 | Backtest Results | BT | Report Catalogue §12 |
| RPT-11 | Model Comparison | BT-05–09 | Report Catalogue §13 |
| RPT-12 | Model Card/Approval | BT-09/10 | Report Catalogue §14 |
| RPT-13 | Local Data Deletion | DAT-04 | Report Catalogue §15 |
| RPT-14 | Backup/Restore Validation | DAT-05/06 | Report Catalogue §16 |

**End of traceability matrix.**
