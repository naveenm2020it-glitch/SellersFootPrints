# Roadmap and Control Pack

This folder is the fixed project planning and acceptance baseline for NIFTY Seller Footprints.

## Read in this order

1. [Master Roadmap and Phase Acceptance Checklists](MASTER_ROADMAP.md) — 15 phases, all phase checklists, universal closeout process and completion rules.
2. [NSE Data Catalogue](NSE_DATA_CATALOG.md) — official report inventory, expected UDiFF fields, contract-master use, validation, units and session coverage.
3. [Analytical Engine Specification](ANALYTICAL_ENGINE_SPEC.md) — FSF, PPF, scoring, expiry isolation, narrow-zone formation, S1/S2/R1/R2 and analytical acceptance tests.
4. [Backtesting and Report Catalogue](BACKTEST_AND_REPORT_CATALOG.md) — outcome definitions, backtest metrics and every report the app must generate.
5. [Requirements Traceability Matrix](TRACEABILITY_MATRIX.md) — requirement-to-phase/test/report mapping.
6. [Phase Closeout Template](PHASE_CLOSEOUT_TEMPLATE.md) — mandatory end-of-phase evidence and approval record.
7. [Unresolved Assumptions Register](UNRESOLVED_ASSUMPTIONS_REGISTER.md) — deferred decisions, evidence gates, owner resolutions and mandatory phase-start review.

## Control rule

The Master Roadmap and its companion documents are the complete baseline checklist pack. At the start of every phase, review the Unresolved Assumptions Register and identify items due in that phase. Do not silently convert a deferred assumption into a production formula or default. During development, do not add new checklist types, report families, data sources or analytical features without an owner-approved change request. Existing checklist items must be completed with evidence. Incomplete items remain unchecked and the phase remains open.

## Data privacy

These are project documents only. Never commit real NSE source files, normalized user market data, strike-level analysis, backtest datasets, personal exports or secrets to this repository. Market-specific reports are generated and stored locally on the user's phone.
