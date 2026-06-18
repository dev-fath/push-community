# push-community Design Document

> **Summary**: Supabase PostgreSQL + Vercel 2 API + Firebase(FCM/App Auth) + Flutter monorepo 상세 설계
>
> **Project**: push-community
> **Version**: 0.2.0
> **Author**: PDCA Design
> **Date**: 2026-06-18
> **Status**: Draft (Option C + Gap Review 반영)
> **Planning Doc**: [push-community.plan.md](../../01-plan/features/push-community.plan.md)

### Pipeline References

| Phase | Document | Status |
|-------|----------|--------|
| Phase 1 | Schema Definition | N/A (본 문서 §3) |
| Phase 2 | Coding Conventions | N/A (본 문서 §10) |
| Phase 3 | Mockup | N/A (P0 UI 최소) |
| Phase 4 | API Spec | N/A (본 문서 §4) |

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 운영 공지와 사용자 반응을 하나의 피드로 연결 |
| **WHO** | Admin 1명(MFA), 앱 사용자(Google/Apple P0) |
| **RISK** | API 남용, FCM 실패, UGC 신고 악용, Admin 탈취 → MFA·rate limit |
| **SUCCESS** | P0 smoke 3 E2E + 동의자 FCM + 댓글·신고·Admin 모더레이션 |
| **SCOPE** | **P0** Plan §2.3 / **Phase 2** Plan §2.4 |

---

## 1. Overview

### 1.1 Design Goals

- **무료 티어 MVP** 운영 (Vercel Hobby + Supabase Free + Firebase Spark)
- **DB 직접 접근 금지** — Flutter·Admin UI는 API만 호출
- **신고·rate limit·푸시 1회**를 SQL transaction으로 보장
- monorepo 4축(`admin`, `api-user`, `app`, `supabase`) 독립 배포 가능
- OpenAPI 기반 User/Admin API 계약 고정

### 1.2 Design Principles

- **Server-side only DB**: Supabase service role key는 Vercel server env만
- **Thin route, fat shared service**: API route는 검증·인증·응답만; 비즈니스는 `packages/shared`
- **Fail closed**: Admin MFA 미등록·allowlist 미일치 → 403
- **Mask at API boundary**: stub/hidden/deleted content는 User API에서 마스킹
- **P0 극소**: draft·CI·App Check·좋아요 UI 제외

---

## 2. Architecture Options

### 2.0 Architecture Comparison

| Criteria | Option A: Minimal | Option B: Clean | Option C: Pragmatic |
|----------|:-:|:-:|:-:|
| **Approach** | Route handler에 SQL·FCM 직접 | Domain/Application/Infrastructure 4계층 + shared pkg | `packages/shared` 서비스 + thin route |
| **New Packages** | 0 | 3~4 (`domain`, `application`, `infra`) | 1 (`packages/shared`) |
| **Complexity** | Low | High | Medium |
| **Maintainability** | Low (중복·결합) | High | High |
| **Effort (P0)** | 1~2주 | 3~4주 | 2~3주 |
| **Risk** | Medium (보안·중복) | Low | Low |
| **Free tier fit** | ✅ | △ (과설계) | ✅ |

**Selected**: **Option C — Pragmatic Balance**

**Rationale**: Plan v0.8의 P0 극소·monorepo·2 Vercel 프로젝트와 정합. Admin/User API가 동일 DB·FCM·금칙어 로직을 `packages/shared`로 공유하면서 Clean Architecture 수준의 경계는 유지.

### 2.1 System Diagram

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Flutter App │────▶│ api-user (Vercel)│────▶│ Supabase PG     │
│ Firebase Auth│    │ /api/v1/*        │     │ (service role)  │
└──────┬──────┘     └────────┬─────────┘     └─────────────────┘
       │                     │
       │ FCM                 │ packages/shared
       ▼                     ▼
┌─────────────┐     ┌──────────────────┐
│ Firebase FCM│◀────│ admin (Vercel)   │
└─────────────┘     │ Auth.js + TOTP   │
                    │ Admin API + /terms│
                    └──────────────────┘
```

### 2.2 Monorepo Layout

```
push-community/
├── packages/
│   └── shared/                 # DB, FCM, profanity, rate-limit, errors
│       ├── src/
│       │   ├── db/             # Supabase client, repositories
│       │   ├── fcm/            # multicast, token deactivate
│       │   ├── profanity/      # blocked_words check
│       │   ├── rate-limit/     # IP/uid/comment/report limits
│       │   ├── auth/           # Firebase token verify (user API)
│       │   └── types/          # DTO, error codes
│       └── package.json
├── api-user/                   # Next.js App Router
│   └── src/app/api/v1/
├── admin/                      # Next.js App Router + Auth.js
│   └── src/app/
│       ├── (admin)/            # protected dashboard
│       ├── api/admin/v1/
│       ├── terms/              # public
│       └── privacy/            # public
├── app/                        # Flutter
├── supabase/
│   └── migrations/
├── firebase/                   # FCM credentials, Auth config docs
└── docs/
    └── openapi/
        ├── user-api.yaml
        └── admin-api.yaml
```

### 2.3 Dependencies

| Component | Depends On | Purpose |
|-----------|------------|---------|
| api-user | shared, Firebase Admin SDK, Supabase | User Read/Write API |
| admin | shared, Auth.js, Supabase | Admin CRUD + MFA |
| app | api-user, Firebase Auth, FCM SDK | 클라이언트 |
| shared | Supabase JS, firebase-admin | 공통 비즈니스 |

### 2.4 Key Flows

#### 2.4.1 게시 발행 + 푸시 1회

```mermaid
sequenceDiagram
  participant A as Admin UI
  participant AA as Admin API
  participant DB as PostgreSQL
  participant FCM as Firebase FCM

  A->>AA: POST /admin/v1/posts { sendPush: true }
  AA->>DB: BEGIN; INSERT post; COMMIT
  alt sendPush && push_sent_at IS NULL
    AA->>DB: SELECT fcm_tokens WHERE active AND push_consent
    AA->>FCM: sendEachForMulticast (batch 500)
    AA->>DB: UPDATE push_sent_at, push_stats; deactivate failed tokens
  end
  AA-->>A: 201 + pushStats
```

#### 2.4.2 신고 → auto-hidden (transaction)

```mermaid
sequenceDiagram
  participant App
  participant UA as User API
  participant DB as PostgreSQL

  App->>UA: POST /v1/comments/:id/report
  UA->>DB: BEGIN
  UA->>DB: INSERT comment_reports ON CONFLICT DO NOTHING
  UA->>DB: UPDATE comments SET report_count = subquery
  UA->>DB: IF report_count >= 5 THEN status=hidden
  UA->>DB: COMMIT
  UA-->>App: 200 { reportCount, status }
```

#### 2.4.3 Anonymous → Google/Apple merge (OI-02)

1. Anonymous uid `A`로 `fcm_tokens`, `consent_logs` 존재
2. Google 로그인 → Firebase uid `G`
3. `POST /v1/auth/merge` (Bearer `G`) body: `{ fromUid: A }`
4. Server: Firebase Admin으로 `A`가 최근 Anonymous인지 검증
5. Transaction: `fcm_tokens.user_id A→G`, `consent_logs.uid` 이전, `user_settings` upsert
6. Client: Anonymous sign-out 후 `G` 세션 유지

**Merge 검증 규칙 (서버)**

| Rule | 처리 |
|------|------|
| `fromUid === toUid` | `400 MERGE_SAME_UID` |
| Bearer uid ≠ `toUid` | `403` |
| `fromUid` Firebase `sign_in_provider !== 'anonymous'` | `400 MERGE_NOT_ANONYMOUS` |
| `toUid`가 anonymous | `400 MERGE_TARGET_ANONYMOUS` |
| `fromUid`에 이미 merge 이력(`consent_logs` metadata 또는 `user_settings` flag) | `409 MERGE_ALREADY_DONE` |
| `fcm_tokens.token` UNIQUE 충돌 | `toUid` 토큰 우선, anonymous 쪽 deactivate |

#### 2.4.4 회원탈퇴 (`DELETE /account`)

```mermaid
sequenceDiagram
  participant App
  participant UA as User API
  participant DB as PostgreSQL
  participant FA as Firebase Admin

  App->>UA: DELETE /account (Bearer)
  UA->>DB: BEGIN
  UA->>DB: DELETE fcm_tokens WHERE user_id=uid
  UA->>DB: DELETE user_settings WHERE user_id=uid
  UA->>DB: UPDATE comments SET user_display_name='탈퇴한 사용자' WHERE user_id=uid
  UA->>DB: COMMIT
  UA->>FA: deleteUser(uid)
  alt Firebase delete 실패
    UA-->>App: 502 ACCOUNT_DELETE_PARTIAL (DB는 이미 반영, 재시도 안내)
  else success
    UA-->>App: 204
  end
```

- **댓글 `user_id`는 유지** (Plan BR-16)
- Firebase 삭제 실패 시: DB 롤백 **하지 않음** (GDPR 관점 DB 삭제 우선). Admin 수동 Firebase 정리.

### 2.5 FCM Push Specification

#### 2.5.1 발송 대상 (FR-01, BR-01)

서버 SQL 필터:

```sql
SELECT token, platform FROM fcm_tokens
WHERE active = TRUE AND push_consent = TRUE;
```

| 조건 | 검증 주체 | 비고 |
|------|-----------|------|
| `active = true` | 서버 | FCM fail 시 즉시 false |
| `push_consent = true` | 서버 | `consent_logs` append |
| OS notification granted | **클라이언트 only** | 서버 불가 → `push_consent=true`는 OS 허용 후에만 앱이 설정 |

`push_stats.skipped`: multicast 대상에서 **제외된 토큰 수** (= DB 조회 수 − 실제 send 시도 수, consent/active 필터 후 dedupe)

#### 2.5.2 Payload

```json
{
  "notification": {
    "title": "{post.title}",
    "body": "{post.body}"
  },
  "data": {
    "postId": "{uuid}",
    "deeplink": "pushcommunity://posts/{uuid}"
  },
  "android": {
    "notification": { "channelId": "push_community_alerts" }
  },
  "apns": {
    "payload": { "aps": { "sound": "default" } }
  }
}
```

- Flutter: `data.postId` → `pushcommunity://posts/{id}` 라우팅
- **archived 게시글 deeplink** (FR-31): 앱이 `GET /posts/:id` 후 `status=archived` → **피드 + 토스트**, 상세 진입 안 함

#### 2.5.3 Batch (동의자 1만, NFR)

- Firebase `sendEachForMulticast` **500 tokens/request**
- 순차 batch + 실패 token `active=false` bulk update
- `push_sent_at` 설정: **첫 batch 시작 전** `SELECT ... FOR UPDATE` 로 race 방지 (409)

```sql
UPDATE posts SET push_sent_at = NOW()
WHERE id = $1 AND push_sent_at IS NULL
RETURNING id;
-- 0 rows → 409 PUSH_ALREADY_SENT
```

### 2.6 Dev/Prod Environment

| Resource | dev | prod |
|----------|-----|------|
| Supabase project | `push-community-dev` | `push-community-prod` |
| Firebase project | `push-community-dev` | `push-community-prod` |
| Vercel `api-user` | Hobby project dev | Hobby project prod |
| Vercel `admin` | Hobby project dev | Hobby project prod |
| Flutter flavor | `--flavor dev` | `--flavor prod` |
| Env files | `.env.development` | `.env.production` |

**P0 배포**: 수동 (`vercel --prod`), 커스텀 도메인 Phase 2.

---

## 3. Data Model

### 3.1 ER Diagram

```
posts 1 ── N comments
comments 1 ── N comment_edit_history
comments 1 ── N comment_reports
fcm_tokens (N per user_id)
user_settings 1 ── 1 firebase uid
blocked_words (standalone)
admins (standalone)
consent_logs (append-only)
```

### 3.2 PostgreSQL Schema

```sql
-- supabase/migrations/001_initial.sql

CREATE TYPE post_status AS ENUM ('published', 'archived');
CREATE TYPE comment_status AS ENUM ('active', 'hidden', 'deleted');
CREATE TYPE consent_type AS ENUM ('push', 'terms');
CREATE TYPE platform_type AS ENUM ('ios', 'android');

CREATE TABLE posts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         VARCHAR(40) NOT NULL,
  body          VARCHAR(100) NOT NULL,
  status        post_status NOT NULL DEFAULT 'published',
  push_sent_at  TIMESTAMPTZ,
  push_stats    JSONB,  -- { success: int, failure: int, skipped: int }
  published_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by    UUID NOT NULL REFERENCES admins(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT posts_title_body_nonempty CHECK (
    length(trim(title)) >= 1 AND length(trim(body)) >= 1
  )
);

CREATE INDEX idx_posts_status_published_at ON posts (status, published_at DESC);

CREATE TABLE comments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id           UUID NOT NULL REFERENCES posts(id),
  user_id           VARCHAR(128) NOT NULL,  -- Firebase uid
  user_display_name VARCHAR(64),
  content           TEXT NOT NULL,
  status            comment_status NOT NULL DEFAULT 'active',
  report_count      INT NOT NULL DEFAULT 0,
  like_count        INT NOT NULL DEFAULT 0,  -- Ph2
  deleted_by        VARCHAR(128),
  deleted_at        TIMESTAMPTZ,
  hidden_at         TIMESTAMPTZ,
  hidden_by         UUID REFERENCES admins(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT comments_content_len CHECK (char_length(content) <= 200 AND length(trim(content)) >= 1)
);

CREATE INDEX idx_comments_post_created ON comments (post_id, created_at DESC);
CREATE INDEX idx_comments_status ON comments (status);

CREATE TABLE comment_edit_history (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id     UUID NOT NULL REFERENCES comments(id),
  content_before TEXT NOT NULL,
  content_after  TEXT NOT NULL,
  edited_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE comment_reports (
  comment_id UUID NOT NULL REFERENCES comments(id),
  user_id    VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE fcm_tokens (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token            TEXT NOT NULL UNIQUE,
  user_id          VARCHAR(128) NOT NULL,
  platform         platform_type NOT NULL,
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  push_consent     BOOLEAN NOT NULL DEFAULT FALSE,
  push_consent_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fcm_tokens_user ON fcm_tokens (user_id);
CREATE INDEX idx_fcm_tokens_push ON fcm_tokens (active, push_consent) WHERE active = TRUE;

CREATE TABLE consent_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        consent_type NOT NULL,
  uid         VARCHAR(128),
  device_id   VARCHAR(64),
  version     VARCHAR(32) NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_settings (
  user_id            VARCHAR(128) PRIMARY KEY,
  terms_accepted_at  TIMESTAMPTZ NOT NULL,
  terms_version      VARCHAR(32) NOT NULL,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE blocked_words (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word       VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admins (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email            VARCHAR(255) NOT NULL UNIQUE,
  password_hash    TEXT NOT NULL,
  role             VARCHAR(32) NOT NULL DEFAULT 'admin',
  mfa_secret       TEXT,  -- encrypted TOTP secret
  mfa_enrolled_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Rate limit (server-side; optional Redis Ph2 — P0: PostgreSQL or in-memory Vercel caveat)
CREATE TABLE rate_limit_buckets (
  bucket_key   VARCHAR(255) PRIMARY KEY,
  count        INT NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE app_config (
  key   VARCHAR(64) PRIMARY KEY,
  value JSONB NOT NULL
);
-- seed: { "termsVersion": "1.0.0", "termsContent": "...", "privacyContent": "..." }
```

### 3.3 Content Masking Rules (User API)

| Entity | Condition | API Response |
|--------|-----------|--------------|
| comment | `status=active` | full content |
| comment | `status=hidden` | `content: null`, `stub: "숨김 처리된 댓글"` |
| comment | `status=deleted` | `content: null`, `stub: "삭제된 댓글"` |
| comment | edited | `isEdited: true` (content는 현재값) |
| post | `status=archived` | **피드 목록 제외**; `GET /posts/:id` → 200 + `commentsReadOnly: true` |
| post | archived + deeplink | 앱: fetch 후 feed+toast (FR-31), API는 200 제공 |
| user | 탈퇴(uid exists, Auth deleted) | `userDisplayName: "탈퇴한 사용자"` |
| user | displayName null (Plan #20) | 저장 시 Firebase `displayName` ?? **「사용자」** |

### 3.4 `isEdited` 판정

DB 컬럼 추가 **없음**. User API 조회 시:

```sql
EXISTS (SELECT 1 FROM comment_edit_history h WHERE h.comment_id = c.id) AS is_edited
```

- active 댓글만 `isEdited=true` 표시 (hidden/deleted stub에도 이력 있으면 badge 유지 가능 — P0는 active만 badge)

### 3.5 Comment `actions` 매트릭스 (FR-19)

| status | owner | canEdit | canDelete | canReport |
|--------|:-----:|:-------:|:---------:|:---------:|
| active | yes | ✅ | ✅ | ❌ |
| active | no | ❌ | ❌ | ✅ |
| hidden | yes (auto-hidden) | ❌ | ❌ | ❌ |
| hidden | no | ❌ | ❌ | ❌ |
| deleted | * | ❌ | ❌ | ❌ |

- **좋아요** Ph2 — P0 `canLike` 필드 없음

### 3.6 Profanity (금칙어, FR-29)

| Rule | Value |
|------|-------|
| Algorithm | `blocked_words` **부분 일치** (substring) |
| Case | **ignore case** (`ILIKE` / lower compare) |
| Normalization | 연속 공백→1, trim 후 검사 |
| Match | word 길이 ≥2만 적용 (1자 seed 방지) |
| Scope | Admin 게시글·User/Admin 댓글 **동일 `ProfanityService`** |

### 3.7 TypeScript DTO (shared)

```typescript
// packages/shared/src/types/post.ts
export interface PostListItem {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface PostDetail extends PostListItem {
  status: 'published' | 'archived';
  commentsReadOnly: boolean; // true when archived
}

export interface CommentPublic {
  id: string;
  postId: string;
  userId: string;
  userDisplayName: string;
  content: string | null;
  stub?: string;
  isEdited: boolean;
  status: 'active' | 'hidden' | 'deleted';
  reportCount: number;
  createdAt: string;
  updatedAt: string;
  actions: { canEdit: boolean; canDelete: boolean; canReport: boolean };
}
```

---

## 4. API Specification

### 4.0 Authentication Semantics

| Endpoint auth | Bearer 없음 | Bearer valid | Bearer invalid/expired |
|---------------|-------------|--------------|------------------------|
| **Optional** (GET read) | anonymous | uid attached | **anonymous** (401 아님) |
| **Required** (write) | `401` | uid attached | `401` |
| **Non-anonymous required** | `401` | reject if anonymous | `401` |

- CORS: **불필요** (Flutter native only, Plan #61)
- Admin: Auth.js **HttpOnly cookie**, `SameSite=Lax`, CSRF는 Next.js Auth.js 기본

**Base URLs**

| API | Prefix | Auth |
|-----|--------|------|
| User | `https://{api-user}.vercel.app/api/v1` | `Authorization: Bearer {Firebase ID token}` |
| Admin | `https://{admin}.vercel.app/api/admin/v1` | Auth.js session cookie + MFA verified |

**Common error shape** (Plan BR):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "입력값을 확인해 주세요.",
    "fieldErrors": { "title": "40자 이하" }
  }
}
```

### 4.1 User API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/config` | None | termsVersion 등 공개 설정 |
| GET | `/posts` | Optional Bearer | published 피드, `?cursor=&limit=20` |
| GET | `/posts/:id` | Optional Bearer | 상세; **archived 200** + commentsReadOnly |
| GET | `/posts/:id/comments` | Optional Bearer | 최신순 20/page, 마스킹 |
| POST | `/posts/:id/comments` | Bearer (non-anonymous) | 댓글 작성 |
| PATCH | `/comments/:id` | Bearer owner | 수정 + edit_history |
| DELETE | `/comments/:id` | Bearer owner | soft delete |
| POST | `/comments/:id/report` | Bearer (non-anonymous) | 신고 1회/댓글 |
| PUT | `/fcm-tokens` | Bearer | upsert token + pushConsent |
| PATCH | `/fcm-tokens/consent` | Bearer | pushConsent + consent_logs |
| GET | `/settings` | Bearer | terms 상태 (로그인) |
| PUT | `/settings/terms` | Bearer | 약관 동의 + consent_logs |
| POST | `/auth/merge` | Bearer (non-anonymous) | Anonymous → auth merge |
| DELETE | `/account` | Bearer (non-anonymous) | 탈퇴 (§2.4.4) |

#### `GET /config`

**Response 200:**

```json
{
  "data": {
    "termsVersion": "1.0.0",
    "privacyVersion": "1.0.0",
    "termsUrl": "https://{admin}.vercel.app/terms",
    "privacyUrl": "https://{admin}.vercel.app/privacy"
  }
}
```

- 앱 cold start: `GET /config` → 로컬 `termsVersion` 비교 → 불일치 시 **full-screen 재동의**
- 로그인 사용자: `GET /settings`로 이중 확인

#### Pagination cursor

- Encoding: `base64url(JSON.stringify({ publishedAt, id }))`
- Sort: `published_at DESC, id DESC` (posts) / `created_at DESC, id DESC` (comments)

#### `GET /posts/:id`

**published 200:**

```json
{
  "data": {
    "id": "uuid",
    "title": "제목",
    "body": "본문",
    "status": "published",
    "publishedAt": "...",
    "commentsReadOnly": false
  }
}
```

**archived 200:** 동일 shape, `status: "archived"`, `commentsReadOnly: true`

**404:** 존재하지 않는 id

#### `GET /posts`

**Response 200:**

```json
{
  "data": [
    { "id": "uuid", "title": "제목", "body": "본문", "publishedAt": "2026-06-18T00:00:00Z" }
  ],
  "pagination": { "nextCursor": "opaque", "hasMore": true }
}
```

#### `POST /posts/:id/comments`

**Request:**

```json
{ "content": "댓글 내용" }
```

**Errors:** `401` (anonymous), `403` (`TERMS_REQUIRED`, **`POST_ARCHIVED`**), `400`, `429`

#### `POST /comments/:id/report`

**Response 200:**

```json
{ "data": { "reportCount": 5, "status": "hidden" } }
```

**Errors:** `409` (already reported), `400` (own comment / stub)

### 4.2 Admin API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/posts` | Admin+MFA | 발행 `{ title, body, status, sendPush }` |
| GET | `/posts` | Admin+MFA | 목록 필터 status |
| GET | `/posts/:id` | Admin+MFA | 상세 + pushStats |
| PATCH | `/posts/:id` | Admin+MFA | archive 등 |
| POST | `/posts/:id/push` | Admin+MFA | `push_sent_at==null`일 때 1회 |
| GET | `/comments` | Admin+MFA | 전체 필터 |
| GET | `/comments/:id` | Admin+MFA | **원문** + edit_history |
| PATCH | `/comments/:id/moderate` | Admin+MFA | hide/delete |
| CRUD | `/blocked-words` | Admin+MFA | GET list, POST create, DELETE by id |

**Blocked words Admin API**

| Method | Path | Body |
|--------|------|------|
| GET | `/blocked-words` | — |
| POST | `/blocked-words` | `{ "word": "..." }` |
| DELETE | `/blocked-words/:id` | — |

**Admin middleware chain:**

1. Auth.js session exists → else `401`
2. Email in `admins` → else `403`
3. `mfa_enrolled_at` set + TOTP verified in session → else `403 MFA_REQUIRED`
4. **MFA verified TTL**: session `mfaVerifiedAt` + **12h** 이내; 만료 시 `/mfa/verify` 리다이렉트

#### `POST /posts/:id/push`

**Success 200:** `{ data: { pushStats: { success, failure, skipped } } }`

**Error 409:** `PUSH_ALREADY_SENT` when `push_sent_at` not null

### 4.3 Public Routes (Admin Next.js pages)

| Path | Auth | Content |
|------|------|---------|
| `/terms` | None | `app_config.termsContent` |
| `/privacy` | None | `app_config.privacyContent` |

### 4.5 OpenAPI Skeleton

파일: `docs/openapi/user-api.yaml`, `docs/openapi/admin-api.yaml` (Do phase 산출)

**User API (발췌)**

```yaml
openapi: 3.1.0
info:
  title: push-community User API
  version: 1.0.0
paths:
  /config:
    get:
      operationId: getConfig
      responses:
        '200':
          description: Public config
  /posts:
    get:
      parameters:
        - name: cursor
          in: query
        - name: limit
          in: query
          schema: { type: integer, default: 20, maximum: 20 }
  /posts/{id}/comments:
    post:
      security: [{ firebase: [] }]
      responses:
        '403':
          description: TERMS_REQUIRED | POST_ARCHIVED
components:
  securitySchemes:
    firebase:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    Error:
      type: object
      properties:
        error:
          type: object
          properties:
            code: { type: string }
            message: { type: string }
            fieldErrors: { type: object }
```

---

## 5. UI/UX Design

### 5.1 Flutter App IA

| Screen | Route | Notes |
|--------|-------|-------|
| 온보딩 | `/onboarding` | pushConsent + OS permission |
| 피드 | `/` | pull-to-refresh, 20/page |
| 상세 | `/posts/:id` | 댓글; archived → input 비활성 + banner |
| 로그인 | `/auth` | Google, Apple |
| 설정 | `/settings` | pushConsent, logout, 탈퇴 |
| 약관 | `/terms` | WebView → Admin URL |

**State:** Riverpod `AsyncNotifier` + repository → User API

**FCM:** foreground → in-app banner; background → notification → deeplink; **archived post → feed+toast**

**Analytics / Crashlytics:** §5.4–5.6 (아래)

### 5.2 Admin UI

| Page | Path | Notes |
|------|------|-------|
| Login | `/login` | email/password |
| MFA Enroll | `/mfa/enroll` | QR TOTP |
| MFA Verify | `/mfa/verify` | login 후 |
| Dashboard | `/dashboard` | posts summary |
| Posts | `/posts` | list + create |
| Post Detail | `/posts/[id]` | preview, push btn, archive |
| Comments | `/comments` | filter all/status |
| Comment Detail | `/comments/[id]` | **원문**, edit history |
| Blocked Words | `/blocked-words` | CRUD |

**Stack:** Next.js App Router, Tailwind, shadcn/ui (P0 minimal)

### 5.3 Page UI Checklist

#### Flutter — Feed `/`

- [ ] List: post cards (title, body preview, publishedAt local)
- [ ] Pull-to-refresh
- [ ] Pagination: infinite scroll 20/page
- [ ] Empty state
- [ ] Error state (offline)
- [ ] Tap → `/posts/:id`

#### Flutter — Post Detail `/posts/:id`

- [ ] Post title + body
- [ ] Comment list (stub masked)
- [ ] Comment input (login required)
- [ ] Report button per comment (not own, not stub)
- [ ] Edit/delete on own active comments
- [ ]「수정됨」badge when isEdited
- [ ] archived: comment input **disabled**, banner 표시
- [ ] FCM deeplink + archived → **feed + toast** (FR-31)

#### Flutter — Onboarding `/onboarding`

- [ ] pushConsent toggle
- [ ] OS notification permission request
- [ ] Terms link + accept CTA
- [ ] Continue → feed

#### Admin — Post Create/Detail

- [ ] Fields: title (40), body (100)
- [ ] Checkbox: ☑ 푸시 발송 (default ON)
- [ ] Publish button
- [ ] Push stats display after send
- [ ] Push button disabled when push_sent_at set
- [ ] Archive action
- [ ] App preview panel (mobile frame mock)

#### Admin — Comments

- [ ] Table: postId, user, status, reportCount, createdAt
- [ ] Filter: all / active / hidden / deleted
- [ ] Row → detail with **full content** + edit history timeline

#### Admin — MFA Enroll

- [ ] QR code display
- [ ] TOTP verify input
- [ ] Block dashboard until enrolled

### 5.4 Firebase Analytics (P0, 6 events)

| Event | When | Params |
|-------|------|--------|
| `push_open` | FCM 탭 / deeplink 처리 | `postId` |
| `post_view` | 상세 진입 | `postId`, `status` |
| `comment_create` | 댓글 201 | `postId`, `commentId` |
| `admin_push_send` | Admin 발송 완료 (Admin web) | `postId`, `success`, `failure` |
| `push_consent_changed` | consent PATCH | `granted: bool` |
| `comment_report` | 신고 200 | `commentId` |

- Flutter: `firebase_analytics` + DebugView(dev)
- Admin: server log only P0 (`admin_push_send` optional)

### 5.5 Crashlytics (P0)

- Flutter: `FirebaseCrashlytics.instance` — `FlutterError.onError`, `PlatformDispatcher.onError`
- Non-fatal: API 5xx 연속 3회, FCM token register fail
- PII 로그 금지 (token, email)

### 5.6 Flutter Directory (P0)

```
app/lib/
├── main.dart
├── core/           # env, router, dio client
├── features/
│   ├── auth/
│   ├── feed/
│   ├── post_detail/
│   ├── onboarding/
│   └── settings/
├── services/       # fcm, analytics
└── l10n/           # ko.arb
```

---

## 6. Error Handling

### 6.1 Error Codes

| Code | HTTP | Cause |
|------|------|-------|
| `UNAUTHORIZED` | 401 | Missing/invalid Firebase or Admin session |
| `FORBIDDEN` | 403 | Anonymous comment, MFA required, not owner |
| `NOT_FOUND` | 404 | missing resource |
| `POST_ARCHIVED` | 403 | archived 게시글에 댓글 POST |
| `VALIDATION_ERROR` | 400 | Zod fail, length, empty |
| `PROFANITY_DETECTED` | 400 | blocked word match |
| `RATE_LIMITED` | 429 | IP/uid/comment/report limit |
| `ALREADY_REPORTED` | 409 | duplicate report |
| `PUSH_ALREADY_SENT` | 409 | push_sent_at set |
| `TERMS_REQUIRED` | 403 | terms not accepted |
| `MERGE_NOT_ANONYMOUS` | 400 | fromUid not anonymous |
| `MERGE_ALREADY_DONE` | 409 | merge replay |
| `ACCOUNT_DELETE_PARTIAL` | 502 | DB ok, Firebase delete fail |

### 6.2 Rate Limit Implementation (P0)

| Bucket | Key | Limit |
|--------|-----|-------|
| Global IP | `ip:{ip}` | 60/min |
| Global uid | `uid:{uid}` | 30/min |
| Comment | `comment:{uid}` | 3/min |
| Report | `report:{uid}:{date}` | 20/day |

**P0 storage:** PostgreSQL `rate_limit_buckets`

**P0 한계 (허용):** Vercel serverless 다인스턴스 → bucket drift 가능. Admin 1명·초기 MAU 기준 **soft limit**으로 수용. abuse 징후 시 Phase 2 **Upstash Redis** 전환.

**구현:** `INSERT ... ON CONFLICT` + window reset; comment/report는 별도 bucket key.

---

## 7. Security Considerations

- [x] Supabase **service role** — server env only, never `NEXT_PUBLIC_`
- [x] Firebase Admin SDK — verify ID token on User API
- [x] Auth.js `AUTH_SECRET`, bcrypt password, encrypted MFA secret
- [x] Zod validation on all write endpoints
- [x] SQL parameterized queries (Supabase client)
- [x] HTTPS only (Vercel default)
- [x] Rate limiting (§6.2)
- [x] Admin allowlist + MFA before any `/api/admin/v1/*`
- [x] MFA session TTL **12h** (§4.2)
- [x] CORS N/A — native app only
- [ ] App Check — Phase 2

**Env vars (summary)**

| Var | Scope | Used by |
|-----|-------|---------|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Server | admin, api-user |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Server | api-user (verify), admin (FCM) |
| `AUTH_SECRET`, `AUTH_URL` | Server | admin |
| `MFA_ENCRYPTION_KEY` | Server | admin TOTP secret at rest |

---

## 8. Test Plan

### 8.1 Scope

| Type | Target | Tool | Phase |
|------|--------|------|-------|
| L1 | User + Admin API | Vitest + supertest / curl | Do |
| L2 | Admin pages | Playwright | Do |
| L3 | smoke 3 E2E | Manual + Playwright optional | Check |

### 8.2 L1 API Scenarios

| # | Endpoint | Test | Expected |
|---|----------|------|----------|
| 1 | GET /v1/posts | published only | 200, archived excluded |
| 2 | POST /v1/comments | anonymous | 401 |
| 3 | POST /v1/comments/:id/report ×5 users | auto hidden | status hidden |
| 4 | POST /admin/v1/posts/:id/push ×2 | second push | 409 PUSH_ALREADY_SENT |
| 5 | Admin API without MFA | any | 403 MFA_REQUIRED |
| 6 | POST comment with blocked word | profanity | 400 PROFANITY_DETECTED |
| 7 | GET /v1/posts/:id archived | detail | 200, commentsReadOnly true |
| 8 | POST comment on archived post | — | 403 POST_ARCHIVED |
| 9 | GET /v1/config | termsVersion | 200 |
| 10 | DELETE /v1/account | 탈퇴 | 204, displayName stub |
| 11 | GET /v1/posts/:id/comments | hidden comment | stub, content null |

### 8.3 L3 Smoke 3 (P0 DoD)

| # | Scenario | Steps | Success |
|---|----------|-------|---------|
| 1 | FCM E2E | Admin publish+push → App consent → receive → tap deeplink | notification + detail |
| 2 | Comment | Login → post comment → visible in feed detail | 201 + list |
| 3 | Report auto-hide | 5 users report → stub shown | hidden stub |

### 8.4 Seed Data

| Entity | Min | Notes |
|--------|:---:|-------|
| admins | 1 | bootstrap script, MFA enrolled in test |
| posts | 2 | 1 published, 1 archived |
| comments | 3 | active, hidden, deleted |
| blocked_words | 1 | test word |
| fcm_tokens | 1 | test device token (FCM mock in L1) |

---

## 9. Layer Structure (Option C)

| Layer | Location | Responsibility |
|-------|----------|----------------|
| Presentation | `api-user/src/app`, `admin/src/app` | Route handlers, UI |
| Application | `packages/shared/src/services` | PostService, CommentService, PushService |
| Domain | `packages/shared/src/types`, rules | DTO, masking, validation rules |
| Infrastructure | `packages/shared/src/db`, `fcm` | Supabase, Firebase Admin |

**Import rule:** `admin`/`api-user` → `packages/shared` only (no cross-app imports)

---

## 10. Coding Conventions

| Target | Rule | Example |
|--------|------|---------|
| API routes | kebab path, camel JSON body | `/fcm-tokens`, `pushConsent` |
| DB columns | snake_case | `push_sent_at` |
| TS exports | PascalCase types, camelCase functions | `PostService`, `maskComment` |
| Flutter | snake_case files, Riverpod providers | `post_repository.dart` |
| Errors | `AppError` with code enum | `throw new AppError('RATE_LIMITED')` |

**Package manager:** pnpm workspace (`pnpm-workspace.yaml`)

---

## 11. Implementation Guide

### 11.1 Implementation Order

1. [ ] `supabase/migrations/001_initial.sql` + seed
2. [ ] `packages/shared` (db, errors, profanity, rate-limit)
3. [ ] `api-user` Firebase auth middleware + User API routes
4. [ ] `admin` Auth.js + MFA + Admin API + legal pages
5. [ ] FCM push service + Admin push UI
6. [ ] Flutter app (auth, feed, comments, FCM)
7. [ ] OpenAPI yaml + smoke 3

### 11.2 Open Items Resolution

| # | Item | Design Decision |
|---|------|-----------------|
| OI-01 | Admin Auth | Auth.js Credentials + `@auth/core` compatible TOTP (`otplib`) |
| OI-02 | Anonymous merge | §2.4.3 검증表 + transaction |
| OI-03 | edit_history | `comment_edit_history`; §3.4 EXISTS |
| OI-04 | likeCount Ph2 | column exists; endpoints/UI omitted P0 |

### 11.4 Admin Bootstrap

```bash
pnpm --filter admin run bootstrap:admin \
  --email admin@example.com \
  --password '<initial-password>'
```

- `scripts/bootstrap-admin.ts`: bcrypt hash → `admins` INSERT
- MFA enroll은 **첫 웹 로그인** 후 `/mfa/enroll` (Plan FR-26a)
- prod: 로컬 1회 실행 후 password rotate 권장

### 11.3 Session Guide

#### Module Map

| Module | Scope Key | Description | Est. Turns |
|--------|-----------|-------------|:----------:|
| Infra & DB | `module-infra` | supabase migrations, shared db client, env | 15–20 |
| Shared services | `module-shared` | profanity, rate-limit, FCM, masking | 20–25 |
| User API | `module-api-user` | /api/v1 routes, Firebase auth | 25–30 |
| Admin API+UI | `module-admin` | Auth.js MFA, CRUD, legal pages | 30–35 |
| Flutter app | `module-app` | auth, feed, comments, FCM, deeplink | 35–45 |

#### Recommended Session Plan

| Session | Command | Scope |
|---------|---------|-------|
| 1 | `/pdca do push-community --scope module-infra,module-shared` | DB + shared |
| 2 | `/pdca do push-community --scope module-api-user` | User API |
| 3 | `/pdca do push-community --scope module-admin` | Admin |
| 4 | `/pdca do push-community --scope module-app` | Flutter |
| 5 | `/pdca analyze push-community` | Check |

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1.0 | 2026-06-18 | Initial design, Option C, schema/API/MFA/session guide | PDCA Design |
| **0.2.0** | 2026-06-18 | Gap review: archived read-only, FCM spec, `/config`, merge/탈퇴, actions, Analytics, OpenAPI skeleton | PDCA Design |
