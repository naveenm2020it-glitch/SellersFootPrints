#!/usr/bin/env bash
set -euo pipefail

tracked_files="$(git ls-files)"
violations=()

while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  case "$file" in
    .env|.env.*) [[ "$file" == ".env.example" ]] || violations+=("$file") ;;
    *.pem|*.key|*.p12|*.pfx|*.db|*.sqlite|*.sqlite3|*.duckdb|*.parquet|*.xls|*.xlsx|*.bak|*.backup|*.dump|*.zip|*.gz)
      violations+=("$file")
      ;;
    data/raw/*|data/processed/*|market-data/*|nse-reports/*|exports/*|backups/*|local-data/*|user-data/*|secrets/*|credentials/*)
      violations+=("$file")
      ;;
    *.csv)
      [[ "$file" == tests/fixtures/synthetic/* ]] || violations+=("$file")
      ;;
  esac
done <<< "$tracked_files"

if (( ${#violations[@]} > 0 )); then
  printf 'Repository hygiene check failed. Review these tracked paths:\n' >&2
  printf ' - %s\n' "${violations[@]}" >&2
  exit 1
fi

printf 'Repository hygiene check passed: no prohibited tracked data/secret paths detected.\n'
