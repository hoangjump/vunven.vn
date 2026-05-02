#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

scan_paths=(
  "README.md"
  "backend/src"
  "frontend/src"
  "admin-panel/src"
  "staff-portal/src"
  "events-portal/src"
  "payments/src"
  "vunven-app/vunven"
  "vunven-app/VunVenShare"
  "vunven-app/VunVenWidget"
)

public_copy_paths=(
  "README.md"
  "frontend/src"
  "admin-panel/src"
  "staff-portal/src"
  "events-portal/src"
  "payments/src"
  "vunven-app/vunven"
  "vunven-app/VunVenShare"
  "vunven-app/VunVenWidget"
)

common_ignores=(
  "--glob" "!node_modules"
  "--glob" "!dist"
  "--glob" "!build"
  "--glob" "!.next"
  "--glob" "!*.bak"
)

fail=0

run_required_clean() {
  local label="$1"
  local pattern="$2"

  echo "==> Checking $label"
  if rg -n -i "${common_ignores[@]}" "$pattern" "${scan_paths[@]}"; then
    echo "::error::$label found. Remove it before relaunch."
    fail=1
  else
    echo "OK: $label"
  fi
}

legacy_ascii_brand="tien[ -]?""ve"
legacy_vietnamese_brand="tiền[[:space:]]+""về"
legacy_compact_brand="hoan""tien|Tiền""Về"
legacy_public_route="shopee-""xu"

run_required_clean "legacy brand strings" "${legacy_ascii_brand}|${legacy_vietnamese_brand}|${legacy_compact_brand}"
run_required_clean "legacy public route names" "${legacy_public_route}"

echo "==> Checking public wording warnings"
finance_wording_pattern="hoàn ""tiền|rút ""tiền|Tiền ""mặt|tiền ""mặt|Tool Hoàn ""Tiền|hoàn hạt ""gạo|cashback-""disclaimer|vunven\.vn/""cashback|/""cashback\?"
if rg -n "${common_ignores[@]}" "${finance_wording_pattern}" "${public_copy_paths[@]}"; then
  echo "::error::Finance-like or pre-relaunch public wording remains."
  fail=1
else
  echo "OK: no finance-like public wording in scanned paths"
fi

exit "$fail"
