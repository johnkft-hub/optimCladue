#!/usr/bin/env bash
# 위험한 npm 명령 차단
set -euo pipefail

COMMAND="${CLAUDE_TOOL_INPUT:-}"

BLOCKED=(
  "npm publish"
  "npm deprecate"
  "npm unpublish"
  "npx --yes serve"
)

for blocked in "${BLOCKED[@]}"; do
  if echo "$COMMAND" | grep -qF "$blocked"; then
    echo "⛔ 차단된 명령: $blocked" >&2
    exit 1
  fi
done

exit 0
