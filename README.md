# SellersFootPrints

**NIFTY option-positioning research application: prior-session NSE EOD analysis for next-session intraday support/resistance reference zones.**

The selected Phase 1 product direction is a free-first, mobile-first React/Vite Progressive Web App (PWA): calculate S1/S2/R1/R2 after a completed NSE session using official EOD reports, then present them as pre-session reference zones for use during the next eligible exchange session. This is not a live intraday positioning detector; levels are not refreshed from intraday feeds. Imported NSE reports, normalized market data, analysis outputs and backtest datasets are intended to remain in the user's phone/browser storage. Render Static Site is the planned initial host. GitHub is for code, documentation and synthetic tests only.

## Project control documents

The complete phase roadmap, fixed acceptance checklists and report requirements are maintained in [docs/roadmap/README.md](docs/roadmap/README.md).

Read the [Master Roadmap](docs/roadmap/MASTER_ROADMAP.md) first. It defines 15 phases and the mandatory end-of-phase closeout procedure. A phase may be marked COMPLETED only after every applicable checklist item has evidence, tests pass, the owner approves, and the phase PR is merged into `main`. Otherwise unfinished checkboxes remain open.

## Analytical scope

- Official NSE EOD data only.
- Ten analysis observations (selected EOD date plus nine prior valid sessions), with one earlier validated baseline observation for first-window changes when available.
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

Phase 0 repository foundation is COMPLETED and PR #2 is merged into `main` (30 November 2026). Phase 1 is IN_PROGRESS. The owner-selected direction is prior-session official NSE EOD analysis for next-session intraday reference zones, using 10 analysis sessions plus one earlier baseline as the candidate operational window. This decision does not authorize live intraday feeds or mark Phase 1 complete; its remaining checklist approvals and evidence are still required.
