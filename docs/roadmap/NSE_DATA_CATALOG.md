# NSE Data Catalogue and Import Contract

**Version:** 1.1  
**Status:** Owner direction recorded for next-session intraday reference levels and the candidate 10+1 operational window; full Phase 1 data-contract approval pending. Confirm exact headers and units with actual official files during Phase 4.  
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)

---

## 1. Authoritative source policy

The application uses manually imported official NSE EOD files. The source report page and actual file contents are authoritative.

Official starting points:

- NSE F&O reports: https://www.nse.in/all-reports-derivatives
- NSE historical reports, including index and India VIX history: https://www.nseindia.com/resources/historical-reports-capital-market-daily-monthly-archives
- NSE India VIX methodology and historical value entry point: https://www.nseindia.com/static/products-services/indices-indiavix-index
- NSE NIFTY 50 index information: https://www.nseindia.com/static/products-services/indices-nifty50-index
- NSE F&O 2026 holiday circular (year-specific example): https://nsearchives.nseindia.com/content/circulars/FAOP71777.pdf. For each new calendar year, use that year's official NSE F&O trading-holiday circular; do not carry a prior year's calendar forward.

The report catalogue currently exposes the UDiFF Common Bhavcopy Final ZIP, MII contract files, participant-wise OI, participant-wise trading volume, daily settlement prices, daily volatility and related F&O reports. The old Common Bhavcopy format is marked discontinued from July 2024; do not build the importer around the discontinued format.

**No automatic scraping or undocumented data endpoint is part of this baseline.** The user downloads official files and imports them through the PWA. A later acquisition change requires a separate owner-approved data-use review.

## 2. Report inventory and priority

| ID | Official report/source | Priority | Purpose | Required for full run? |
|---|---|---|---|---|
| NSE-01 | F&O UDiFF Common Bhavcopy Final (ZIP) | Core | Per-contract NIFTY CE/PE EOD observations | Yes |
| NSE-02 | F&O-MII Contract File (.gz) | Core | Contract identity, expiry, strike, option type, lot-size/contract metadata | Yes |
| NSE-03 | Historical Index Data — NIFTY 50 | Core | Official NIFTY spot/index daily OHLC and close | Yes |
| NSE-04 | Historical Data — India VIX | Core for full volatility-aware mode | Daily volatility context and expected-move scaling | Yes for full mode; explicitly degraded mode only if owner approves |
| NSE-05 | F&O Participant-wise Open Interest (CSV) | Supplementary | Broad participant-category index/stock futures/options positioning context | No |
| NSE-06 | F&O Participant-wise Trading Volumes (CSV) | Supplementary | Broad participant-category trading activity context | No |
| NSE-07 | F&O Daily Settlement Prices (CSV) | Supplementary | Cross-check settlement prices and contract values | No |
| NSE-08 | F&O Daily Volatility (CSV) | Supplementary | Additional volatility cross-check after schema audit | No |
| NSE-09 | F&O-MII Spd Contract File | Optional/conditional | Spread-contract metadata if a later approved feature requires it | No |
| NSE-10 | Official NSE F&O trading holiday/calendar circular | Core resolver reference | Validate holidays, special sessions and target next session | Yes for calendar-aware mode |

### 2.1 Core-report rule

A full seller-footprint run requires validated NSE-01, NSE-02, NSE-03 and NSE-04 for the required dates, plus a valid session calendar. A separate degraded mode may be implemented only if approved in Phase 1; it must clearly state which volatility-dependent outputs are unavailable and must not silently substitute values.

### 2.2 Supplementary participant-report rule

Participant-wise OI and participant-wise volume are aggregate category reports. They are not strike-level participant disclosures and do not identify the aggressor of a trade. They may appear in a separate broad market-context panel only after schema validation. They must never be used to assign an FII/client/proprietary seller to a particular NIFTY strike.

## 3. NSE-01 — UDiFF Common Bhavcopy Final (ZIP)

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

Retain every valid available strike for the selected expiry. Do not truncate to ATM or a fixed number of strikes.

## 4. NSE-02 — F&O-MII Contract File (.gz)

Purpose:
- Validate each NIFTY option contract.
- Resolve available expiries for the selected analysis date.
- Validate strike, option side, instrument type/identifier and contract metadata.
- Validate lot-size or contract quantity convention.
- Detect contract changes, actual expiry adjustments and new listings.

Requirements:
- Import the dated contract file for the analysis date where available.
- If the same-date contract file is unavailable, permit only a documented previous-session fallback when the file is verified and the contract is valid for the analysis date; show a visible fallback warning.
- Never infer expiry based solely on a weekly/monthly weekday rule.
- Build the eligible expiry list from contracts actually present in the verified data.
- Default to the minimum eligible expiry strictly later than the analysis date.
- Manual selection is restricted to other eligible expiry dates in the verified local data.
- For historical backtesting, use contract metadata available as of that historical analysis date. Do not use a current contract master to reconstruct past availability.
- Store source filename/hash, date, schema version and fallback status.

## 5. NSE-03 — Historical Index Data: NIFTY 50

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

## 6. NSE-04 — Historical Data: India VIX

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

## 7. Supplementary NSE reports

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

### 7.3 Daily settlement prices and daily volatility
- Use only after their schema and coverage are audited.
- Retain as supplementary cross-checks.
- Do not silently substitute settlement price for UDiFF close or daily volatility for India VIX.

## 8. Ten-session EOD operational window and backtest coverage contract

### 8.1 Daily analysis

For selected analysis date D, the owner-selected candidate operational window is intended to generate static reference levels for use during the next eligible session. It is not a live intraday seller-detection or live OI-refresh system. The earlier 22-session (17 + 4 + 1) split is not the routine daily signal window; changing this decision requires an owner-approved, versioned change record.

For selected analysis date D:
- Ten analysis observations: D and the nine previous valid NSE F&O/index sessions.
- Baseline (P01-04, owner-approved 30-Nov-2026): use the immediately preceding valid NSE F&O/index session before the earliest of the ten analysis observations. It is separate and is not counted among the ten.
- If the baseline is unavailable or invalid, do not invent or forward-fill it. Mark only the earliest observation's baseline-dependent change features non-computable and disclose the coverage/quality limitation; later consecutive-session changes may still be calculated when their required inputs are valid.
- Target session (P01-05, owner-approved 30-Nov-2026): the next valid NSE trading session after D. Generate fixed reference zones after D's EOD reports are validated, for use during that target session; they are not live intraday signals or live-updating levels.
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

## 11. Date and holiday reference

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

**End of NSE data catalogue.**
