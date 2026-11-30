# SellersFootPrints

**NIFTY option seller-footprint research application for EOD-derived next-session intraday support/resistance reference levels.**

The owner-approved project objective is a free-first, mobile-first React/Vite Progressive Web App (PWA). Imported NSE reports, normalized market data, analysis outputs and backtest datasets are intended to remain in the user's phone/browser storage. Render Static Site is the planned initial host. GitHub is for code, documentation and synthetic tests only.

## Project control documents

The complete phase roadmap, fixed acceptance checklists and report requirements are maintained in [docs/roadmap/README.md](docs/roadmap/README.md).

Read the [Master Roadmap](docs/roadmap/MASTER_ROADMAP.md) first. It defines 15 phases and the mandatory end-of-phase closeout procedure. A phase may be marked COMPLETED only after every applicable checklist item has evidence, tests pass, the owner approves, and the phase PR is merged into `main`. Otherwise unfinished checkboxes remain open.

## Analytical scope

- Official NSE EOD data only.
- Ten completed trading-session observations for each daily analysis (selected EOD date plus nine prior valid sessions), with one earlier baseline session where available.
- Levels are calculated after the prior session close for use as reference zones during the next eligible session; the first release does not provide live intraday seller detection or live OI updates.
- User-selected EOD date and automatic nearest eligible NIFTY expiry, with manual override.
- Separate Fresh Seller Footprint (FSF) and Persistent Positioning Footprint (PPF) engines.
- Expiry-specific, CE/PE-separated analysis across the full available strike chain.
- Narrow, evidence-backed S1, S2, R1 and R2 candidates around the previous NIFTY close.
- Historical backtesting with chronological validation and explicit limitations.

**Important:** EOD OI and price/volume behaviour cannot prove the aggressor or identity of a seller at a strike. The application reports writing-consistent inference and persistent OI concentration, not confirmed seller positions. The next-session intraday use refers only to fixed reference zones derived from the previous EOD close; it is not live seller detection or live OI monitoring. Daily OHLC can measure range intersection and close location, but cannot prove intraday touch order or rejection.

## Data and privacy boundaries

- Do not commit real NSE reports, raw/normalized market data, strike-level results, user backtests, local database files, exports or secrets.
- Do not upload user market data to GitHub, Render or a cloud database.
- Use synthetic fixtures in automated CI.
- Do not deploy a backend/database for the first phone-local version.
- Do not introduce paid services without explicit owner approval.

## Development workflow

- Phase work is performed on a dedicated branch using the naming rules in [docs/development/FOUNDATION.md](docs/development/FOUNDATION.md).
- Pull requests target main and must include checklist IDs, verification evidence and open items.
- Use npm with a committed package-lock.json once the frontend package is introduced.
- Required frontend commands when available: npm ci, npm run format:check, npm run lint, npm test -- --run and npm run build.
- Before the frontend package exists, run: bash scripts/check-repository-hygiene.sh.
- CI runs repository data-boundary checks only; future automated test fixtures must be synthetic and stored under tests/fixtures/synthetic/.

## Repository structure

See [docs/development/FOUNDATION.md](docs/development/FOUNDATION.md) for the documented layout covering frontend source/public assets, tests, synthetic fixtures, scripts, roadmap documents and phase reports.

## Data-handling warning

**Never commit real NSE reports, raw/normalized market data, strike-level results, user backtests, personal exports, local databases, credentials or secrets.** Real market data and derived user-specific outputs must remain on the user's phone. Do not add live NSE downloads, backend services, cloud databases or paid services in this foundation phase.

## Development status

Phase 0 repository foundation was completed and merged into `main` on 30-Nov-2026 (PR #2). Phase 1 owner approvals P01-01 through P01-22 are recorded in the roadmap PR chain. Phase 1 remains IN_PROGRESS until its full closeout evidence is reviewed and the approved phase PRs are merged into main. The Unresolved Assumptions Register is the canonical record for deferred technical decisions and must be reviewed at the start of every phase. No application implementation has started.
