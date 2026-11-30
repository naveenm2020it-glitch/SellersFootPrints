# Repository Development Foundation

## Repository and source-control rules

- Canonical repository: naveenm2020it-glitch/SellersFootPrints.
- Protected integration target by convention: main; do all work on a task/phase branch.
- Phase branches: phase/<phase-number>-<short-description> (example: phase/0-repository-foundation).
- Feature branches: feature/<short-description>; fixes: fix/<short-description>; documentation: docs/<short-description>.
- Pull requests target main, describe the phase/checklist IDs, include test evidence and identify any open checklist items.
- Do not merge, deploy, change repository settings or approve a model without explicit owner approval.
- Keep commits focused and use imperative, scoped messages such as 'chore: add repository guardrails'.

## Planned project structure

    .github/workflows/       # CI workflows; synthetic fixtures only
    docs/development/        # Development standards and architecture notes
    docs/phase-reports/      # Evidence-based phase closeout reports
    docs/roadmap/            # Project control documents
    frontend/public/         # Static PWA assets only
    frontend/src/            # React/Vite application source (Phase 2)
    scripts/                 # Repository checks and development utilities
    tests/fixtures/synthetic/ # Generated, non-market-data test fixtures only
    tests/integration/       # Integration tests
    tests/unit/              # Unit tests

Do not create or commit real NSE reports, normalized market data, strike-level outputs, backtest datasets, personal exports or secrets in these directories.

## Toolchain and dependency policy

- Use Node.js LTS and npm for the React/Vite frontend.
- Commit package-lock.json; use npm ci for reproducible installs. Do not commit node_modules/.
- Pin direct dependencies to reviewed versions and update the lockfile in the same pull request as dependency changes.
- Use Prettier for formatting, ESLint for linting and Vitest for unit/integration tests.
- Keep the following frontend scripts as the required command interface when the frontend package is introduced in Phase 2: npm run format:check; npm run lint; npm test -- --run; npm run build.
- Until the frontend package exists, run the repository hygiene check with bash scripts/check-repository-hygiene.sh.
- Do not add paid developer tools or services without explicit owner approval.

## CI and fixture policy

CI must run repository hygiene checks and automated tests against synthetic fixtures only. It must not download, request, cache, upload or otherwise process real NSE reports or user market data. Any future workflow that needs fixture files must use files stored under tests/fixtures/synthetic/ only.

## Data-handling warning

**Never commit real NSE source reports, raw or normalized market data, strike-level analysis, user backtests, personal exports, local databases, credentials or secrets.** Market-specific files and results remain on the user's phone. GitHub is limited to source code, documentation, synthetic fixtures and non-sensitive build/test evidence.
