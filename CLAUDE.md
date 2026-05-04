# MyNodeProject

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
