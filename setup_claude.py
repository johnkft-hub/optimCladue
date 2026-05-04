#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Claude Code 프로젝트별 최적화 설정 자동화 도구
사용법: python setup_claude.py [--type <project_type>] [--path <project_path>]
"""

import os
import sys
import json
import argparse
import textwrap
from pathlib import Path
from typing import Optional

# Windows 콘솔 UTF-8 출력 설정
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")


# ── 지원 프로젝트 타입 ─────────────────────────────────────────────────────────

PROJECT_TYPES = {
    "nodejs":  "Node.js + TypeScript API 서버",
    "python":  "Python 애플리케이션 (FastAPI / Django / Flask)",
    "react":   "React / Next.js 프론트엔드",
    "fullstack": "Full-Stack (Node.js 백엔드 + React 프론트엔드)",
    "ml":      "머신러닝 / 데이터 사이언스 (Python)",
    "generic": "범용 (언어 무관)",
}


# ── 템플릿 정의 ───────────────────────────────────────────────────────────────

def claude_md(project_type: str, project_name: str) -> str:
    templates = {
        "nodejs": f"""\
# {project_name}

## 프로젝트 개요
Node.js + TypeScript 기반 API 서버

## 기술 스택
- Node.js 18+, TypeScript 5.0+
- Express.js / Fastify
- PostgreSQL (Prisma ORM)
- Jest (단위 테스트), Supertest (E2E)

## 디렉토리 구조
```
src/
  controllers/   # 라우트 핸들러
  services/      # 비즈니스 로직
  middleware/    # Express 미들웨어
  models/        # Prisma 스키마 / 타입
  utils/         # 공통 유틸
tests/
  unit/
  e2e/
```

## 코딩 규칙
- API 엔드포인트 접두어: `/api/v1/`
- 에러 처리: `src/middleware/errorHandler.ts` 사용
- 환경 변수: `.env.example` 에 정의, `.env` 는 gitignore
- 비동기: async/await 우선, Promise 체인 지양

## 빌드 & 테스트 명령
```bash
npm run dev        # 개발 서버 (ts-node-dev)
npm run build      # 프로덕션 빌드
npm run test       # 단위 테스트
npm run test:e2e   # E2E 테스트
npm run lint       # ESLint 검사
npm run typecheck  # TypeScript 타입 검사
```

## 주의 사항
- `.env`, `.env.*` 파일을 절대 읽거나 커밋하지 마세요
- `node_modules/`, `dist/` 는 편집 대상에서 제외하세요
""",

        "python": f"""\
# {project_name}

## 프로젝트 개요
Python 웹 애플리케이션

## 기술 스택
- Python 3.11+
- FastAPI / Django / Flask
- SQLAlchemy (ORM)
- pytest (테스트)
- Black + Ruff (코드 품질)

## 디렉토리 구조
```
src/
  api/        # 라우터 / 엔드포인트
  core/       # 설정, 의존성 주입
  models/     # DB 모델
  schemas/    # Pydantic 스키마
  services/   # 비즈니스 로직
tests/
```

## 코딩 규칙
- 타입 힌트 필수
- 함수형 우선, 클래스는 상태가 필요할 때만
- 환경 변수: `pydantic-settings` 또는 `python-dotenv`

## 빌드 & 테스트 명령
```bash
pip install -r requirements.txt
uvicorn src.main:app --reload   # 개발 서버
pytest                          # 전체 테스트
pytest -v -k "unit"             # 단위 테스트만
black src/ tests/               # 포매팅
ruff check src/                 # 린트
```

## 주의 사항
- `.env`, `*.secret` 파일을 절대 읽지 마세요
- `__pycache__/`, `.venv/`, `*.pyc` 는 편집 대상 제외
""",

        "react": f"""\
# {project_name}

## 프로젝트 개요
React / Next.js 프론트엔드

## 기술 스택
- React 18+, Next.js 14+ (App Router)
- TypeScript 5.0+
- Tailwind CSS
- Zustand (상태 관리)
- React Query (서버 상태)

## 디렉토리 구조 (Next.js App Router)
```
app/
  (auth)/       # 인증 관련 라우트
  (main)/       # 메인 레이아웃 라우트
  api/          # Route Handlers
components/
  ui/           # 범용 UI 컴포넌트
  features/     # 도메인별 컴포넌트
hooks/
lib/            # 유틸 함수
stores/         # Zustand 스토어
types/
```

## 코딩 규칙
- 컴포넌트: 함수형 + 화살표 함수
- 스타일: Tailwind CSS 클래스 우선
- 데이터 페칭: React Query / SWR
- 폼: React Hook Form + Zod

## 명령
```bash
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run test     # 단위 테스트 (Vitest)
npm run lint     # ESLint
npm run typecheck
```

## 주의 사항
- `next/image` 는 반드시 width/height 지정
- 서버 컴포넌트 / 클라이언트 컴포넌트 구분 명확히
- 환경 변수: `NEXT_PUBLIC_` 접두어가 없으면 서버 전용
""",

        "fullstack": f"""\
# {project_name}

## 프로젝트 개요
Full-Stack 웹 애플리케이션 (모노레포)

## 구조
```
packages/
  backend/    # Node.js + TypeScript API
  frontend/   # React + Vite
  shared/     # 공유 타입 / 유틸
```

## 기술 스택
- 백엔드: Node.js 18+, TypeScript, Express, Prisma, PostgreSQL
- 프론트엔드: React 18+, TypeScript, Vite, Tailwind CSS
- 빌드: Turborepo / pnpm workspaces

## 명령
```bash
pnpm dev               # 전체 개발 서버
pnpm build             # 전체 빌드
pnpm test              # 전체 테스트
pnpm --filter backend  # 백엔드만
pnpm --filter frontend # 프론트엔드만
```

## 주의 사항
- `.env` 파일은 각 패키지 루트에 위치
- `node_modules/`, `dist/`, `.turbo/` 제외
""",

        "ml": f"""\
# {project_name}

## 프로젝트 개요
머신러닝 / 데이터 사이언스 프로젝트

## 기술 스택
- Python 3.11+, Jupyter Notebook
- PyTorch / TensorFlow / scikit-learn
- pandas, numpy, matplotlib
- MLflow (실험 추적)

## 디렉토리 구조
```
data/
  raw/         # 원본 데이터 (gitignore)
  processed/   # 전처리 완료
notebooks/     # EDA / 실험
src/
  data/        # 데이터 로더
  models/      # 모델 정의
  training/    # 학습 루프
  evaluation/  # 평가 메트릭
  utils/
configs/       # 하이퍼파라미터 YAML
```

## 명령
```bash
python -m src.training.train --config configs/baseline.yaml
python -m src.evaluation.evaluate --checkpoint checkpoints/best.pt
jupyter lab
mlflow ui
```

## 주의 사항
- `data/raw/`, `*.pkl`, `*.pt` (대용량) 는 Git LFS 또는 gitignore
- API 키, 데이터 경로는 `.env` 관리
""",

        "generic": f"""\
# {project_name}

## 프로젝트 개요
(프로젝트 설명을 여기에 작성하세요)

## 기술 스택
(사용 기술을 여기에 작성하세요)

## 디렉토리 구조
```
src/
tests/
docs/
```

## 빌드 & 테스트
(명령을 여기에 작성하세요)

## 코딩 규칙
(팀 규칙을 여기에 작성하세요)

## 주의 사항
- `.env`, 비밀 키가 포함된 파일을 절대 읽지 마세요
""",
    }
    return textwrap.dedent(templates.get(project_type, templates["generic"]))


def settings_json(project_type: str) -> dict:
    base = {
        "model": "claude-sonnet-4-6",
        "permissions": {
            "allow": [],
            "deny": [
                "Read(.env)",
                "Read(.env.*)",
                "Read(**/*.secret)",
                "Bash(rm -rf *)",
                "Bash(git push --force *)",
            ],
            "defaultMode": "acceptEdits",
        },
        "env": {},
        "hooks": {
            "PostToolUse": [
                {
                    "matcher": "Edit|Write",
                    "hooks": [
                        {
                            "type": "command",
                            "command": "bash .claude/hooks/lint-check.sh",
                        }
                    ],
                }
            ]
        },
    }

    type_allow = {
        "nodejs": [
            "Bash(npm run *)",
            "Bash(npm test *)",
            "Bash(npx *)",
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Bash(git diff *)",
            "Bash(git log *)",
            "Read(./src/**)",
            "Read(./tests/**)",
            "Read(./package.json)",
            "Read(./tsconfig.json)",
        ],
        "python": [
            "Bash(python *)",
            "Bash(pip *)",
            "Bash(pytest *)",
            "Bash(black *)",
            "Bash(ruff *)",
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Bash(git diff *)",
            "Read(./src/**)",
            "Read(./tests/**)",
            "Read(./requirements*.txt)",
        ],
        "react": [
            "Bash(npm run *)",
            "Bash(npx *)",
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Bash(git diff *)",
            "Read(./app/**)",
            "Read(./components/**)",
            "Read(./lib/**)",
            "Read(./public/**)",
        ],
        "fullstack": [
            "Bash(pnpm *)",
            "Bash(npm run *)",
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Bash(git diff *)",
            "Read(./packages/**)",
        ],
        "ml": [
            "Bash(python *)",
            "Bash(pip *)",
            "Bash(pytest *)",
            "Bash(jupyter *)",
            "Bash(mlflow *)",
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Read(./src/**)",
            "Read(./notebooks/**)",
            "Read(./configs/**)",
        ],
        "generic": [
            "Bash(git add *)",
            "Bash(git commit *)",
            "Bash(git status)",
            "Bash(git diff *)",
            "Read(./**)",
        ],
    }

    type_env = {
        "nodejs":    {"NODE_ENV": "development"},
        "python":    {"PYTHONPATH": "src"},
        "react":     {"NODE_ENV": "development"},
        "fullstack": {"NODE_ENV": "development"},
        "ml":        {"PYTHONPATH": "src"},
        "generic":   {},
    }

    base["permissions"]["allow"] = type_allow.get(project_type, type_allow["generic"])
    base["env"] = type_env.get(project_type, {})
    return base


def settings_local_json(project_type: str) -> dict:
    return {
        "_comment": "이 파일은 .gitignore에 추가하세요 — 개인 환경 전용",
        "permissions": {
            "allow": [
                "Bash(docker *)",
                "Bash(docker-compose *)",
            ]
        },
        "env": {
            "LOCAL_API_KEY": "여기에_API_키_입력",
            "DEBUG": "true",
        },
    }


def lint_check_sh(project_type: str) -> str:
    scripts = {
        "nodejs": """\
#!/usr/bin/env bash
# 편집 후 자동 린트 & 타입 검사
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

# 변경된 .ts / .tsx 파일만 검사
CHANGED=$(git diff --name-only --diff-filter=ACM 2>/dev/null | grep -E '\\.(ts|tsx)$' || true)
if [ -z "$CHANGED" ]; then
  exit 0
fi

echo "▶ ESLint..."
npx eslint $CHANGED --max-warnings=0 2>&1 | tail -5

echo "▶ TypeScript 타입 검사..."
npx tsc --noEmit --skipLibCheck 2>&1 | tail -10

echo "✓ 검사 완료"
""",

        "python": """\
#!/usr/bin/env bash
# 편집 후 자동 포매팅 & 린트
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

CHANGED=$(git diff --name-only --diff-filter=ACM 2>/dev/null | grep -E '\\.py$' || true)
if [ -z "$CHANGED" ]; then
  exit 0
fi

echo "▶ Black 포매팅 검사..."
black --check $CHANGED 2>&1 | tail -5

echo "▶ Ruff 린트..."
ruff check $CHANGED 2>&1 | tail -10

echo "✓ 검사 완료"
""",

        "react": """\
#!/usr/bin/env bash
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

CHANGED=$(git diff --name-only --diff-filter=ACM 2>/dev/null | grep -E '\\.(ts|tsx|js|jsx)$' || true)
if [ -z "$CHANGED" ]; then
  exit 0
fi

echo "▶ ESLint..."
npx eslint $CHANGED --max-warnings=0 2>&1 | tail -5

echo "▶ TypeScript 타입 검사..."
npx tsc --noEmit 2>&1 | tail -10

echo "✓ 검사 완료"
""",

        "ml": """\
#!/usr/bin/env bash
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"

CHANGED=$(git diff --name-only --diff-filter=ACM 2>/dev/null | grep -E '\\.py$' || true)
if [ -z "$CHANGED" ]; then
  exit 0
fi

echo "▶ Black..."
black --check $CHANGED 2>&1 | tail -5

echo "▶ Ruff..."
ruff check $CHANGED 2>&1 | tail -5

echo "✓ 검사 완료"
""",
    }
    default = """\
#!/usr/bin/env bash
set -euo pipefail
cd "$CLAUDE_PROJECT_DIR"
echo "✓ 린트 훅 실행 완료 (프로젝트에 맞게 수정하세요)"
"""
    return scripts.get(project_type, default)


def validate_npm_sh() -> str:
    return """\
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
"""


def gitignore_additions() -> str:
    return """\

# Claude Code 개인 설정 (자동 추가)
.claude/settings.local.json
"""


# ── 파일 생성 함수 ─────────────────────────────────────────────────────────────

def write_file(path: Path, content: str, overwrite: bool = False) -> bool:
    if path.exists() and not overwrite:
        print(f"  ⚠  건너뜀 (이미 존재): {path.relative_to(path.anchor)}")
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    action = "덮어씀" if path.exists() else "생성"
    print(f"  ✓ {action}: {path}")
    return True


def write_json(path: Path, data: dict, overwrite: bool = False) -> bool:
    return write_file(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n", overwrite)


def setup_project(
    project_path: Path,
    project_type: str,
    project_name: str,
    overwrite: bool = False,
) -> None:
    print(f"\n{'='*60}")
    print(f"  Claude Code 설정 생성 중...")
    print(f"  경로: {project_path}")
    print(f"  타입: {PROJECT_TYPES[project_type]}")
    print(f"{'='*60}\n")

    # 1. CLAUDE.md
    write_file(
        project_path / "CLAUDE.md",
        claude_md(project_type, project_name),
        overwrite,
    )

    # 2. .claude/settings.json
    write_json(
        project_path / ".claude" / "settings.json",
        settings_json(project_type),
        overwrite,
    )

    # 3. .claude/settings.local.json
    write_json(
        project_path / ".claude" / "settings.local.json",
        settings_local_json(project_type),
        overwrite,
    )

    # 4. Hooks
    hooks_dir = project_path / ".claude" / "hooks"
    hooks_dir.mkdir(parents=True, exist_ok=True)

    lint_path = hooks_dir / "lint-check.sh"
    write_file(lint_path, lint_check_sh(project_type), overwrite)
    if lint_path.exists():
        lint_path.chmod(0o755)

    validate_path = hooks_dir / "validate-npm.sh"
    write_file(validate_path, validate_npm_sh(), overwrite)
    if validate_path.exists():
        validate_path.chmod(0o755)

    # 5. .gitignore 업데이트
    gitignore_path = project_path / ".gitignore"
    addition = gitignore_additions()
    if gitignore_path.exists():
        existing = gitignore_path.read_text(encoding="utf-8")
        if "settings.local.json" not in existing:
            gitignore_path.write_text(existing + addition, encoding="utf-8")
            print(f"  ✓ .gitignore 업데이트: settings.local.json 추가")
        else:
            print(f"  ⚠  .gitignore 이미 settings.local.json 포함")
    else:
        write_file(gitignore_path, addition.strip() + "\n", overwrite)

    # 6. 결과 요약
    print(f"\n{'='*60}")
    print("  생성된 파일 구조:")
    print("  ├── CLAUDE.md              ← 프로젝트 컨텍스트 (Git 커밋)")
    print("  ├── .gitignore             ← settings.local.json 제외")
    print("  └── .claude/")
    print("      ├── settings.json      ← 팀 공유 설정 (Git 커밋)")
    print("      ├── settings.local.json← 개인 설정 (Git 제외)")
    print("      └── hooks/")
    print("          ├── lint-check.sh  ← 편집 후 자동 린트")
    print("          └── validate-npm.sh← 위험 명령 차단")
    print(f"{'='*60}")
    print("\n  다음 단계:")
    print("  1. CLAUDE.md 내용을 실제 프로젝트에 맞게 수정하세요")
    print("  2. settings.json 의 권한 목록을 필요에 맞게 조정하세요")
    print("  3. settings.local.json 에 개인 API 키를 입력하세요")
    print("  4. git add CLAUDE.md .claude/settings.json .claude/hooks/")
    print("  5. Claude Code 를 재시작하면 설정이 자동 적용됩니다\n")


# ── CLI ────────────────────────────────────────────────────────────────────────

def prompt_choice(prompt: str, choices: list[str]) -> str:
    for i, c in enumerate(choices, 1):
        print(f"  {i}. {c}")
    while True:
        try:
            val = input(f"\n{prompt} (1-{len(choices)}): ").strip()
            idx = int(val) - 1
            if 0 <= idx < len(choices):
                return choices[idx]
        except (ValueError, EOFError):
            pass
        print("  올바른 번호를 입력하세요.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Claude Code 프로젝트별 최적화 설정 자동화",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="\n".join(
            f"  {k:12} — {v}" for k, v in PROJECT_TYPES.items()
        ),
    )
    parser.add_argument(
        "--type", choices=list(PROJECT_TYPES.keys()),
        help="프로젝트 타입",
    )
    parser.add_argument(
        "--path", default=".",
        help="프로젝트 루트 경로 (기본값: 현재 디렉토리)",
    )
    parser.add_argument(
        "--name", default=None,
        help="프로젝트 이름 (기본값: 폴더명)",
    )
    parser.add_argument(
        "--overwrite", action="store_true",
        help="기존 파일 덮어쓰기",
    )
    args = parser.parse_args()

    project_path = Path(args.path).resolve()
    project_name = args.name or project_path.name

    # 인터랙티브 타입 선택
    if args.type:
        project_type = args.type
    else:
        print("\nClaude Code 프로젝트 타입을 선택하세요:\n")
        type_keys = list(PROJECT_TYPES.keys())
        labels = [f"{k:12} — {v}" for k, v in PROJECT_TYPES.items()]
        chosen_label = prompt_choice("번호 입력", labels)
        project_type = type_keys[labels.index(chosen_label)]

    setup_project(project_path, project_type, project_name, args.overwrite)


if __name__ == "__main__":
    main()
