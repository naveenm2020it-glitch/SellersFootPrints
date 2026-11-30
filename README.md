# SellersFootPrints

**NIFTY option seller-footprint and next-session support/resistance research application.**

The project is planned as a free-first, mobile-first React/Vite Progressive Web App (PWA). Imported NSE reports, normalized market data, analysis outputs and backtest datasets are intended to remain in the user's phone/browser storage. Render Static Site is the planned initial host. GitHub is for code, documentation and synthetic tests only.

## Project control documents

The complete phase roadmap, fixed acceptance checklists and report requirements are maintained in [docs/roadmap/README.md](docs/roadmap/README.md).

Read the [Master Roadmap](docs/roadmap/MASTER_ROADMAP.md) first. It defines 15 phases and the mandatory end-of-phase closeout procedure. A phase may be marked COMPLETED only after every applicable checklist item has evidence, tests pass, the owner approves, and the phase PR is merged into `main`. Otherwise unfinished checkboxes remain open.

## Analytical scope

- Official NSE EOD data only.
- Ten completed trading-session observations for each daily analysis.
- User-selected EOD date and automatic nearest eligible NIFTY expiry, with manual override.
- Separate Fresh Seller Footprint (FSF) and Persistent Positioning Footprint (PPF) engines.
- Expiry-specific, CE/PE-separated analysis across the full available strike chain.
- Narrow, evidence-backed S1, S2, R1 and R2 candidates around the previous NIFTY close.
- Historical backtesting with chronological validation and explicit limitations.

**Important:** EOD OI and price/volume behaviour cannot prove the aggressor or identity of a seller at a strike. The application will report writing-consistent inference and persistent OI concentration, not confirmed seller positions. Daily OHLC does not prove intraday touch order or rejection.

## Data and privacy boundaries

- Do not commit real NSE reports, raw/normalized market data, strike-level results, user backtests, local database files, exports or secrets.
- Do not upload user market data to GitHub, Render or a cloud database.
- Use synthetic fixtures in automated CI.
- Do not deploy a backend/database for the first phone-local version.
- Do not introduce paid services without explicit owner approval.

## Development status

The repository is at the documentation/foundation stage. See the Master Roadmap for phase status. No analytical engine or production deployment should be considered complete until its phase acceptance evidence and closeout report are recorded.
