# Analytical Engine Specification — FSF, PPF and NIFTY Zones

**Version:** 2.8  
**Status:** Owner approval recorded for P01-02 (writing-consistent inference only; no confirmed seller identity), P01-03 and P01-04 (10 analysis sessions plus one separate baseline), P01-05 (next valid NSE session as fixed-level target), P01-07 (normalized contract-field policy and source-data safeguards), P01-10 (FSF candidate components/weights), P01-11 (PPF candidate components/weights), P01-12 (60:40 FSF/PPF combined-score baseline candidate), P01-13 (comparable-group normalization and strict missing-data policy), P01-14 (European BSM repricing and official rate/carry source policy), P01-15 (calendar/trading-session expected-move candidates and proximity-multiplier test grid), P01-16 (selected-expiry, adjacent-strike zone construction and level ranking), P01-17 (next-session daily OHLC outcome labels and gap-through separation), and P01-18 (permanent first-release EOD-only/static-reference limitations); remaining Phase 1 methodology approval pending.
**Parent:** [Master Roadmap](MASTER_ROADMAP.md)  
**Companion:** [NSE Data Catalogue](NSE_DATA_CATALOG.md)

---

## 1. Purpose and strict interpretation

The engine produces NIFTY support/resistance reference zones from official EOD data after the selected session closes, for use during the next eligible session. It has two independent evidence engines. These are prior-EOD-derived reference levels, not live intraday signals or live seller-detection outputs:

- **FSF — Fresh Seller Footprint:** measures fresh option-contract changes that are *consistent with* writing activity.
- **PPF — Persistent Positioning Footprint:** measures the size and persistence of existing open-interest concentrations.

The engines must remain separate until the combined-ranking stage.

### What this engine can and cannot establish

- OI is the count of outstanding contracts. Each open contract has both a long and a short side.
- An increase in OI establishes that open positions increased; it does not show which side initiated the trade.
- A decrease in option premium may result from spot movement, time decay, implied-volatility change, hedging, liquidity or order flow.
- EOD Bhavcopy does not expose the aggressor side or the identity of the trader at an individual strike.
- Participant-wise EOD reports are broad participant-category totals and are not a per-strike seller tape.
- Therefore, FSF is a *writing-consistent inference score*, PPF is a *persistent positioning score*, and the combined score is an *evidence-ranking score*. None is a confirmed seller-position measure or a calibrated probability unless separate validation establishes that meaning.
- Daily EOD OHLC can establish whether the next session's range intersected a zone and where the session closed relative to it. It cannot establish which of multiple zones was touched first or prove an intraday rejection path.

**Owner-approved interpretation (P01-02, 30 November 2026):** Official NSE EOD OI, premium repricing, volume and persistence may be combined to rank activity as *writing-consistent*; they cannot identify the trader, prove which side initiated the trade, or establish confirmed seller ownership. OI increase alone and volume alone are insufficient. FSF and PPF remain evidence scores, not confirmed-seller measures, guaranteed outcomes or calibrated probabilities.

The interface, CSV/PDF exports and model cards must use these limitations consistently. Under P01-18, they must also identify the output as static prior-EOD reference zones and must not imply live monitoring, live seller detection, intraday rejection or guaranteed trading levels.

## 2. Time and data conventions

### 2.1 Analysis date and target date

- `analysis_date` is a completed NSE EOD session selected by the user.
- The target is the first valid NSE exchange trading session after `analysis_date`; skip weekends and exchange holidays using the validated official exchange-session calendar. The resulting zones are intended for use as intraday reference levels during that target session.
- Generate the levels only after the completed EOD data for `analysis_date` is available. Freeze the resulting levels for the entire target session: no live OI refresh, live-market input or intraday recalculation is permitted.
- In backtests, target-session data is strictly for outcome evaluation; it must never generate, revise or select that session's signal levels.
- The owner-approved ten-observation analysis window is `analysis_date` plus the previous nine valid NSE F&O/index sessions.
- One immediately preceding valid NSE F&O/index session is the separate calculation baseline for the oldest observation in the ten-session window. It is additional to, and not counted among, the ten observations.
- If the baseline report/data is missing or invalid, only the affected baseline-dependent features for the oldest observation remain non-computable; do not impute or forward-fill them.
- The previously discussed 22-session (17 + 4 + 1) split is not the selected routine daily signal window. A change requires an owner-approved, versioned decision.
- The levels are static EOD-derived references; this specification does not include live intraday data, live OI refresh or live seller detection.
- For every backtest simulation date D, only data available on or before D may affect the signal. The next valid exchange session is used only for outcome measurement.

**Owner-approved target-session rule (P01-05, 30 November 2026):** The target is the first valid NSE exchange session after D, with weekends and exchange holidays skipped. Levels are fixed from D's completed EOD data for the whole target session. No live OI refresh or intraday recalculation is allowed; target-session data is reserved for backtest outcome evaluation only.

**Owner-approved EOD-only operating boundary (P01-18, 30 November 2026):** The engine runs only after the selected analysis date's official EOD inputs are complete. It generates prior-EOD-derived reference zones for the first next valid exchange session, then freezes those exact boundaries for that entire target session. The application may show the static zones during the session, but it does not ingest or monitor live NIFTY/index prices, option prices, OI, ticks, order flow or third-party chart data. No live refresh, intraday recalculation, live seller detection or touch/rejection alerts are part of the first release. The user may independently compare the displayed fixed levels with an external live chart; this does not authorize the application to consume that live data.

Daily NIFTY OHLC may be used after the target session to apply the P01-17 outcome labels: inclusive daily-range intersection and close location relative to each fixed zone. Daily OHLC cannot reveal the intraday path, which zone was touched first, the first-touch sequence, whether price rejected the zone intraday, whether any seller defended it, or the aggressor/order-flow direction. FSF/PPF remain EOD evidence scores and never prove seller identity or live seller activity. The UI, exports and reports must identify the levels as static prior-EOD estimates/reference zones, not live signals, guaranteed levels or intraday monitoring outputs.



**Owner-approved contract-data safeguards (P01-07, 30 November 2026):** Preserve raw NSE values; independently audit OI, change-in-OI and volume units; use date-specific lot size; keep CE/PE and expiries separate; keep missing values distinct from zero; and never guess a UDiFF/MII contract mapping when source details conflict. Actual field/unit meanings must be established from official documentation and real files before analytical use.

### 2.2 Contract identity

A contract observation key must be stable and explicit:

`exchange + segment + underlying + instrument_type + expiry + strike + option_type + instrument_id + trade_date`

The exact key and instrument-type filters must be confirmed against the official NSE UDiFF and MII schemas during the data audit. Do not assume that a display symbol alone uniquely identifies a contract.

### 2.3 Separation rules

- Calculate CE and PE independently; do not aggregate or normalize one side using the other side's observations.
- Calculate each expiry independently; never combine weekly and monthly expiries or carry values across expiries.
- Do not sum weekly and monthly OI.
- Do not carry OI across a changed contract identifier without an audited continuity rule.
- Do not forward-fill missing observations.
- Audit OI, change in OI and traded-volume units independently; do not assume they share units or compare them until the applicable definitions are verified.
- Resolve lot size from the contract metadata applicable to each contract date; never apply today's lot size to historical observations.
- Preserve original source values, source field names, source units and row provenance separately from any normalized values. Record conversion factors and rule versions where conversions are justified.
- A missing field, report or contract row remains missing, not zero; an explicitly reported zero remains zero.
- If UDiFF and MII identifiers or contract attributes conflict, do not guess or force a mapping; flag and exclude the affected record/calculation until reconciled.

## 3. Required normalized contract observations

For each selected NIFTY option contract and EOD date, the analytical layer requires (where present and valid):

- Trade date and business date.
- Underlying symbol and audited instrument type.
- Instrument identifier.
- Original expiry and actual expiry if separately supplied.
- Strike price.
- Option type (CE/PE).
- Open, high, low, close, last price, previous close and settlement price.
- Underlying price supplied by the source.
- Open interest and change in open interest.
- Traded volume and number of trades, if provided.
- Lot size from the appropriate contract master.
- Source filename, source report date, source SHA-256 and row provenance.
- Source schema version and native units.
- Original source values, source field names, source units, row provenance and file hashes; any normalized values and conversion rules must be stored separately.
- Quality flags: zero volume, stale price, missing baseline, newly listed, illiquid, non-convergent IV, reconciliation warning, missing report.

For NIFTY 50, require official daily OHLC and close. For India VIX, require the official daily close and date for the full volatility-aware mode.

A field missing in the source must remain missing. A derived field must include formula version and all inputs used.

## 4. FSF — Fresh Seller Footprint

### 4.1 Objective

At each strike, expiry, option type and session, quantify new positioning and determine whether the observed EOD combination is consistent with option writing.

FSF is evaluated separately for:
- Put-side writing-consistent activity (candidate support evidence).
- Call-side writing-consistent activity (candidate resistance evidence).



**Owner-approved FSF components and candidate weights (P01-10, 30 November 2026):** The owner approved the four components and initial candidate allocation shown below: Fresh OI build-up 40%; premium repricing residual 30%; relative volume/activity 20%; recent-session consistency 10%. These are experimental baseline weights only, not a validated optimum, confirmed-seller measure or success probability. Alternative allocations must be compared using the approved chronological backtesting process before selecting a final model. This approval does not finalize component score normalization, missing-component treatment or comparable-group scaling (P01-13), nor the option-pricing model, rate/carry source, IV solver or residual non-computability rules (P01-14).

### 4.2 Components and baseline candidate weights

| Component | Baseline weight | What it measures |
|---|---:|---|
| Fresh OI build-up | 40% | Size and relative strength of positive OI change |
| Premium repricing residual | 30% | Actual premium versus model repricing after spot/time effects |
| Relative volume/activity | 20% | Whether meaningful trading activity accompanied the change |
| Recent-session consistency | 10% | Whether writing-consistent evidence repeats in recent sessions |
| **Total** | **100%** | |

These are owner-approved baseline experimental weights, not a final validated optimum. Store them in a versioned configuration. The backtest must compare predeclared alternatives; do not edit them silently. Final selection requires separate owner approval after chronological validation.

### 4.3 Fresh OI build-up

For contract i and consecutive valid EOD dates:

[
Delta OI_{i,t}=OI_{i,t}-OI_{i,t-1}
]

Required outputs:
- Absolute OI change in the audited native/normalized unit.
- Percentage change only when the prior OI denominator is valid and above the configured minimum.
- Relative OI-change percentile/rank against comparable strikes in the same expiry, option type and session.
- State: positive build-up, unwinding, near-neutral, baseline missing or invalid.

Rules:
- Positive `ΔOI` is new open positioning, not proof of writing.
- Negative `ΔOI` is net position reduction, not proof that sellers specifically covered.
- If prior OI is zero/missing or the contract did not exist, percentage change is non-computable.
- Use robust, documented normalization to prevent a single extreme contract from dominating.
- Preserve absolute values alongside normalized scores.

### 4.4 Option premium repricing residual

A raw close-to-close premium change is not sufficient. It must be adjusted for the NIFTY spot movement, time-to-expiry and the approved rate/carry assumptions.

**Owner-approved P01-14 baseline (30 November 2026):** Use the European Black–Scholes–Merton (BSM) model for NIFTY 50 index options. NSE's NIFTY 50 option contract specification identifies these as European-style options. See the official [NSE NIFTY 50 F&O specification](https://betanseapi.nseindia.com/static/products-services/equity-derivatives-nifty50).

#### Model and price inputs

- Underlying spot (S): official NIFTY 50 EOD close from the date-matched historical index file.
- Strike (K), option side and expiry: validated date-specific NSE contract metadata.
- Observed option premium: UDiFF `ClsPric` (EOD closing premium) is primary.
- `SttlmPric` is a separate diagnostic cross-check only; it must not replace a missing UDiFF close.
- `LastPric` is a staleness/quality cross-check, not an automatic substitute for the official close.
- Exercise style: European.
- Use the same validated call/put side and contract terms in every previous/current calculation.

The European BSM formulas, using continuously compounded annual rates, are:

```
d1 = [ln(S/K) + (r - q + 0.5 * sigma^2) * T] / (sigma * sqrt(T))
d2 = d1 - sigma * sqrt(T)

Call = S * exp(-q*T) * N(d1) - K * exp(-r*T) * N(d2)
Put  = K * exp(-r*T) * N(-d2) - S * exp(-q*T) * N(-d1)
```

#### Previous-session IV and current-session counterfactual repricing

For a valid consecutive pair of EOD sessions:

1. Solve the previous-session IV from the previous UDiFF closing premium using previous NIFTY 50 spot close, previous remaining time-to-expiry, previous approved risk-free rate and previous dividend-yield input.
2. Separately solve current-session IV from the current UDiFF closing premium and current-session inputs for diagnostic reporting.
3. Reprice the option for the current session using current NIFTY 50 spot, current time-to-expiry and current approved rate/carry inputs, while holding the previous-session IV constant.
4. Calculate and retain the residual:

```
Residual_t = ActualOptionClose_t
             - BSM(CurrentSpot_t, Strike, CurrentTimeToExpiry_t,
                   CurrentRiskFreeRate_t, CurrentDividendYield_t,
                   PreviousSessionIV)
```

5. Retain previous IV, current IV, IV change, constant-previous-IV theoretical price, actual close, residual and every input/source/version separately.

Interpretation:
- Negative residual: actual current premium is below the constant-previous-IV repricing benchmark.
- Positive residual: actual current premium is above that benchmark.
- Near-zero residual: actual current premium is broadly consistent with the benchmark.

A negative residual is not proof of seller aggression or seller identity. It is one corroborating writing-consistent feature only; model error, liquidity, stale prices and other market effects can also contribute.

#### Risk-free rate (r): official RBI Treasury Bill auction results

- Use the official RBI `Treasury Bills: Full Auction Result` publications as the source.
- Use the published weighted-average yield (WAY/YTM) for 91-day, 182-day and 364-day Treasury Bills as the baseline rate observations. Preserve the cut-off YTM as a diagnostic, not the primary selected rate.
- For option remaining maturity below 91 calendar days, use the 91-day yield only as an explicitly flagged short-tenor proxy (`RATE_TENOR_PROXY`); it is not an exact maturity-matched yield.
- For maturities between 91 and 182 days, or 182 and 364 days, linearly interpolate between the two bracketing published tenor yields using actual tenor days.
- Do not extrapolate below the short-tenor proxy or beyond 364 days. If the option maturity is beyond the supported range, the residual is `NON_COMPUTABLE`.
- Use only an auction result published on or before the valuation date; never use a future auction result in historical analysis or backtests.
- Record the auction/publication date, tenor, selected WAY, rate age, interpolation/proxy flag and conversion rule.
- Convert the published annualized YTM to the continuously compounded BSM rate using the documented/versioned quote-conversion convention. Do not silently treat a quoted annual yield as continuously compounded.
- The maximum acceptable age of the most recent auction result is an unresolved validation parameter. Record the observed age; once the approved age threshold is defined, an older rate is stale and makes the residual `NON_COMPUTABLE`.

#### Dividend yield/carry (q): official NIFTY 50 historical dividend yield

- Use the official NSE Indices historical `P/E, P/B & Div.Yield values` report and select the NIFTY 50 `Div Yield %` series.
- Convert the reported percentage into the annualized dividend-yield input using a documented/versioned conversion to the BSM continuous-yield convention.
- Treat it as an index-level historical carry proxy, not an exact forecast of future constituent dividends.
- Use the date-matched value known on or before the relevant valuation date. Do not use future values or forward-fill a missing date.
- If the required date-matched dividend-yield value is missing or invalid, the residual is `NON_COMPUTABLE`.

#### Time to expiry (T)

- Resolve the contract's actual expiry from validated date-specific NSE contract metadata; do not infer expiry from weekday patterns.
- Calculate calendar time from the EOD valuation timestamp to the official expiry timestamp, using the applicable exchange-local time convention.
- Annualize calendar time on a 365-day basis.
- Do not count only trading sessions or silently replace calendar time with trading-day time.
- The exact minimum remaining-time threshold for near-expiry solver stability is not yet selected. Contracts inside the subsequently approved threshold must be flagged `NEAR_EXPIRY` and the residual marked `NON_COMPUTABLE`.

#### IV solver and mathematical validity

- Use a bounded Brent solver with bisection fallback.
- Version and record the IV lower/upper bounds, convergence tolerance and maximum iteration count before implementation.
- Check European BSM no-arbitrage price bounds before solving; a price outside valid bounds is `NON_COMPUTABLE`.
- If the solver does not converge, produces an invalid result or violates the configured bounds, the IV and residual are `NON_COMPUTABLE`.
- Numeric solver bounds/tolerances and the near-expiry minimum-time threshold must be fixed through synthetic edge-case testing before implementation.

#### Mandatory non-computable conditions

Mark the premium residual `NON_COMPUTABLE` when any required condition fails, including:
- Missing/invalid previous or current UDiFF closing premium.
- Missing/invalid underlying NIFTY 50 close or contract metadata.
- Missing/invalid previous-session IV or failed current/previous IV solver.
- Missing, stale or unsupported risk-free-rate input.
- Missing/invalid date-matched dividend-yield input.
- Invalid or stale option price; zero-volume/stale-price quality failure.
- European no-arbitrage bound violation.
- Non-convergent solver or IV outside configured bounds.
- Zero remaining time or a contract inside the subsequently approved near-expiry threshold.
- Maturity outside the supported risk-free-rate tenor range.

Do not fill a non-computable residual with zero, infer contract IV from India VIX, forward-fill missing carry/rate inputs or substitute settlement/last price for a missing UDiFF close. India VIX remains an index-level volatility-context measure, not individual contract IV.

**Validation boundary:** P01-14 approves this baseline methodology and source policy, not proof that historical RBI/NSE source coverage is complete or that the model is calibrated. Historical field/source availability, maximum rate age, exact near-expiry cutoff, rate/yield quote conversions and numeric solver parameters must be audited, documented and versioned before implementation and tested against synthetic edge cases.

### 4.5 Volume/activity confirmation

Calculate:
- Current traded volume using the source's audited unit.
- Relative volume against the median/robust baseline of available prior sessions for that contract or an approved comparable group.
- Number of observed baseline sessions.
- Current transaction count where the source provides it.
- Liquidity/staleness status.

Volume confirms activity, not direction. A high-volume trade can be buyer- or seller-initiated. It cannot independently create a high FSF score.

### 4.6 Recent-session consistency

Measure writing-consistent combinations over the latest three available observations within the ten-session window, with the latest observation receiving the highest recency weight under a versioned rule.

Consistency must use valid observations only and must disclose the denominator. Missing sessions are not neutral observations.

### 4.7 FSF classification output

Every contract receives one of:
- `WRITING_CONSISTENT`
- `BUYING_CONSISTENT`
- `UNWINDING`
- `MIXED`
- `INCONCLUSIVE`
- `INSUFFICIENT_DATA`

This is a behaviour classification, not a claim about the identity of the trader.

The FSF diagnostic row must expose raw OI, OI change, premium close, prior/current IV where computable, pricing residual, relative volume, consistency count, component scores, final score and every quality/exclusion flag.

## 5. PPF — Persistent Positioning Footprint

### 5.1 Objective

Identify current and historically persistent OI concentrations by strike, CE/PE and expiry. PPF describes outstanding positioning concentration, not seller ownership.

### 5.2 Components and baseline candidate weights

| Component | Baseline weight | What it measures |
|---|---:|---|
| Current OI concentration | 40% | Current OI rank/percentile in the full comparable chain |
| Ten-session persistence | 30% | Repeated concentration across valid sessions |
| Position retention | 20% | Whether meaningful OI remains rather than being unwound |
| Contract activity/liquidity quality | 10% | Whether the position has usable market observations |
| **Total** | **100%** | |

Weights are experimental and versioned; compare alternatives during backtesting.

**Owner approval recorded — 30 November 2026 (P01-11):** The owner approved these four PPF components and candidate baseline weights: current OI concentration 40%, ten-session persistence 30%, position retention 20%, and contract activity/liquidity quality 10%. The weights total 100% but remain experimental; approval does not establish an empirically optimal model, confirm seller ownership or convert the score into a probability. The component definitions, full-chain/side-specific comparisons, observed-session denominator, retention/unwinding treatment, quality diagnostics and classification labels in Sections 5.3–5.6 remain the specification. Score normalization and missing-component treatment are governed separately by P01-13. Alternative weights must be compared using chronological backtests before model selection.

### 5.3 Current OI concentration

- Compare a contract only with the same selected expiry and option type.
- Use the entire available strike universe before candidate filtering.
- Calculate raw OI, rank and percentile.
- Record the number of eligible contracts in the comparison group.
- Do not combine CE and PE or expiries to produce the rank.

### 5.4 Ten-session persistence

For each contract/continuous audited identifier:
- Count valid sessions in which it ranks within an approved concentration percentile or threshold.
- Record the actual observed-session denominator.
- Record first/last observed date.
- Record whether missing dates are due to a contract not yet listed, missing report or invalid row.
- Do not treat a missing contract as zero OI or carry its prior OI forward.

### 5.5 Retention and unwinding

Measure current OI relative to the observed recent maximum/median and describe the latest OI change. The formula, denominator and treatment of missing sessions must be versioned.

An existing OI concentration can remain important while showing latest-session unwinding. PPF must show that deterioration; it must not preserve a high rank without qualification.

### 5.6 PPF output

The PPF diagnostic row must expose current OI, current OI rank/percentile, valid-session count, persistence count, first/last observed dates, retention value, latest change, activity flags, component scores and data-quality flags.

Use the labels:
- `PERSISTENT_CONCENTRATION`
- `BUILDING_CONCENTRATION`
- `DECLINING_CONCENTRATION`
- `NEW_OR_SHORT_HISTORY`
- `INCONCLUSIVE`
- `INSUFFICIENT_DATA`

Do not label these as confirmed seller positions.

## 6. Score normalization and missing evidence

**Owner-approved policy (P01-13, 30 November 2026):**

- Transform component inputs to a documented common 0–100 scale before combining or comparing component scores.
- Normalize only within comparable groups that share the relevant expiry, option side (CE or PE) and analysis session. Do not mix CE with PE, one expiry with another, or non-comparable session groups.
- Preserve each original raw input. Expose the raw value, normalized score, valid sample count/denominator, missing or invalid-data reason, comparison-group identity and normalization-method version.
- A missing or invalid component input is `NON_COMPUTABLE`; it is not zero, a neutral observation or a value that may be fabricated, interpolated or forward-filled.
- Do not automatically increase, redistribute or renormalize the remaining component weights when an input is missing.
- If an FSF or PPF aggregate score cannot be validly computed under the approved component definitions and weights, mark that aggregate score invalid. If either FSF or PPF aggregate score is invalid, the combined score is `INSUFFICIENT_DATA`.
- Partial component scoring, minimum-coverage thresholds or weight renormalization are not allowed by default. They require a separate, explicit owner-approved minimum-component-coverage rule before use. Until then, do not calculate a partial aggregate score.
- Keep evidence score distinct from data quality/confidence. A numerically high score must not hide poor coverage or missing components.
- A score is an evidence ranking, not a probability of success.

**Normalization method boundary:** P01-13 approves the common 0–100 scale and the comparable-group/missing-data policy. It does not select a specific statistical transform (for example, percentile ranking, min-max scaling or robust scaling). The selected transform, outlier handling and any required minimum group size must be documented, versioned and tested before implementation; do not assume or silently choose a method from this approval.

## 7. Combined ranking

Owner-approved initial baseline candidate (P01-12, 30 November 2026):

\[
CombinedScore = 0.60 \times FSF + 0.40 \times PPF
\]

This is an experimental starting configuration for comparison, not an empirically proven winner, calibrated probability or confirmation of seller ownership.
Rules:
- Store FSF and PPF separately in every output.
- Store the exact weights, normalization version and feature values used.
- Keep the initial 60:40 configuration as an owner-approved baseline candidate, not the final winner.
- Evaluate other predeclared weights plus FSF-only, PPF-only and transparent maximum-OI/nearest-OI baselines on the same samples using chronological backtests before model selection.
- Keep FSF and PPF separately visible and auditable; record the exact weights, normalized inputs and methodology version.
- Apply only the separately owner-approved missing/invalid-score and component-coverage policy under P01-13; never silently replace a missing score with zero or renormalize weights.
- Do not combine scores across expiry contracts before the documented zone step.
- Do not let a high PPF score conceal current strong unwinding; latest direction/quality flags remain visible.
- Do not let volume alone dominate a fresh-writing classification.
- If either score is invalid, apply the preapproved missing-score rule and disclose it.


**Owner approval recorded — 30 November 2026 (P01-12):** The owner approved `CombinedScore = 0.60 × FSF + 0.40 × PPF` as the initial combined-score baseline candidate. It is a comparison starting point, not a proven winning model, calibrated probability or confirmation of seller ownership. Preserve the separate FSF and PPF outputs and configuration provenance. Compare predeclared alternatives, FSF-only/PPF-only and transparent OI baselines on identical samples with chronological backtesting. Missing/invalid-score handling and component coverage remain subject to P01-13.
## 8. Volatility context and proximity to previous close

### 8.1 Approved India VIX use and strict source rule

- Use the official India VIX EOD close for the selected analysis date D as an annualized, market-wide implied-volatility input.
- India VIX describes a near-term NIFTY volatility expectation; it does not indicate direction, identify option sellers or provide strike-specific implied volatility.
- Do not substitute India VIX for individual-contract IV in the FSF premium-repricing model.
- Use only the validated value for analysis date D. Missing, invalid or mismatched-date India VIX is not zero and must not be forward-filled or reconstructed.
- The standard volatility-aware run is blocked when required India VIX is missing or invalid, consistent with the approved P01-06 source rule. A degraded non-VIX mode is not authorized by P01-15.

### 8.2 Owner-approved expected-move formula candidates (P01-15, 30 November 2026)

Let:
- (S_D) = official NIFTY 50 close on analysis date D.
- (V_D) = validated India VIX close on D, expressed in index points (for example, 15 means 15% annualized; divide by 100 in the formula).
- (Delta c) = actual elapsed calendar days from the analysis EOD valuation timestamp to the target-session EOD timestamp.
- (N) = actual count of valid NSE trading sessions in that forecast horizon (normally one next eligible target session).
- Expected move is a one-standard-deviation-style scaling approximation, not a guaranteed high/low range, directional forecast or calibrated probability.

**Candidate A — calendar-day scaling**

```
EM_calendar = S_D * (V_D / 100) * sqrt(Δc / 365)
```

Use actual elapsed calendar days, including weekends and exchange holidays. For example, a Friday EOD analysis whose next target session is Monday uses the actual Friday-to-Monday EOD calendar interval, not one calendar day.

**Candidate B — trading-session scaling**

```
EM_trading = S_D * (V_D / 100) * sqrt(N / 252)
```

Use the actual number of valid exchange sessions in the forecast horizon, not the number of calendar dates. These two formulas are alternative approximations; the difference in weekend/holiday treatment is intentional and must be measured in backtesting. Neither method may be silently substituted for the other.

### 8.3 Approved proximity-multiplier experiment grid

For each formula candidate, calculate:

```
SearchRadius = ExpectedMove * M
M ∈ {0.50, 0.75, 1.00, 1.25, 1.50}
```

This creates ten predeclared combinations (two expected-move methods × five multipliers). The corresponding symmetric price band is:

```
LowerSearchBoundary = S_D - SearchRadius
UpperSearchBoundary = S_D + SearchRadius
```

- Apply this band only after full selected-expiry chain discovery, validation and coverage accounting are complete.
- Within the band, PE-side candidates below the previous NIFTY close are support candidates only; CE-side candidates above the previous close are resistance candidates only.
- Do not allow a candidate on the wrong side of close to become a support/resistance level.
- A proximity multiplier is a candidate filter, not a requirement to produce S1/S2/R1/R2. Missing qualifying levels remain unavailable.
- Record analysis date, target session, India VIX source/value, actual (Delta c), actual (N), formula identifier, expected-move value, multiplier, search radius, boundaries, selected expiry, full-chain coverage counts and candidates included/excluded.

### 8.4 Backtest and selection rule

- Compare all ten predeclared combinations on identical chronological analysis dates, target-session outcomes, selected-expiry rules and data-coverage samples.
- Keep the formula and multiplier as versioned configuration fields; do not tune them informally on individual dates.
- Report coverage, number of candidates and unavailable levels alongside outcome metrics so a wider band is not rewarded merely for returning more candidates.
- Do not select a final formula/multiplier winner in P01-15. Selection requires the later approved chronological backtesting/model-governance process and explicit owner approval.
- Do not interpret expected-move units as success probabilities or guarantees. Square-root-of-time scaling is an approximation; calendar-time and trading-session assumptions must be compared empirically.


**Owner-approved selected-expiry output rule (P01-08, 30 November 2026):** After the user selects an expiry, S1, S2, R1 and R2 must be derived solely from that expiry's validated option contracts and evidence. Data from another expiry must not be pooled, used as a substitute, or used to improve, supplement or alter the selected-expiry levels. This rule is approved together with the side-isolation rule below.



**Owner-approved calculation separation (P01-08, 30 November 2026):** The owner approved both (a) selected-expiry output isolation: S1/S2/R1/R2 use only the expiry selected by the user, and another expiry's OI/scores/observations cannot supplement or alter those levels; and (b) side isolation: PE contracts are calculated independently and provide support candidates only, while CE contracts are calculated independently and provide resistance candidates only. Do not mix CE and PE OI, volume or scores in their individual calculations. Preserve side-specific calculations and audit trails.

## 9. Zone construction and level selection



**Owner-approved full-chain rule (P01-09, 30 November 2026):** Analyse every valid available strike across the entire strike range in the user-selected expiry before candidate selection. Do not pre-filter discovery to ATM, nearby strikes, a fixed number of strikes or a fixed price-distance band. Assess and report full-chain contract/side coverage first. Any approved evidence, liquidity or proximity filter is applied only after that full-chain assessment; it may exclude a candidate from final zone selection but must not erase it from coverage accounting. Missing or invalid contract observations remain missing/non-computable and are not fabricated or treated as zero.

**Owner-approved zone-construction rule (P01-16, 30 November 2026):** Apply candidate eligibility and the P01-15 search radius only after full selected-expiry chain discovery and coverage assessment. Eligible candidates must pass source/contract validation and the applicable evidence, liquidity and FSF/PPF coverage requirements; their numeric thresholds are not set by this approval. PE and CE remain separate, with PE below the previous close eligible only for support and CE above it eligible only for resistance. Group adjacent listed strikes only within the same expiry and side. An excluded, missing, invalid, illiquid or below-threshold strike breaks adjacency; do not bridge it. The maximum initial zone width is one observed adjacent strike interval and may be tightened after testing, never widened to force an output. A single-strike zone uses midpoint half-step boundaries to the nearest listed strike on each side; no edge extrapolation is allowed, and the resulting band must satisfy the same width cap. A multi-strike zone uses the outer qualifying constituent strikes as its bounds and must also satisfy the cap. Zones may not cross the previous close: clip a crossing boundary at the close and record CLOSE_BOUNDARY_CLIPPED; reject a zone if clipping leaves no positive width. S1/S2 are the nearest and next distinct qualifying PE support zones; R1/R2 are the nearest and next distinct qualifying CE resistance zones. Equal-distance ties are broken by higher combined score, then higher data quality, then narrower width. Do not force levels; unavailable levels and exclusions must carry reasons. Each zone records its label, price bounds, optional midpoint, analysis date, target session, selected expiry and auto/manual selection mode, side, constituent strikes, FSF/PPF/combined scores, data-quality/confidence label and reasons, distance from previous close in points and expected-move units, width and adjacent-strike interval, source coverage, excluded strikes/reasons and methodology version. The ten P01-15 expected-move/multiplier combinations remain candidates for chronological comparison; P01-16 selects no winner. Numeric evidence/liquidity thresholds and confidence cutoffs remain calibration/versioning items before holdout evaluation.

### 9.1 Candidate eligibility

A candidate strike must:
- Belong to the user-selected NIFTY expiry; contracts from other expiries are ineligible for the selected-expiry level calculation.
- Be a valid CE or PE contract for the analysis date and pass source/contract validation.
- Meet the applicable minimum evidence and liquidity requirements and have sufficient valid FSF/PPF component coverage. The numeric thresholds are not fixed by P01-16; they require calibration, versioning and approval before holdout evaluation.
- Fall within the selected P01-15 search radius from the previous NIFTY close. Apply this only after full-chain discovery and coverage assessment; it must not truncate initial strike discovery, data import or coverage accounting.
- Remain non-computable when required inputs are missing/invalid under P01-13; do not replace missing values with zero or silently redistribute weights.

### 9.2 Strike grouping and zone boundaries

- Calculate PE-side candidates independently; PE evidence may produce support candidates only below the previous close.
- Calculate CE-side candidates independently; CE evidence may produce resistance candidates only above the previous close.
- Do not mix CE and PE OI, volume or scores; construct zones separately for each side and the same selected expiry.
- Only adjacent listed strikes that independently qualify may be grouped.
- A missing, invalid, illiquid or below-threshold strike breaks the sequence; never bridge across it.
- The initial maximum zone width is no wider than one observed adjacent strike interval. Testing may tighten this cap, but it must not be widened to force a level.
- For a single-strike candidate, place the lower and upper boundaries at the midpoints between that strike and the nearest listed strike below and above it. Both adjacent listed strikes are required; do not extrapolate beyond the listed chain. The resulting band remains subject to the maximum-width cap; reject it if it exceeds that cap.
- For a multi-strike candidate, use the outer qualifying constituent strikes as the zone bounds, subject to the same maximum-width cap.
- A zone must not cross the previous session's close. If a calculated boundary crosses the close, clip that boundary at the close and record CLOSE_BOUNDARY_CLIPPED. Reject the zone if clipping leaves no positive width.
- Record every constituent strike and its score; preserve excluded strikes and their reason codes.

### 9.3 Selection

- Support candidates come only from PE writing-consistent/persistent-positioning evidence below the previous close.
- Resistance candidates come only from CE writing-consistent/persistent-positioning evidence above the previous close.
- S1 is the nearest qualifying support zone below close; S2 is the next distinct qualifying support zone farther below S1.
- R1 is the nearest qualifying resistance zone above close; R2 is the next distinct qualifying resistance zone farther above R1.
- If candidates have equal distance, apply this tie-break order: higher combined score, then higher data quality, then narrower width.
- Never create a level simply to fill the four output slots. Report unavailable levels and the reason.
- P01-15 formula/multiplier alternatives remain a chronological backtest grid; no final expected-move formula or multiplier is selected by P01-16.

### 9.4 Required zone fields

- Level name (S1/S2/R1/R2).
- Lower and upper price boundaries; midpoint if used.
- Selected analysis date and target session.
- Selected expiry and auto/manual selection mode.
- Option side and every constituent strike.
- FSF score, PPF score and combined evidence score.
- Data-quality/confidence label and reasons.
- Distance from previous close in points and expected-move units.
- Zone width in points and relative to the observed adjacent strike interval.
- Source coverage, excluded strikes and reason codes.
- Methodology/model version.

## 10. Confidence and evidence labels

Use descriptive labels, not an uncalibrated numeric probability:

- `HIGH_EVIDENCE`: required inputs valid, adequate coverage, multiple independent evidence components agree, and historical performance supports the label.
- `MODERATE_EVIDENCE`: valid core inputs but limited component agreement/coverage.
- `LOW_EVIDENCE`: weak or conflicting signals, limited history or low liquidity.
- `INSUFFICIENT_DATA`: critical inputs missing/invalid.
- `UNAVAILABLE`: no candidate passes the level criteria.

The exact thresholds must be calibrated on training/validation data and locked before the final holdout. A score of 80/100 must never be described as an 80% chance.

## 11. Participant-wise report use

Optional NSE participant-wise OI/volume reports may provide broad category-level context (for example, client, FII, DII or proprietary categories, subject to the report's actual columns).

They:
- may be used as a market-wide corroboration panel;
- must be validated against their own report date and schema;
- must never be attributed to a specific NIFTY strike;
- must never prove that a given category sold a particular option contract;
- must not be used to manufacture per-strike OI.

## 12. Baseline comparisons

At minimum, historical testing must compare:
- the FSF+PPF candidate;
- a transparent maximum-OI/nearest-OI baseline;
- a PPF-only baseline;
- an FSF-only baseline.

All methods must use the same analysis dates, expiry constraints, data coverage and next-session outcome definitions.


### Owner-approved model-evaluation protocol (P01-19; 30 November 2026)

The following rules govern historical comparison and model selection:

1. **Chronological data separation.** Divide the available local history into contiguous training, validation and untouched final-holdout periods. Never randomly shuffle observations. The exact date boundaries, proportions and minimum sample requirements are intentionally unresolved until the archive's actual length, completeness and quality have been audited. Set and document them before examining final-holdout results.
2. **Comparable candidates.** Compare (a) the FSF+PPF candidate using the initial 60:40 combination, (b) a transparent maximum-OI/nearest-OI baseline, (c) PPF-only and (d) FSF-only. Each candidate must use identical eligible analysis dates, selected-expiry conditions, validated coverage and P01-17 outcome definitions. Record any candidate-specific non-computable observations; do not hide them by comparing only successful predictions.
3. **Required metrics.** Report expected/valid prediction counts and coverage; touch and ordinary no-touch rates; favourable and adverse close-side proxy rates; support and resistance gap-through separately; close-inside and ambiguous outcomes; sample sizes and denominators for every rate; average/median zone width; distance from previous close and expected-move units; and results by chronological period and volatility regime. Keep P01-17 outcomes distinct rather than combining gap-through, no-touch, close-inside or ambiguous cases.
4. **No single-metric selection.** Do not select a model by touch rate alone. Review coverage, adverse outcomes, zone width, distance and stability together; otherwise broad zones can look artificially successful simply because daily ranges intersect them more often. A candidate cannot compensate for hidden missing predictions or a materially worse adverse/gap-through profile with a high touch rate.
5. **Predeclared experiments.** Compare reasonable alternatives for FSF/PPF weights, analysis lookback, premium-residual and volume thresholds, persistence and zone-width thresholds, and all ten P01-15 expected-move/proximity combinations. Five- and twenty-session lookbacks may be tested where the actual archive supports them, but they are experimental comparisons only; the routine operational signal continues to use the owner-approved ten-observation window unless a separate owner-approved change is recorded. Use comparable dates/coverage where possible and disclose where history limits a fair comparison.
6. **Selection and final evaluation.** Use training observations for fitting/tuning and validation observations to choose among candidates. Freeze the complete formula, weights, thresholds and configuration before the final evaluation. Evaluate the untouched final holdout exactly once. A predeclared chronological walk-forward protocol may be used as an alternative only when its folds, scoring rules and selection procedure are specified before results are examined; evaluation folds must not be recycled for tuning.
7. **Inconclusive evidence.** Do not force a winner. If differences are not meaningful, results are unstable across periods/regimes, or the archive is insufficient, record `NO_CLEAR_WINNER`; keep the candidates experimental and state the limitations.
8. **Scope boundary.** P&L, Sharpe ratio and trading win-rate are not model-selection metrics for this project. They require a separately owner-approved trading strategy with explicit entry, exit, stop, sizing and cost assumptions; none is introduced by P01-19.

The exact historical date boundaries, minimum sample counts and numeric performance thresholds remain open until the data archive audit. They must be fixed before final-holdout evaluation and may not be chosen after seeing holdout results.

## 13. Engine-level acceptance tests

### FSF tests
- Positive OI change plus negative repricing residual and valid activity is ranked more writing-consistent than an otherwise identical case with no OI increase.
- OI increase alone never produces a confirmed-seller label.
- Volume increase alone never produces a writing-consistent label.
- Negative OI change is classified as unwinding, not fresh writing.
- Missing prior OI, stale premium, invalid IV or missing pricing input is marked non-computable.
- Spot/time repricing is applied before residual interpretation.
- Different expiries and CE/PE sides never share a normalization group.

### PPF tests
- Large current OI concentration is identified within its expiry/side group.
- Repeated concentration ranks higher in persistence than a one-session spike with equal current OI.
- Latest-session unwinding reduces/qualifies retention.
- A newly listed contract is not assigned ten sessions of persistence.
- Missing observations do not become zero or forward-filled OI.

### Zone tests
- PE evidence generates only support candidates below close.
- CE evidence generates only resistance candidates above close.
- A candidate zone never crosses close.
- A wide cluster is rejected or split according to the fixed algorithm.
- A missing/low-score strike gap is never bridged.
- All valid available selected-expiry strikes are assessed before candidate filtering; ATM-only, fixed-count and pre-analysis distance truncation fail the full-chain coverage requirement.
- S1/S2 and R1/R2 are ordered correctly.
- Missing qualified levels remain unavailable.
- Expiry remains explicit in every candidate and output.

### Next-session daily outcome tests (P01-17 owner-approved, 30 November 2026)

Evaluate each predicted S1/S2/R1/R2 zone independently using only the next valid exchange session's validated NIFTY 50 daily OHLC. Let zone boundaries be ZL (lower) and ZU (upper), and target-session High/Low/Close be H/L/C.

- Inclusive range intersection is a touch: H >= ZL AND L <= ZU. Equality at either range boundary counts as a touch.
- For support, if there is no intersection and L > ZU, classify NO_TOUCH (the entire range stayed above the support). If there is no intersection and H < ZL, classify GAP_THROUGH_SUPPORT (the entire range traded below the support).
- For resistance, if there is no intersection and H < ZL, classify NO_TOUCH (the entire range stayed below the resistance). If there is no intersection and L > ZU, classify GAP_THROUGH_RESISTANCE (the entire range traded above the resistance).
- After a support touch: C > ZU is TOUCH_CLOSE_HOLD_PROXY; C < ZL is TOUCH_CLOSE_BREAK_PROXY; ZL <= C <= ZU is TOUCH_CLOSE_INSIDE.
- After a resistance touch: C < ZL is TOUCH_CLOSE_HOLD_PROXY; C > ZU is TOUCH_CLOSE_BREAK_PROXY; ZL <= C <= ZU is TOUCH_CLOSE_INSIDE.
- A close exactly on either zone boundary is TOUCH_CLOSE_INSIDE. The hold/break comparisons are strict.
- Missing, mismatched target date, malformed/inconsistent OHLC, or invalid zone boundaries produce AMBIGUOUS_MISSING_OR_INVALID with an explicit reason, never NO_TOUCH.
- Keep support and resistance gap-through counts separate. When multiple zones intersect the same day's range, mark touch order UNKNOWN; daily OHLC cannot establish which was reached first.
- These labels describe daily-range intersection and close location only. They do not prove intraday rejection, seller defence, touch sequence or trading success.

### Backtest safety tests
- No observation after analysis date is used for a signal.
- Full-chain discovery and coverage include all valid available strikes for the selected expiry before any ATM, fixed-count or proximity-based candidate filter; no such pre-filter is allowed.
- Contract universe is resolved as of the simulated analysis date.
- Next-session OHLC is used only for outcome labels.
- Holdout data is not used to adjust model weights or thresholds.
- Same data/configuration yields reproducible results.

---

## 14. Methodology change control

A formula, feature, weight, threshold, data source, price field, session convention, zone rule or confidence label may change only through an owner-approved, versioned change record. A model candidate may be compared without changing the approved baseline. Every change must identify its affected tests and backtest comparisons.

**End of analytical specification.**
