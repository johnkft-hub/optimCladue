#!/usr/bin/env bash
# 편집 후 자동 린트 & 타입 검사
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

# 변경된 .ts / .tsx 파일만 검사
CHANGED=$(git diff --name-only --diff-filter=ACM 2>/dev/null | grep -E '\.(ts|tsx)$' || true)
if [ -z "$CHANGED" ]; then
  exit 0
fi

echo "▶ ESLint..."
npx eslint $CHANGED --max-warnings=0 2>&1 | tail -5

echo "▶ TypeScript 타입 검사..."
npx tsc --noEmit --skipLibCheck 2>&1 | tail -10

echo "✓ 검사 완료"
