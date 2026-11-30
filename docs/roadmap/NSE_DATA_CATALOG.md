# NSE Data Catalogue and Import Contract

**Version:** 1.7  
**Status:** Owner approval recorded for P01-03 through P01-06 (10+1 session structure, next-session target and official NSE report inventory/download procedure), P01-07 (normalized contract-field policy and seven source-data safeguards), P01-09 (full available selected-expiry strike-range analysis), P01-14 (NIFTY 50 dividend-yield carry input and RBI Treasury Bill auction-yield rate source for European BSM repricing), and P01-15 (India VIX expected-move formula candidates and proximity multiplier test grid). Actual field definitions, source units and date coverage remain subject to real-file audit in Phase 4; source-age and model-parameter validation remain pending.  
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)

---

## 1. Authoritative source policy

The application uses manually imported official NSE EOD files. The source report page and actual file contents are authoritative.

Official starting points:

- NSE F&O historical/current reports: https://www.nseindia.com/all-reports-derivatives
- NSE capital-market/index reports, including historical India VIX: https://www.nseindia.com/all-reports
- NSE Indices historical index data and NIFTY 50 P/E, P/B and dividend-yield history: https://niftyindices.com/reports/historical-data
- NSE F&O circulars archive: https://www.nseindia.com/resources/exchange-communication-circulars
- NSE historical reports, including index and India VIX history: https://www.nseindia.com/resources/historical-reports-capital-market-daily-monthly-archives
- NSE India VIX methodology and historical value entry point: https://www.nseindia.com/static/products-services/indices-indiavix-index
- RBI Treasury Bills: Full Auction Result (official RBI Press Release example, 25 November 2026): https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64040. For each valuation date, retrieve the latest applicable official RBI auction result published on or before that date; search the RBI Press Release archive for `Treasury Bills: Full Auction Result`.
- NSE NIFTY 50 index information: https://www.nseindia.com/static/products-services/indices-nifty50-index
- Official 2026 F&O trading-holiday circular (year-specific example): https://nsearchives.nseindia.com/content/circulars/FAOP71777.pdf. For each calendar year, use that year's official F&O trading-holiday circular and subsequent amendments; do not carry a prior year's calendar forward.
- NSE circular on daily MII contract-file dissemination (effective 5 February 2024): https://nsearchives.nseindia.com/content/circulars/MSD60315.pdf.
- NSE circular describing separate NSE-exclusive and NSE/BSE F&O MII contract-file website variants (effective 13 April 2026): https://nsearchives.nseindia.com/content/circulars/FAOP73629.pdf.

The report catalogue currently exposes the UDiFF Common Bhavcopy Final ZIP, MII contract files, participant-wise OI, participant-wise trading volume, daily settlement prices, daily volatility and related F&O reports. The old Common Bhavcopy format is marked discontinued from July 2024; do not build the importer around the discontinued format.

**No automatic scraping or undocumented data endpoint is part of this baseline.** The user downloads official files and imports them through the PWA. A later acquisition change requires a separate owner-approved data-use review.

## 2. Report inventory and priority

| Source ID | Exact official report/source | Classification | Purpose | Download rule |
|---|---|---|---|---|
| SRC-01 | F&O - UDiFF Common Bhavcopy Final (zip) | Core | Contract-level NIFTY CE/PE EOD premium, OI, change in OI and volume | One final file for each of the 11 required F&O sessions |
| SRC-02 | F&O-MII - Contract File (.gz) (NSE Exclusive contract) | Core | Date-specific contract identity, instrument, expiry, strike, CE/PE and lot/quantity metadata | One date-matched file for each of the 11 sessions where the historical file is available; disclose gaps |
| SRC-03 | Historical Index Data — NIFTY 50 | Core | Official NIFTY 50 daily OHLC and close | One date-range CSV covering all signal-input dates and backtest target dates |
| SRC-04 | Historical Data - India VIX | Core for the standard volatility-aware run | Market-wide volatility context and expected-move input | One date-range CSV covering all signal-input dates and backtest target dates |
| SRC-05 | F&O - Participant wise Open Interest (csv) | Supplementary; excluded from routine run | Aggregate participant-category positioning context only | Do not download unless a separately approved market-context feature requires it |
| SRC-06 | F&O - Participant wise Trading Volumes (csv) | Supplementary; excluded from routine run | Aggregate participant-category activity context only | Do not download unless a separately approved market-context feature requires it |
| SRC-07 | F&O - Daily Settlement Prices | Conditional diagnostic | Separate settlement-price cross-check | Download only for an approved reconciliation test; never substitute for UDiFF closing premium |
| SRC-08 | F&O - Daily Volatility | Conditional diagnostic | Additional volatility diagnostic after schema audit | Download only for an approved feature; never substitute for India VIX or contract-specific IV |
| SRC-09 | F&O-MII - Spd Contract File (.gz) | Excluded from first release; future conditional | Spread-contract metadata | Do not download for current single-option-contract analysis |
| SRC-10 | Official NSE F&O trading-holiday circulars and special-session notices | Core calendar reference | Validate actual F&O sessions, holidays and next target session | Obtain each relevant calendar-year circular plus later applicable amendments/notices |
| SRC-11 | NIFTY 50 historical P/E, P/B and Dividend Yield values (select Div Yield) | Approved pricing/carry input under P01-14 | Date-matched annualized NIFTY 50 index-level dividend-yield proxy for European BSM dividend carry (q) | Manually import the official NIFTY 50 `Div Yield %` history for required signal dates; preserve source/date; no future values or forward-fill; missing/invalid date makes residual non-computable |
| SRC-12 | RBI - Treasury Bills: Full Auction Result (91-day, 182-day and 364-day) | Approved external supporting pricing input under P01-14 | Risk-free-rate proxy for European BSM repricing using RBI published weighted-average YTM (WAY) | Manually retain the official result published on or before each valuation date; use 91-day as a flagged short-tenor proxy below 91 days, interpolate only between bracketing tenors from 91–364 days, never extrapolate beyond 364 days; disclose rate age and mark stale/unsupported input non-computable |

### 2.1 Core-source rule

A standard full volatility-aware run requires validated SRC-01, SRC-02, SRC-03 and SRC-04 for the required dates, plus a valid SRC-10 calendar. If India VIX is missing or invalid, the standard full run is blocked; a degraded mode is not approved by P01-06 and requires a separate owner decision. No missing file or field may be reconstructed, forward-filled or replaced with a different report.

### 2.2 Download workflow and exact steps

All acquisition is manual from official NSE pages. Do not implement scraping, undocumented endpoints or automatic downloads.

**A. UDiFF Bhavcopy and F&O-MII contract files**

Official page: https://www.nseindia.com/all-reports-derivatives

1. Open the page and select the Historical Reports view.
2. Select the Futures & Options report group/segment.
3. Set the required report date.
4. Select only the exact report names:
   - `F&O - UDiFF Common Bhavcopy Final (zip)`
   - `F&O-MII - Contract File (.gz) (NSE Exclusive contract)`
5. Use the page's download control. Do not select all reports and do not download intraday SPAN/margin files.
6. Repeat for every required valid F&O session. Keep each original ZIP/GZ unchanged.

For SRC-02, use the date-matched contract file for each session where it is historically available. NSE's public F&O contract-file dissemination began in February 2024; separate NSE-exclusive and NSE/BSE variants were displayed from 13 April 2026. For dates before the split, use only the date-specific historical NSE contract file whose provenance and scope can be verified. If a dated file is unavailable, record a contract-master coverage gap; do not use today's master to reconstruct a historical contract universe. The older single file may be used only after confirming it represents the required NSE contract universe for that date.

**B. NIFTY 50 historical OHLC**

Preferred official NSE Indices page: https://niftyindices.com/reports/historical-data

1. Select the Historical Index Data report.
2. Select the appropriate broad-based index type/sub-index type.
3. Search for and select exactly `NIFTY 50`.
4. Set From and To dates covering the oldest baseline/input session through the latest required target-outcome session.
5. Submit and download using the CSV format link.

Alternative official NSE page: https://www.nseindia.com/all-reports — open Historical Reports, find Indices > Historical Index Data, enter the same date range, view the data and download the CSV. Reconcile the index name and dates; do not use NIFTY futures or an adjusted proxy.

**C. India VIX historical data**

Official NSE page: https://www.nseindia.com/all-reports

1. Open Historical Reports and locate `Historical Data - India Vix` under Indices.
2. Enter the required From and To dates.
3. Select View Data.
4. Download the resulting CSV using the page's Multiple file Download control.
5. Verify the file dates and retain the original CSV.

**D. F&O calendar and special-session notices**

1. Open the official NSE Exchange Communication Circulars page: https://www.nseindia.com/resources/exchange-communication-circulars.
2. Search for the F&O department's annual `Trading holidays for the calendar year YYYY` circular.
3. Download the original circular PDF for each year in the analysis/backtest period.
4. Check later F&O notices for changes, unscheduled openings/closures and special/Muhurat sessions. Download and retain relevant amendments.
5. Do not use the Capital Market (CM) holiday circular as a substitute for the F&O calendar.

**E. Conditional sources — only after the feature is approved**

- NIFTY 50 dividend yield: https://niftyindices.com/reports/historical-data. Select the P/E, P/B & Div.Yield values report, choose `NIFTY 50`, choose the date range, select `Div Yield`, submit and download CSV. Use only if P01-14 approves dividend yield as a carry input.
- F&O Daily Settlement Prices and F&O Daily Volatility: on the F&O Historical Reports page, select the exact report and date. Download only for a specified approved diagnostic. These are not replacements for Bhavcopy close, India VIX or contract IV.

### 2.3 Routine daily download quantity

For one analysis date D, use 10 analysis observations plus the separate baseline: 11 valid F&O sessions in total.

- SRC-01: 11 daily UDiFF Final ZIP files, one per valid session.
- SRC-02: up to 11 date-matched MII contract files, one per session where historically available; show gaps explicitly.
- SRC-03: one NIFTY 50 date-range CSV covering the 11 input sessions and the next target session when target outcomes are required.
- SRC-04: one India VIX date-range CSV covering the 11 input sessions.
- SRC-10: relevant yearly F&O holiday circulars and applicable special-session notices.

For a historical backtest, extend SRC-01 through SRC-04 across the full local archive, including sufficient earlier sessions for each 10+1 signal window and the next valid session after each analysis date for outcome measurement. Do not confuse the routine 11-session input with the longer backtest history.

### 2.4 Approved pricing-model carry inputs (P01-14)

The European BSM premium-repricing residual uses two additional official historical inputs:

**SRC-11 — NIFTY 50 historical dividend yield**
- On the official NSE Indices historical-data page (https://niftyindices.com/reports), select `P/E, P/B & Div.Yield values`, choose `NIFTY 50`, select `Div Yield`, and download the required date range.
- Use the published `Div Yield %` as an annualized index-level carry proxy, not an exact forecast of future constituent dividends.
- Use only values available on or before the valuation date. Do not forward-fill missing dates; a missing/invalid required input makes the residual non-computable.

**SRC-12 — RBI Treasury Bill auction yields**
- Official source: RBI Press Releases, report title `Treasury Bills: Full Auction Result`. The 25 November 2026 result is an example of the published format (https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64040).
- Retain the 91-day, 182-day and 364-day weighted-average YTM (WAY) observations and source/publication date. Preserve cut-off YTM as a diagnostic, not the primary selected rate.
- Use only auction results published on or before the valuation date. Record rate age and the selected tenor/yield.
- For remaining maturity below 91 days, use the 91-day yield as an explicitly flagged short-tenor proxy (`RATE_TENOR_PROXY`); for 91–364 days, interpolate linearly only between available bracketing tenor observations; do not extrapolate beyond 364 days.
- A maximum acceptable rate-age threshold remains to be established through historical source-coverage audit. Once defined, a rate older than that threshold is stale and makes the residual non-computable.
- RBI T-Bill yields are a discrete-tenor proxy, not a full daily zero-coupon curve. Report the proxy/interpolation method and its limitations in every relevant diagnostic.

These are manually acquired supporting pricing inputs. They do not change the approved NSE EOD market-data source policy, permit automatic scraping or send any market data to a server.

### 2.6 Approved India VIX expected-move and proximity use (P01-15)

SRC-04 (official India VIX history) supplies the annualized market-wide volatility input for the next-session proximity experiment. Use only the validated analysis-date D value; do not forward-fill or substitute a missing value. The standard volatility-aware run remains blocked when the required India VIX value is missing or invalid.

The owner approved two expected-move comparison formulas:
- Calendar-day candidate: `S_D × (VIX_D / 100) × sqrt(Δcalendar_days / 365)`, using actual elapsed calendar days from analysis EOD to target-session EOD.
- Trading-session candidate: `S_D × (VIX_D / 100) × sqrt(N_trading_sessions / 252)`, using actual valid exchange sessions in the forecast horizon.

For each method, compare proximity multipliers `0.50, 0.75, 1.00, 1.25, 1.50` (ten total formula/multiplier combinations). Apply the resulting symmetric proximity band only after full selected-expiry chain discovery, validation and coverage accounting. The expected move is an approximation, not a guaranteed range or probability; no final method/multiplier winner is selected under P01-15. Retain all calculation inputs, boundaries, candidate counts and excluded candidates for audit.

### 2.5 Supplementary participant-report rule

Participant-wise OI and participant-wise volume are aggregate category reports. They are not strike-level participant disclosures and do not identify the aggressor of a trade. They may appear in a separate broad market-context panel only after schema validation. They must never be used to assign an FII/client/proprietary seller to a particular NIFTY strike.

## 3. SRC-01 — UDiFF Common Bhavcopy Final (ZIP)

### 3.1 Import frequency and coverage

- One final report per valid F&O trading date.
- File naming observed on the NSE report page follows a pattern similar to `BhavCopy_NSE_FO_0_0_0_YYYYMMDD_F_0000.csv.zip`; naming is a hint, not proof of the file date.
- The business/trade date inside the CSV is authoritative and must agree with the selected report date after the audited date convention is applied.
- The ZIP member must be a valid CSV with the expected schema.
- Keep the original ZIP unchanged and compute its SHA-256 before parsing.

### 3.2 Expected fields to map during schema audit

The UDiFF format uses ISO-style headers. The following are expected field names to test against the actual downloaded NSE file; the importer must not assume every version contains every optional field.

| Source field (expected) | Normalized meaning | Required use |
|---|---|---|
| `TradDt` and/or `BizDt` | Trade/business date | Date validation |
| `Sgmt` | Segment | F&O filtering |
| `Src` | Source | Provenance |
| `FinInstrmTp` | Instrument type | Index-option filtering |
| `FinInstrmId` | Exchange instrument/contract ID | Contract identity |
| `TckrSymb` | Symbol/underlying | Filter NIFTY |
| `XpryDt` | Original expiry | Expiry grouping |
| `FininstrmActlXpryDt` | Actual/revised expiry, if supplied | Expiry validation |
| `StrkPric` | Strike price | Strike grouping |
| `OptnTp` | CE/PE | Side separation |
| `OpnPric` | Open premium | Diagnostics |
| `HghPric` | High premium | Data quality |
| `LwPric` | Low premium | Data quality |
| `ClsPric` | Closing premium | Primary EOD premium input |
| `LastPric` | Last traded price | Staleness cross-check |
| `PrvsClsgPric` | Previous close | Cross-check |
| `UndrlygPric` | Underlying price | Reconciliation/diagnostics |
| `SttlmPric` | Settlement price | Separate cross-check, not a replacement for close |
| `OpnIntrst` | Open interest | Positioning |
| `ChngInOpnIntrst` | Change in open interest | Fresh positioning |
| `TtlTradgVol` | Total traded volume | Activity/liquidity |
| `TtlNbOfTxsExctd` | Number of transactions, if supplied | Activity/staleness |
| `NewBrdLotQty` | New/current board lot quantity, if supplied | Contract-unit check |
| `TtlTrfVal` | Turnover value, if supplied | Optional cross-check |

### 3.3 Filtering

The parser must identify NIFTY index options using the combination of audited symbol, segment, instrument type, option type and MII contract metadata. Do not rely only on `TckrSymb=NIFTY`, because the same symbol may have futures and other instrument types.

The actual allowed `FinInstrmTp` value(s) must be confirmed against the official file and contract master during Phase 4. Do not hardcode a remembered code without a real-file test.

Retain every valid available strike across the entire listed strike range for the selected expiry. Do not truncate discovery, import or coverage assessment to ATM, nearby strikes, a fixed number of strikes or a fixed pre-analysis price-distance band. Reconcile the available selected-expiry MII contract universe against the daily UDiFF rows. Record missing/invalid contract rows and unavailable fields explicitly; never fabricate data or turn absent rows into zero. Any approved candidate-distance or liquidity filter is applied only after the full-chain coverage assessment.

## 4. SRC-02 — F&O-MII Contract File (.gz)

Purpose:
- Validate each NIFTY option contract.
- Resolve available expiries for the selected analysis date.
- Validate strike, option side, instrument type/identifier and contract metadata.
- Validate lot-size or contract quantity convention.
- Detect contract changes, actual expiry adjustments and new listings.

Requirements:
- Import the dated contract file for each observation date where historically available; the D-date contract file alone does not prove which contracts were present on earlier dates in the ten-observation window.
- For the selected analysis date only, a previous-valid-session contract file may be used as a fallback when the D-date file is unavailable, but only after contract-by-contract verification against D's UDiFF rows proves that each used contract is valid for D; show a visible fallback warning.
- Do not use that fallback to claim historical contract-master coverage for earlier observation dates or backtest dates. Mark historical contract-master coverage gaps explicitly.
- Never infer expiry based solely on a weekly/monthly weekday rule.
- Build the eligible expiry list from contracts actually present in the verified data.
- Default to the minimum eligible expiry strictly later than the analysis date.
- Manual selection is restricted to other eligible expiry dates in the verified local data.
- For historical backtesting, use contract metadata available as of that historical analysis date. Do not use a current contract master to reconstruct past availability.
- Store source filename/hash, date, schema version and fallback status.

## 5. SRC-03 — Historical Index Data: NIFTY 50

Required normalized fields:
- Trade date.
- Open.
- High.
- Low.
- Close.
- Source report reference and file hash.

Rules:
- Use the official NIFTY 50 index, not NIFTY futures, ETFs or an adjusted proxy.
- The official close is the reference for distance-to-close, support/resistance side validation and option underlying-close reconciliation.
- Validate OHLC coherence and uniqueness of date.
- Do not substitute a third-party finance website or GitHub dataset for missing NSE index history.
- Report missing dates explicitly.

## 6. SRC-04 — Historical Data: India VIX

Required normalized fields:
- Trade date.
- Open/high/low/close where provided.
- Source file and hash.

Use:
- Volatility context.
- Versioned expected-move/proximity feature.
- Volatility-regime grouping for backtesting.

Limitations:
- India VIX is an index-level measure of the market's near-term expected volatility, annualized and based on NIFTY option prices; NSE describes its horizon as the next 30 calendar days.
- It is not a per-strike implied volatility.
- It does not reveal whether calls or puts were sold.
- Do not use India VIX as a substitute for contract-specific IV in the option repricing residual.
- Missing VIX must produce a warning or block the full volatility-aware mode according to the approved mode; never forward-fill or fabricate a value.

## 7. Conditional and supplementary reports

### 7.1 Participant-wise OI
- Validate actual columns and report date.
- Use only aggregate participant-category positioning that the file explicitly provides.
- Keep index and stock derivative categories separate if the report allows.
- Use as separate context, not as a strike-level signal.
- Never allocate aggregate participant positions across strikes.

### 7.2 Participant-wise trading volume
- Validate actual columns and report date.
- Use only aggregate category activity.
- Do not infer direction or individual-strike seller identity.
- Keep distinct from contract-level UDiFF volume.

### 7.3 Daily settlement prices and daily volatility (conditional only)
- Use only after their schema and coverage are audited.
- Retain as supplementary cross-checks.
- Do not silently substitute settlement price for UDiFF close or daily volatility for India VIX.

## 8. Ten-session EOD operational window and backtest coverage contract

### 8.1 Daily analysis

For selected analysis date D, the owner-selected candidate operational window is intended to generate static reference levels for use during the next eligible session. It is not a live intraday seller-detection or live OI-refresh system. The earlier 22-session (17 + 4 + 1) split is not the routine daily signal window; changing this decision requires an owner-approved, versioned change record.

For selected analysis date D:
- Ten analysis observations: D and the nine previous valid NSE F&O/index sessions, as explicitly approved under P01-03.
- One immediately preceding valid NSE F&O/index session is the separate calculation baseline for the oldest observation in the ten-session window, as explicitly approved under P01-04; it is additional to and not counted among the ten observations.
- If the baseline report/data is unavailable or invalid, do not invent or forward-fill it. Mark only the affected baseline-dependent features for the oldest observation non-computable and disclose the coverage/quality limitation.
- Target session: the next valid NSE trading session after D. Generate fixed reference zones after D's EOD reports are validated, for use during that target session; they are not live intraday signals or live-updating levels.
- The ten-session window plus the separate baseline is the daily operational signal input only. Backtesting still requires a materially longer local history and chronological evaluation.
- Every date in the selected analysis window must have required core reports for a full-coverage run.
- Report per-source coverage independently. Ten dates in a file list do not mean ten valid sessions unless every required file passes validation.

### 8.2 Historical backtesting

For every simulated analysis date D:
- Use only data at or before D to calculate the prediction.
- Use ten analysis sessions ending at D plus the separate earlier calculation baseline where available; do not count the baseline as an analysis observation.
- Use the next valid session after D as the target session for the generated intraday reference levels and only for outcome labels in backtesting. Daily OHLC outcomes remain range-intersection/close-location proxies, not intraday touch-order or rejection evidence.
- Do not use future contract masters, revised data or next-session information to choose expiry or calculate the prediction.
- A backtest archive must include enough earlier sessions for the first test date's ten-session window plus baseline and enough later sessions for the target outcomes.
- Missing report dates are not reconstructed from third-party datasets.

## 9. File import, provenance and validation rules

For every imported report record:

- Original filename.
- Report type.
- Report date as selected.
- Date found inside file.
- File size in bytes.
- SHA-256.
- ZIP/GZIP member names.
- Header/schema version.
- Row count.
- Filtered NIFTY option row count where relevant.
- Duplicate count.
- Invalid/missing numeric count.
- Missing field list.
- Source unit and normalized unit.
- Contract reconciliation result.
- Validation status and warnings.
- Local import timestamp.
- Parser version.

Validation status:
- `VALID`: all blocking checks passed.
- `WARNING`: safe to retain but a non-blocking limitation is disclosed; use in full analysis only if the approved rule permits.
- `REJECTED`: do not use for calculations.
- `NOT_APPLICABLE`: report is supplementary/not used for the selected mode.

Reject:
- HTML or error pages disguised as data files.
- Wrong date or wrong report type.
- Unknown schema version without an approved mapping.
- Required columns missing.
- Duplicate contract identifiers that cannot be reconciled.
- Invalid strike, expiry, option type or instrument identity.
- Negative OI/volume where impossible under audited source rules.
- Unverified unit conversions.
- Conflicting duplicate source files with different checksums unless the user explicitly chooses a validated final file and the discrepancy is recorded.

Do not reject zero-volume rows solely because volume is zero; retain and mark the premium as potentially stale/non-computable.

## 10. Unit and schema audit — mandatory before analytics

No implementation may assume:
- OI is in lots, contracts or underlying units;
- volume is in the same unit as OI;
- change in OI uses the same unit as current OI;
- strike price uses the same scale in UDiFF and MII;
- lot size is static across contract dates;
- expiry fields always match without adjustment.

Phase 4/6 must inspect actual official file headers and known contract rows, document unit semantics from an official specification or source validation, and create tests proving conversions. Preserve raw and normalized values separately.

### 10.1 Owner-approved normalized-field and source-unit policy (P01-07, 30 November 2026)

The owner approved the following seven safeguards. They define the import/normalization policy; they do not assert that the actual NSE file units have already been verified.

1. **Preserve original source values.** Keep the original value exactly as received, the source field name, source file/report date, row provenance, schema version and file hash. Store any parsed or normalized value separately; never overwrite the raw value.
2. **Audit units independently.** Verify the source unit and meaning of `OpnIntrst` (OI), `ChngInOpnIntrst` (change in OI) and `TtlTradgVol` (volume) separately against the official field definitions and real files. Do not assume volume and OI share a unit, or assume the change-in-OI unit without evidence.
3. **Use date-specific lot size.** Resolve lot/market-lot quantity from the contract metadata applicable to that contract and date. Do not apply today's lot size to historical observations.
4. **Keep CE and PE separate.** Never aggregate, normalize or calculate one option side using the other side's contract observations.
5. **Keep expiries separate.** Never combine weekly and monthly expiries or carry values across expiries.
6. **Missing is not zero.** A missing field, missing report or missing contract row remains missing/unknown. An explicitly reported numeric zero remains zero; do not manufacture a zero for absence.
7. **Do not guess conflicting mappings.** If UDiFF and MII identifiers or contract attributes conflict, do not force a join or infer a replacement contract. Flag the mismatch and exclude the affected record/calculation until reconciled.

For every normalized value, retain the native source value and unit, normalized value and unit (only when justified), conversion factor and conversion-rule version (if a conversion is applied), and validation status. An unknown or unverified unit blocks every calculation that depends on that unit. The actual UDiFF/MII schema, field meanings, unit conventions and conversion tests must be documented against downloaded official files before analytics use.

## 11. SRC-10 — Date and F&O holiday reference

- Maintain an exchange calendar dataset with source URL, calendar year, publication date, imported/verified date and checksum where applicable.
- Separate F&O/derivatives holidays and special sessions from other NSE segments if their schedules differ.
- Do not assume all weekdays are trading days.
- Validate selected historical dates against both calendar and actual required report availability.
- For the target next session, use the current approved calendar. If the calendar is stale or missing, show that the target date cannot be confidently resolved.
- A Muhurat/special session is a valid session only when the official calendar/session notice and the relevant EOD reports support it.

## 12. Data retention and locality

- All imported report Blobs and parsed records live in IndexedDB on the user's phone.
- No data upload to GitHub, Render, remote APIs, telemetry or analytics.
- GitHub contains this catalogue and code only.
- Render hosts static assets only.
- Deleting imported files must not silently delete normalized data; clearing all application data must delete every market-data-derived record.
- The original phone Downloads copy is outside browser storage and must be deleted by the user through the phone's file manager.

**Owner approval (P01-06, 30 November 2026):** The owner approved the core, conditional and supplementary source inventory and the manual download procedure above.

**Owner approval (P01-07, 30 November 2026):** The owner approved the seven normalized-field/source-unit safeguards in Section 10.1. This is approval of the policy only; the actual source-unit/schema audit and validation tests remain outstanding. No analytical formula or source-unit value has been approved by assumption.

**Owner approval (P01-09, 30 November 2026):** The owner approved full available strike-range analysis for the selected expiry, without ATM-only, fixed-strike-count or fixed pre-analysis distance truncation. Coverage must include missing/invalid contract reporting; later candidate filters cannot erase coverage gaps.

**End of NSE data catalogue.**
