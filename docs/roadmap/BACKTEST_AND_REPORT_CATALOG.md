# Backtesting, Engine Output and Report Catalogue

**Version:** 1.6  
**Status:** Complete report catalogue RPT-01–RPT-14 and shared report-design/privacy rules are owner-approved. P01-22 further confirms that no previous-session MII fallback and no partial/degraded score output are permitted under the current baseline. The catalogue defines requirements and acceptance expectations; it does not assert that reports are implemented or that actual NSE files have been validated.
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)  
**Companions:** [Analytical Engine Specification](ANALYTICAL_ENGINE_SPEC.md), [NSE Data Catalogue](NSE_DATA_CATALOG.md)

**Owner approval recorded — 30 November 2026 (P01-20):** The owner approved the complete application report inventory (RPT-01 through RPT-14), report-design principles, shared metadata/provenance/denominator requirements, local-only generation/export and market-data privacy boundaries, and the GitHub-only phase-closeout report restrictions. The approval includes the RPT-02 rule that missing/invalid mandatory inputs make affected standard calculations unavailable and no degraded mode or silent substitution is permitted, and the RPT-03 rule that missing date-matched historical MII data must be disclosed rather than replaced by a current contract master or other unapproved source. Any future degraded mode or alternate contract source requires separate explicit owner approval and versioning. This approval freezes catalogue requirements; it does not indicate implementation completion or real-source validation.

**Owner approval clarification recorded — 30 November 2026 (P01-22):** The selected analysis date D must use its date-matched historical MII contract file. A previous-valid-session MII file is not an allowed fallback, even when contract-by-contract reconciliation appears possible. If D-date MII is missing or invalid, report the gap and block the standard contract/expiry-dependent analysis. Do not use a previous-session, current-master or other alternate file without a separate explicit owner-approved, versioned change. The current baseline also prohibits partial/degraded aggregate score output; invalid FSF or PPF aggregate input makes CombinedScore INSUFFICIENT_DATA.

---

## 1. Report design principles

Every report must be:
- Reproducible from local source files and a versioned configuration.
- Generated entirely on the user's phone.
- Traceable to report filenames, SHA-256 values, source dates and parser versions.
- Explicit about missing data, invalid contracts, excluded strikes and confidence limits.
- Exportable locally as CSV and/or JSON where tabular/audit data is relevant.
- Viewable in a human-readable mobile screen; a printable view may be saved as PDF by the user.
- Free of raw-report uploads, telemetry, cloud storage or GitHub data commits.

Every report must include, where applicable:
- Application version.
- Report type/version.
- Generated-at local timestamp and timezone.
- Analysis date and target session.
- Selected expiry and whether it was automatic or manual.
- Analysis-window dates and baseline date.
- Source manifest reference (filename, source date, SHA-256).
- Schema/parser version.
- Methodology/model configuration ID and version.
- Validation status and warnings.
- Counts and denominators used in all percentages/metrics.
- Clear label distinguishing a raw source fact, a derived metric, an inference and a backtest outcome.

Market-specific reports remain local. GitHub stores only report definitions/templates and synthetic test fixtures.

## 2. Mandatory application report inventory

| Report ID | Report name | Created by | Required |
|---|---|---|---|
| RPT-01 | Data Import Validation Report | Importer | Every import |
| RPT-02 | Trading Session Coverage Report | Date/session resolver | Every analysis/backtest |
| RPT-03 | Expiry and Contract Coverage Report | Expiry resolver | Every analysis/backtest |
| RPT-04 | Normalized Data Quality and Reconciliation Report | Normalizer | Every analysis/backtest |
| RPT-05 | FSF Diagnostic Report | Fresh footprint engine | Every full analysis |
| RPT-06 | PPF Diagnostic Report | Persistent positioning engine | Every full analysis |
| RPT-07 | Combined Candidate Ranking Report | Combined ranking engine | Every full analysis |
| RPT-08 | S1/S2/R1/R2 Zone Derivation Report | Zone engine | Every full analysis |
| RPT-09 | Next-Session Outcome Report | Outcome evaluator | Every historical evaluation/backtest |
| RPT-10 | Backtest Results Report | Backtest engine | Every backtest |
| RPT-11 | Model Comparison Report | Model selector | Every model comparison |
| RPT-12 | Model Card and Approval Record | Model manager | Every promoted model |
| RPT-13 | Local Data Deletion Receipt | Storage manager | Every user-initiated deletion |
| RPT-14 | Local Backup/Restore Validation Report | Storage manager | Every backup/restore validation |

A GitHub-only Phase Closeout Report is specified separately in [PHASE_CLOSEOUT_TEMPLATE.md](PHASE_CLOSEOUT_TEMPLATE.md). It must never contain user market data.

---

## 3. RPT-01 — Data Import Validation Report

One row per imported file, plus a batch summary.

Required fields:
- Import batch ID.
- Original filename and extension.
- Detected report type.
- Selected report date and date found inside file.
- File size and SHA-256.
- ZIP/GZIP magic-byte result and archive-member names.
- CSV encoding/delimiter/header result.
- Schema version and parser mapping version.
- Required/missing columns.
- Total rows, filtered rows and NIFTY CE/PE rows where relevant.
- Duplicate row/contract count.
- Invalid date/numeric/OHLC count.
- OI/volume source units and unit-audit status.
- Contract-master reconciliation status.
- Warnings and rejection reasons.
- Local storage ID and import timestamp.
- Final state: VALID, WARNING, REJECTED or NOT_APPLICABLE.

Acceptance: a user can tell exactly why every file was accepted, warned or rejected. No report is silently accepted because the filename looks correct.

## 4. RPT-02 — Trading Session Coverage Report

Required fields:
- Analysis date.
- Ten expected session dates, ordered oldest to newest.
- Optional earlier baseline date.
- Target next valid trading date.
- Official calendar version/source.
- For each session: F&O Bhavcopy, MII contract file, NIFTY 50 and India VIX file status.
- Number of validated records for each source.
- Missing/holiday/special-session explanation.
- Standard-mode availability (`AVAILABLE` or `UNAVAILABLE`) and the affected calculations/features, with each missing/invalid mandatory input and its reason. No degraded mode is permitted under the current approved baseline.
- Final coverage numerator/denominator.

Acceptance: the report distinguishes a non-trading holiday from a missing report and never counts an unavailable session as valid. If a mandatory input required for a standard calculation is missing or invalid, mark the affected standard analysis/calculation unavailable; do not silently substitute another value, use zero, forward-fill or run a degraded calculation. Any future degraded mode requires separate explicit owner approval, versioned requirements and tests.

## 5. RPT-03 — Expiry and Contract Coverage Report

Required fields:
- Analysis date and selected expiry.
- Auto or manual selection mode.
- All eligible expiry dates found in source contract data.
- Reason the automatic expiry was selected.
- Date-matched historical MII contract filename/hash/date and availability status; list missing historical files and the affected contract/expiry coverage. For selected analysis date D, the D-date MII file is mandatory; never use a previous-session file, current contract master or another source as a fallback. A missing/invalid D-date file blocks standard contract/expiry-dependent analysis. Any future alternate source requires separate explicit owner approval and versioning.
- Contract count by session.
- CE count and PE count by session.
- Full available strike range and number of distinct strikes.
- Missing/newly listed/expired/changed contracts.
- Lot-size/contract metadata status.
- Contract identifier reconciliation.
- Coverage percentage and all warnings.

Acceptance: expiry selection is reproducible from the date-matched official historical source; a weekday guess cannot be the sole basis for selection. Missing historical MII data must be disclosed with its impact on contract coverage; it must not be reconstructed, silently substituted or replaced by a previous-session fallback. Missing/invalid D-date MII blocks standard contract/expiry-dependent analysis. Any future alternate source requires separate explicit owner approval and versioning.

## 6. RPT-04 — Normalized Data Quality and Reconciliation Report

Required sections:
1. NIFTY 50 date/OHLC validation.
2. India VIX date/value validation.
3. NIFTY CE/PE contract validation.
4. UDiFF-to-MII contract reconciliation.
5. Underlying-close reconciliation.
6. Native/normalized OI and volume units.
7. Zero-volume/stale-price cases.
8. Missing or non-computable observations.
9. Duplicate/conflict detection.
10. Source provenance and checksums.

Acceptance: every analytical input row can be traced back to an immutable source file and source row/contract key.

## 7. RPT-05 — FSF Diagnostic Report

One row per contract and analysis session, with a selected-expiry view.

Required fields:
- Analysis date, selected expiry, underlying, strike and option type.
- Prior/current OI and absolute/percentage OI changes.
- OI-change percentile/rank and comparison-group size.
- Prior/current premium close and price-quality flag.
- Prior/current spot and time-to-expiry inputs.
- Prior/current implied volatility where computable.
- Pricing-model name/version and carry/rate/dividend assumptions.
- Model-repriced theoretical premium.
- Pricing residual, sign and units.
- Current volume, baseline volume, relative volume and sample size.
- Transaction count if supplied.
- Recent-session consistency values and valid denominator.
- Component scores, component weights and total FSF score.
- Classification: WRITING_CONSISTENT, BUYING_CONSISTENT, UNWINDING, MIXED, INCONCLUSIVE or INSUFFICIENT_DATA.
- Every exclusion, warning and non-computable reason.

Acceptance: the diagnostic can explain the score from raw and derived values; it never says confirmed seller.

## 8. RPT-06 — PPF Diagnostic Report

One row per contract and analysis session, with a selected-expiry view.

Required fields:
- Analysis date, expiry, strike and option type.
- Current OI and OI rank/percentile within the correct expiry/side group.
- Comparison-group size.
- Valid observations out of ten.
- Sessions in which the contract met the concentration criterion.
- First and last available session.
- Persistence measure and version.
- Current OI relative to observed recent maximum/median.
- Latest OI change and unwinding/building status.
- Volume/liquidity quality.
- Component scores, weights and PPF score.
- Classification: PERSISTENT_CONCENTRATION, BUILDING_CONCENTRATION, DECLINING_CONCENTRATION, NEW_OR_SHORT_HISTORY, INCONCLUSIVE or INSUFFICIENT_DATA.
- Missing/newly listed contract warnings.

Acceptance: report clearly distinguishes persistent OI concentration from a proven short/seller position.

## 9. RPT-07 — Combined Candidate Ranking Report

Required fields:
- Analysis date, target session, expiry and option side.
- Strike and contract identity.
- FSF score and valid component coverage.
- PPF score and valid component coverage.
- Combined score and exact combination weights.
- Normalization/model version.
- Distance from previous NIFTY close.
- Expected-move value and convention.
- Liquidity/data-quality status.
- Candidate rank and tie-break explanation.
- Eligibility/exclusion reason.
- Comparison with FSF-only and PPF-only rankings.

Acceptance: a high PPF score cannot hide fresh unwinding; all three scores remain visible.

## 10. RPT-08 — S1/S2/R1/R2 Zone Derivation Report

One row per proposed zone plus a list of rejected candidates.

Required fields:
- Analysis date and target session.
- Previous NIFTY close and India VIX close.
- Selected expiry and auto/manual mode.
- Level: S1, S2, R1 or R2.
- Lower/upper boundary and width in points.
- Midpoint, if the interface uses it.
- Constituent strike(s) and option side.
- FSF, PPF and combined scores.
- Evidence-quality label and reasons.
- Distance from previous close in points.
- Distance in expected-move units and convention.
- Maximum-width constraint and observed strike interval.
- Number of valid source sessions.
- Candidate-selection rank and tie-break.
- Rejected candidate count and reason codes.
- Formula/model version.

Acceptance:
- Every zone is narrow according to the approved width rule.
- Every support is below close and every resistance above close.
- S1/S2 and R1/R2 are ordered correctly.
- No level is forced.
- The report explains why each level exists or is unavailable.

## 11. RPT-09 — Next-Session Outcome Report

For a historical prediction generated after EOD date D, evaluate only the first next valid exchange session. Use its validated official NIFTY 50 daily OHLC. Evaluate every available predicted S1/S2/R1/R2 zone independently; never regenerate or move the predicted zone using target-session data.

Required fields:
- Prediction analysis date and target session date.
- Model/configuration and methodology version.
- Predicted S1/S2/R1/R2 lower/upper boundaries, side and availability status.
- Target NIFTY 50 daily Open, High, Low and Close with source/date validation status.
- Inclusive range-intersection flag for each zone.
- Close location relative to each zone: above, inside/on-boundary or below.
- Exact outcome class and rule/threshold comparison.
- Missing/ambiguous status with reason code.
- Gap-through classification, with support and resistance reported separately.
- Whether more than one zone intersected the day's range; if so, touch order is UNKNOWN from daily OHLC.

Outcome definitions (apply independently to every predicted zone):

Let ZL be the zone lower boundary, ZU its upper boundary, and H/L/C the target-session High/Low/Close.

- **Touch:** H >= ZL AND L <= ZU. Equality at either range boundary counts as an intersection.
- **Support NO_TOUCH:** no intersection and L > ZU; the entire daily range stayed above support.
- **GAP_THROUGH_SUPPORT:** no intersection and H < ZL; the entire daily range traded below support.
- **Resistance NO_TOUCH:** no intersection and H < ZL; the entire daily range stayed below resistance.
- **GAP_THROUGH_RESISTANCE:** no intersection and L > ZU; the entire daily range traded above resistance.
- **TOUCH_CLOSE_HOLD_PROXY — support:** a touch occurred and C > ZU.
- **TOUCH_CLOSE_BREAK_PROXY — support:** a touch occurred and C < ZL.
- **TOUCH_CLOSE_HOLD_PROXY — resistance:** a touch occurred and C < ZL.
- **TOUCH_CLOSE_BREAK_PROXY — resistance:** a touch occurred and C > ZU.
- **TOUCH_CLOSE_INSIDE:** a touch occurred and ZL <= C <= ZU. A close exactly on either boundary is included here; hold/break comparisons are strict.
- **AMBIGUOUS_MISSING_OR_INVALID:** target OHLC is missing, date-mismatched, malformed or inconsistent, or zone boundaries are invalid. Record the reason; never convert this to NO_TOUCH.

Gap-through is intentionally separate from ordinary NO_TOUCH because those outcomes describe opposite sides of the predicted zone. Report counts and denominators separately for support gap-through and resistance gap-through.

These are daily EOD outcome labels/proxies, not an intraday touch sequence or proof of rejection, seller defence or trading success. If multiple zones intersect the same daily range, their touch order is UNKNOWN from daily OHLC. The report must never call these outcomes an intraday win rate. State prominently that the evaluated levels were static prior-EOD references, not live monitoring or live intraday signals; the application does not ingest live prices/OI/order flow or issue live touch/rejection alerts.

## 12. RPT-10 — Backtest Results Report

Required sections:
- Backtest run ID and configuration snapshot.
- Source date range and source-manifest references.
- Included/excluded analysis dates and reasons.
- Analysis-window and baseline conventions.
- Model and formula version.
- Chronological train/validation/test dates.
- Number of prediction dates, eligible levels and unavailable levels.
- S1/S2/R1/R2 coverage by level and overall.
- Ordinary no-touch, touch, close-hold proxy, close-break proxy, close-inside, support gap-through, resistance gap-through and ambiguous counts, each with its denominator.
- Denominators for every percentage.
- Average/median zone width.
- Average/median distance from previous close.
- Distance relative to expected move.
- Results by expiry, CE/PE side, volatility regime and sub-period.
- Daily OHLC limitations and missing target dates.
- Run reproducibility identifiers.
- Runtime, batch count and cancellation/resume status.

Do not report a P&L, Sharpe ratio or trade success rate unless a separate, owner-approved trading rule, entry/exit, stop, slippage, brokerage and execution model is specified. Such a trading strategy is not part of this project baseline.

## 13. RPT-11 — Model Comparison Report

Compare the predeclared candidates on identical chronological dates, selected-expiry conditions, validated data coverage and P01-17 next-session outcome definitions. The report must identify the frozen split boundaries and distinguish training, validation and untouched final-holdout results; a predeclared walk-forward design must list each chronological fold and its role.

Required columns and summaries:
- Model ID/configuration and methodology version.
- Candidate type: FSF+PPF (including the initial 60:40 candidate), maximum-OI/nearest-OI baseline, PPF-only or FSF-only.
- FSF/PPF weights and every varied parameter.
- Analysis lookback; identify 5- and 20-session tests as experimental alternatives, not replacements for the ten-observation operational baseline.
- Premium-residual, volume, persistence and zone-width thresholds.
- Proximity rule, expected-move convention and tested P01-15 multiplier.
- Maximum/average/median zone width.
- Expected prediction count, valid prediction count and coverage, including non-computable/unavailable predictions and reasons.
- Touch and ordinary no-touch counts/rates.
- Favourable and adverse close-side proxy counts/rates.
- Support gap-through and resistance gap-through counts/rates, reported separately.
- Close-inside and ambiguous outcome counts/rates, with ambiguous reasons.
- Sample size and denominator for every reported rate; do not combine distinct P01-17 classes to inflate a headline metric.
- Distance from previous close and distance in expected-move units.
- Results by chronological period and volatility regime.
- Training, validation and untouched final-holdout metrics separately; include exact date boundaries and evaluation protocol.
- Baseline comparisons on identical samples and coverage.
- Sensitivity/stability observations across weights, lookbacks, thresholds, zone widths and the ten expected-move/proximity combinations.
- Selection rationale, limitations, data-coverage caveats and whether the result is `NO_CLEAR_WINNER`.

Acceptance: do not select a model solely from an in-sample score, touch rate or an unreported subset of dates. Consider coverage, adverse/gap-through outcomes, zone width and stability together. Freeze the selected configuration before evaluating the untouched final holdout; do not tune against final-holdout results. If evidence is inconclusive, report `NO_CLEAR_WINNER` and retain experimental status.

## 14. RPT-12 — Model Card and Approval Record

Required fields:
- Model ID, version and human-readable name.
- Approval state: experimental, candidate, approved, retired.
- Formula and code commit.
- FSF/PPF/combined weights and parameters.
- Data sources and date range used for validation.
- Train/validation/test split dates.
- Baseline comparisons.
- Performance metrics and sample counts.
- Known limitations and non-computable conditions.
- Supported expiry/session modes.
- Expected use and prohibited interpretation.
- Owner approval date and decision.
- Previous model version and rollback instructions.

The model card is retained locally and may be exported by the user. GitHub may contain a blank template, not a market-data-filled model card.

## 15. RPT-13 — Local Data Deletion Receipt

Required fields:
- Deletion event ID.
- Local timestamp.
- Deletion type: selected source files, selected sessions, selected run, backtest datasets or clear all.
- Counts of source Blobs, normalized rows, session records, analysis runs and backtest records deleted.
- Dependent-data cascade result.
- Remaining local storage estimate, if available.
- Success/failure status.
- Warning that original files in the phone's Downloads folder are outside PWA control.
- Warning that a clear-all operation also removes local receipts unless exported first.

Never include raw report data or personal information. A clear-all receipt may be exported before final deletion if the user wants to keep evidence.

## 16. RPT-14 — Local Backup/Restore Validation Report

Required fields:
- Backup format/version.
- Selected data categories.
- Exported item counts and sizes.
- Integrity/checksum verification.
- Restore test status.
- Duplicate/conflict handling.
- Storage quota check.
- User confirmation that the destination is user-controlled.

The app must not automatically send a backup to a cloud destination. The user chooses the destination using the phone's file picker/share sheet.

## 17. GitHub phase closeout report

Use [PHASE_CLOSEOUT_TEMPLATE.md](PHASE_CLOSEOUT_TEMPLATE.md). It is a development-control report and may include:
- phase/checklist IDs;
- source-code PR and commit links;
- synthetic test results;
- non-market-data build logs;
- redacted screenshots;
- owner approval.

It must not contain NSE report files, normalized market records, strike-level measurements, backtest rows or user exports.

**End of report catalogue.**
