# push-community Planning Document

> **Summary**: 어드민이 푸시·피드 게시글을 발행하고, 앱 사용자가 동의 기반 FCM 수신·댓글·신고로 참여하는 경량 커뮤니티
>
> **Project**: push-community (신규)
> **Version**: 0.8.0
> **Author**: PDCA Plan
> **Date**: 2026-06-18
> **Status**: Approved (결정 1~80 + 호스팅·DB v0.8 반영)

---

## Executive Summary

| Perspective | Content |
|-------------|---------|
| **Problem** | 운영자→사용자 일방향 공지·피드백 수집 채널 부재 |
| **Solution** | monorepo: **User API** + **Admin** (Vercel) + **Flutter** + **Supabase(PostgreSQL)** + Firebase (**FCM·App Auth만**) |
| **Function/UX Effect** | **동의자만** FCM; 게시글당 **푸시 1회**; Read/Write **API**; 댓글 stub·신고·Admin MFA |
| **Core Value** | **무료 티어 MVP** → Phase 2(Email·좋아요·복구 등) 확장 |

---

## Context Anchor

| Key | Value |
|-----|-------|
| **WHY** | 운영 공지와 사용자 반응을 하나의 피드로 연결 |
| **WHO** | Admin 1명(MFA), 앱 사용자(Google/Apple P0) |
| **RISK** | API 남용, FCM 실패, UGC 신고 악용, Admin 탈취 → MFA·rate limit |
| **SUCCESS** | P0 smoke 3 E2E + 동의자 FCM + 댓글·신고·Admin 모더레이션 |
| **SCOPE** | **P0** 아래 §2.3 / **Phase 2** §2.4 |

---

## 1. Overview

### 1.1 Purpose

운영자(Admin)가 게시글을 앱 피드에 올리고, 선택적으로 FCM 푸시(1회)를 발송한다. 사용자는 Flutter 앱에서 피드·댓글·신고로 참여한다.

### 1.2 Background

- obono 등과 **독립** 신규 프로젝트
- **Flutter 단독** (웹 클라이언트 없음)
- **Read API 전부** + **Write API**(댓글·신고·토큰·Admin) — **DB 클라이언트 직접 접근 없음** (API·service role만)

### 1.3 System Components

| 축 | P0 |
|----|-----|
| **api-user** | Next.js Vercel — `/api/v1/*` Flutter User API |
| **admin** | Next.js Vercel — Admin UI + Admin API + 공개 `/terms`, `/privacy` |
| **app** | Flutter `com.pushcommunity.app`, Riverpod, ko.arb |
| **supabase** | **PostgreSQL** — posts, comments, reports, tokens, settings 등 **전체 영속 데이터** |
| **firebase** | **FCM** + **App Auth**(Google/Apple/Anonymous) + Analytics + Crashlytics (**DB 없음**) |
| **infra** | Supabase **dev + prod**, Firebase **dev + prod**(FCM/Auth), P0 **수동 배포**, Vercel Hobby 2프로젝트 |

### 1.4 Repository (monorepo)

```
push-community/
├── admin/          # Admin UI + Admin API (Auth.js + TOTP)
├── api-user/       # Flutter User API (Vercel 별도 프로젝트)
├── app/            # Flutter
├── firebase/       # FCM service account, Auth 설정 (Firestore/rules 없음)
├── supabase/       # migrations, seed (blocked_words 초기 빈)
└── docs/
```

### 1.5 Hosting & Cost Assumptions (v0.8)

**방향**: P0·초기 사용자 기준 **월 0원에 가깝게** 운영. **완전 무제한 무료는 아님.**

| 서비스 | P0 티어 | 무료 한도(대략) | 유료 전환 트리거 |
|--------|---------|-----------------|------------------|
| **Vercel** | Hobby | 함수·대역width·빌드 한도 | 트래픽·API 호출 급증, 상용 SLA |
| **Supabase** | Free | 500MB DB, Auth(Admin용 선택), REST | DB 용량·연결·MAU 초과 |
| **Firebase** | Spark | FCM·Auth MAU·Analytics | 대량 FCM batch, Auth MAU 초과 |
| **Flutter 앱** | — | 호스팅 비용 없음 | 스토어 등록비 별도 |

**비용 최소화 설계 포인트**

- **DB → Supabase PostgreSQL**: Firestore read 과금·예측 어려움 회피; 신고·rate limit·이력에 **SQL transaction** 적합
- **Firebase 범위 축소**: FCM + App Auth + Analytics/Crashlytics만 — **Identity Platform MFA(Blaze) 불필요**
- **Admin MFA**: **Auth.js + Email/Password + TOTP** (Admin 전용, Supabase `admins` 테이블)
- **Read API 전부**: 앱이 DB 직접 접근하지 않음 → Supabase **service role은 서버(Vercel)만**

**예상 P0 월 비용**: Admin 1명·동의자 ~1,000·일 1~2회 푸시 → **$0**. 동의자 1만+·일일 다수 푸시·Vercel 한도 초과 시 **Supabase Pro / Vercel Pro / Firebase Blaze** 검토.

---

## 2. Scope

### 2.1 P0 In Scope

#### Infrastructure
- [ ] **Supabase dev/prod** (PostgreSQL migrations)
- [ ] Firebase dev/prod (**FCM + App Auth** only)
- [ ] Admin **Auth.js + Email/Password + TOTP MFA**
- [ ] User API + Admin API (**Vercel 2프로젝트**, `/api/v1/*`)
- [ ] OpenAPI spec (User + Admin)
- [ ] FCM + APNs, Android channel `push_community_alerts`
- [ ] Crashlytics + Firebase Analytics (6 events)

#### 게시글·푸시
- [ ] status: **`published` \| `archived`만** (draft 없음)
- [ ] 제목 **40자** / 본문 **100자**
- [ ] 발행 시 **푸시 발송 체크박스**(기본 **ON**); OFF → 피드만
- [ ] **`pushSentAt` 1회만** — 이후 Admin 상세에서만 추가 발송 가능(`pushSentAt==null`일 때)
- [ ] FCM: **title=제목, body=본문 전체**(100자 이내)
- [ ] 실패 토큰 → **`fcm_tokens.active=false` 즉시**
- [ ] Admin **앱 UI 미리보기**, archived, **hard delete 없음**

#### User API · 보안
- [ ] Read **전부 API** (피드·상세·댓글·설정) — status별 **content 마스킹**
- [ ] Write: 댓글 CRUD·신고·토큰·금칙어 검사 — **전부 API**
- [ ] Auth: **Firebase Bearer**; 비로그인 **Anonymous token**(lazy: 동의/피드 진입)
- [ ] Rate limit: **IP 60/min + uid 30/min**; 댓글 **1분 3**; 신고 **1일 20**
- [ ] 에러: `{ error: { code, message, fieldErrors? } }`
- [ ] `blocked_words` **PostgreSQL** + **Admin CRUD** (초기 빈 seed)

#### Flutter App
- [ ] Google + **Apple** 로그인 (Email **Phase 2**)
- [ ] Anonymous lazy sign-in; **`users` 없음** — `fcm_tokens`만
- [ ] **pushConsent** on `fcm_tokens` + **`consent_logs`**
- [ ] pull-to-refresh; 피드·댓글 **20/page**
- [ ] foreground FCM → **in-app 배너**
- [ ] 딥링크 `pushcommunity://posts/{id}`; archived → **피드+토스트**
- [ ] 댓글 **200자**, 수정 무제한,「**수정됨**」; stub·hidden **액션 불가**
- [ ] **회원탈퇴**: Auth 삭제 + tokens/settings 삭제; 댓글 **「탈퇴한 사용자」**(userId 유지)
- [ ] 약관·개인정보: 앱 + Admin **공개 웹**; **termsVersion** 변경 → **업데이트 후 첫 실행 full-screen 재동의**
- [ ] i18n: **ko.arb**; 시간 **디바이스 로컬**; 오프라인 **에러 UI만**
- [ ] iOS **16+** / Android **10+**

#### Admin
- [ ] `admins` allowlist + **Auth.js TOTP MFA**; **Admin 1명**; 수동 bootstrap
- [ ] 게시글·댓글·`blocked_words` CRUD; 삭제/숨김 댓글 **원문·수정이력** 조회
- [ ] 게시글·댓글 **동일 금칙어 API** 검사

#### QA
- [ ] smoke **3케이스**: 발송→수신, 댓글, 신고→자동숨김

### 2.2 Out of Scope (Phase 2+)

- Email/비밀번호 auth, **좋아요**, Admin **배지**, **댓글 복구**
- Google↔Apple **계정 연동**, **App Check**, 커스텀 도메인, CI/CD 자동화
- draft, hard delete 게시글, Admin 감사 로그, idempotency, 오프라인 캐시
- 세그먼트 푸시, 대댓글, 웹 클라이언트, Apple-only iOS 대안

### 2.3 P0 vs Phase 2 매트릭스

| 기능 | P0 | Phase 2 |
|------|:--:|:-------:|
| Google/Apple 로그인 | ✅ | |
| Email auth | | ✅ |
| 좋아요 | | ✅ |
| FCM + pushConsent | ✅ | |
| Read/Write API | ✅ | |
| 댓글·신고·stub | ✅ | |
| Admin MFA | ✅ | |
| archived | ✅ | |
| 댓글 복구 | | ✅ |
| blocked_words Admin CRUD | ✅ | |
| Firebase Analytics 6종 | ✅ | |
| Supabase PostgreSQL | ✅ | |

---

## 3. Requirements

### 3.1 Functional Requirements (P0)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | **pushConsent+OS권한+active 토큰**만 FCM 발송 | Must |
| FR-01a | 게시글당 **푸시 1회** (`pushSentAt`); 재발송 UI/API 없음 | Must |
| FR-01b | 발행 시 **푸시 체크박스**(default ON); OFF=피드만; **상세에서 1회 발송** 가능 | Must |
| FR-02 | FCM 수신 → 알림; 탭 → `pushcommunity://posts/{id}` | Must |
| FR-03 | 미동의자: **in-app 피드·열람**; FCM 없음 | Must |
| FR-04 | 댓글 **Google/Apple 로그인** 필수 | Must |
| FR-05 | 댓글 **1depth** | Must |
| FR-07 | **신고 API** 1회/댓글; **1일 20회**/uid | Must |
| FR-08 | `reportCount>=5` → `hidden` + stub (API transaction) | Must |
| FR-09 | Admin **모든 댓글** 숨김/삭제; **원문·수정이력** 조회 | Must |
| FR-09a | deleted stub「삭제된 댓글」; **content DB 유지** | Must |
| FR-09b | hidden stub「숨김 처리된 댓글」 | Must |
| FR-09c | **복구** | Won't (Ph2) |
| FR-10~16 | Admin 게시글 목록·**published/archived**·발송 리포트 | Must |
| FR-17 | 본인 댓글 수정/삭제;「**수정됨**」; 이력 **Admin only** | Must |
| FR-18 | 댓글 최신순 **20/page** | Must |
| FR-19 | stub/hidden/본인댓글: **좋아요·신고 불가**; auto-hidden 본인 **수정/삭제 불가** | Must |
| FR-20 | 신고 1탭; Admin **필터**(배지 Ph2) | Must |
| FR-21 | Email auth | Won't (Ph2) |
| FR-23 | 약관 **최초·재동의**; `user_settings`+`consent_logs` | Must |
| FR-24 | Admin 발송 success/fail 건수 | Must |
| FR-25 | `edit_history` **Admin read only** | Must |
| FR-26 | Admin **allowlist + TOTP MFA**(Auth.js); 미충족 **403** | Must |
| FR-26a | MFA **enroll** 전 대시보드 불가 | Must |
| FR-27 | **User Read API** 전체; content 마스킹 | Must |
| FR-28 | **User Write API** (댓글·신고·토큰) | Must |
| FR-29 | **금칙어 API** (게시글·댓글); `blocked_words` Admin CRUD | Must |
| FR-30 | **회원탈퇴**; 「탈퇴한 사용자」; userId 유지 | Must |
| FR-31 | archived 게시글: **댓글 열람만**; 딥링크 → 피드+토스트 | Must |
| FR-32 | 공개 **`/terms`**, **`/privacy`** (Admin Next) | Must |

### 3.2 Non-Functional Requirements

| Category | Criteria |
|----------|----------|
| Performance | 상세+댓글 50건 p95 < 2s |
| Scalability | 동의자 1만 토큰 batch FCM |
| Security | Admin **Auth.js TOTP**; API rate limit; OpenAPI; DB server-side only |
| Reliability | FCM fail → token inactive |
| UX | foreground in-app 배너; pull-to-refresh |
| i18n | ko.arb P0 |
| OS | iOS 16+, Android 10+ (API 29) |

### 3.3 Business Rules

| Rule | Description |
|------|-------------|
| BR-01 | FCM 대상 = `active` ∧ `pushConsent` ∧ OS granted |
| BR-02 | `reportCount` = 고유 신고자 수 |
| BR-03~04 | hidden/deleted: 앱 stub; **content DB 유지**; Admin 원문 |
| BR-05 | 게시글 **40/100자**; 댓글 **200자**; non-whitespace **≥1** |
| BR-06~07 | 수정 이력 Admin only; 앱「**수정됨**」필수 |
| BR-08 | `pushSentAt` 설정 후 **푸시 영구 불가** |
| BR-09 | `pushConsent=false` → 발송 제외 |
| BR-10 | Anonymous **lazy**; 로그인 merge (OI-04 Design) |
| BR-11 | Email auth Ph2 — P0 해당 없음 |
| BR-12 | Admin 댓글 **전체** 필터 |
| BR-14 | Admin = `admins` allowlist ∧ **TOTP enrolled**(Auth.js session) |
| BR-15 | 게시글 **archived만** 내리기; hard delete 없음 |
| BR-16 | 탈퇴: tokens/settings 삭제; **userId 유지**; 표시「탈퇴한 사용자」 |
| BR-17 | API **IP 60/min, uid 30/min**; 댓글 1분3; 신고 1일20 |
| BR-18 | `consent_logs` append (push + terms) |

---

## 3.4 Product Policies

### 3.4.1 푸시·동의

- 온보딩: pushConsent + OS 권한
- `fcm_tokens`: pushConsent, pushConsentAt, active
- **`consent_logs`**: type, uid/device, version, at
- 로그아웃: 동의·토큰 유지(Anonymous)

### 3.4.2 게시글

| status | 앱 | 푸시 |
|--------|-----|------|
| published | ✅ | 체크 ON 시 1회 |
| archived | ❌ (딥링크→피드) | ❌ |

- 발행 UI: 제목/본문 + **☑ 푸시 발송**(default ON)
- `pushSentAt!=null` → 발송 버튼 비활성(409)

### 3.4.3 댓글

- 작성: 로그인 + 약관
- 수정: 무제한; hidden 본인 불가
- 삭제/숨김: stub 유지
- 피드·댓글: pull-to-refresh + 20/page

### 3.4.4 신고·모더레이션

- 1탭; 5회 auto-hidden; Admin 전체 숨김/삭제

### 3.4.5 Auth P0

| | P0 |
|---|-----|
| Google | ✅ |
| Apple | ✅ |
| Email | Ph2 |
| Anonymous | lazy (API/FCM) |

### 3.4.6 Admin

- **Auth.js** Email/Password + **TOTP MFA** (P0)
- Firebase Identity Platform **사용 안 함** (Blaze·비용 회피)
- 1 Admin; `admins` 테이블 + 수동 bootstrap

### 3.4.7 법무

- 개인정보·약관: 앱 + **Admin `/terms` `/privacy`**
- termsVersion 변경 → **full-screen 재동의**
- 한국 타깃

---

## 4. Success Criteria

### 4.1 Definition of Done (P0)

- [ ] smoke 3 통과
- [ ] 동의자 FCM E2E; 2차 푸시 409
- [ ] Read API 마스킹; Write API + rate limit
- [ ] stub·Admin 원문·MFA 403
- [ ] Analytics 6 + Crashlytics
- [ ] OpenAPI published

### 4.2 Analytics (P0)

`push_open`, `post_view`, `comment_create`, `admin_push_send`, `push_consent_changed`, `comment_report`

---

## 5. Data Model (Preview)

**저장소**: Supabase PostgreSQL. 앱·Admin UI는 **API 경유만** 접근.

```
posts
  id, title(≤40), body(≤100), status: published|archived
  push_sent_at?, push_stats(jsonb), published_at, created_by

comments
  id, post_id, user_id, user_display_name, content  # soft-delete 유지
  status: active|hidden|deleted
  deleted_by?, deleted_at?, hidden_at?, hidden_by?
  like_count(Ph2 default 0), report_count, created_at, updated_at

comment_edit_history  # Admin read only
  id, comment_id, content_before, content_after, edited_at

comment_reports
  comment_id, user_id (PK composite), created_at

comment_likes  # Ph2
  comment_id, user_id (PK composite)

fcm_tokens
  id, token, user_id(Anonymous|Firebase uid), platform
  active, push_consent, push_consent_at

consent_logs
  id, type: push|terms, uid?, device_id?, version, accepted_at

user_settings  # 로그인 사용자만
  user_id (PK), terms_accepted_at, terms_version

blocked_words
  id, word, created_at

admins
  id, email, password_hash, role, mfa_secret?, mfa_enrolled_at?
```

**Firebase**: Auth uid만 App↔API Bearer 검증에 사용. **Firestore 컬렉션 없음.**

---

## 6. Architecture

| Decision | Selected |
|----------|----------|
| **DB** | **Supabase PostgreSQL** (API server-side only) |
| User/Admin API | **Vercel 2프로젝트** (보안) |
| API version | **`/api/v1/*`** |
| App auth | **Firebase Auth** Bearer + Anonymous |
| Flutter | **Riverpod**, `com.pushcommunity.app` |
| Admin auth | **Auth.js + TOTP** (Supabase `admins`) |
| Push | **Firebase FCM** (Spark, FCM 전용) |
| Deploy P0 | **수동**; Vercel Hobby default URL |
| Cost target | **Free tier MVP** (§1.5) |

### DB 대안 검토 (v0.8 기록)

| 옵션 | 채택 | 사유 |
|------|:----:|------|
| **Supabase PostgreSQL** | ✅ | BaaS 무료 티어, SQL transaction, Admin·User API 공유 |
| Neon + ORM | — | 2순위; API 직접 구현 부담 |
| Firestore | ❌ | read 과금·신고 transaction·비용 예측 불리 |
| MongoDB Atlas | ❌ | 관계형·집계 불리 |

### Key Flow

```mermaid
sequenceDiagram
  participant Admin
  participant AdminAPI
  participant UserAPI
  participant DB as Supabase PG
  participant FCM
  participant App

  Admin->>AdminAPI: publish post (Auth.js session)
  AdminAPI->>DB: INSERT post
  AdminAPI->>FCM: multicast if push_sent_at null
  App->>UserAPI: GET /v1/posts (Firebase Bearer)
  UserAPI->>DB: SELECT + mask
  App->>UserAPI: POST comment/report
  UserAPI->>DB: INSERT + profanity + rate limit (transaction)
```

---

## 7. App IA

| Screen | Route |
|--------|-------|
| 온보딩 | `/onboarding` |
| 피드 | `/` |
| 상세 | `/posts/:id` |
| auth | `/auth` |
| 설정 | `/settings` |
| 약관 | `/terms` |

**Admin**: login → MFA enroll → dashboard; posts; post detail(+push); comments; blocked_words; preview

---

## 8. Open Items (Design)

| # | Item | Decision |
|---|------|----------|
| OI-01 | Admin Auth | **Auth.js + Email/TOTP** 확정; Firebase Admin MFA 미사용 |
| OI-02 | Anonymous merge | uid 토큰 이전 |
| OI-03 | edit_history 보관 | Admin only 확정 |
| OI-04 | likeCount Ph2 | 스키마 필드만 예약 |

---

## 9. Decision Log (1~80)

<details>
<summary>전체 결정 이력 (접기/펼치기)</summary>

| # | 결정 |
|---|------|
| 1 | 피드/푸시 체크박스(default ON), 푸시 1회 |
| 2 | Email: 인증 전 로그인 불가 (Ph2) |
| 3 | 신고·수정·Admin → **전부 API** |
| 4 | Admin 배지 Ph2 |
| 5 | stub 액션 전부 불가 |
| 6 | auto-hidden 본인 수정/삭제 불가 |
| 7 | pushConsent **fcm_tokens only** |
| 8 | **P0 극소** |
| 9 | **Apple P0** |
| 10 | 댓글 1분 3 |
| 11 | **Read API** + 마스킹 |
| 12 | **draft 없음** |
| 13 | **40/100자** |
| 14 | 다기기 토큰 허용 |
| 15 | **archived P0** |
| 16 | FCM title+body full |
| 17 | Firebase **dev+prod** |
| 18 | Admin **수동 bootstrap** (`admins` 테이블) |
| 19 | archived 댓글 **열람만** |
| 20 | displayName 없음 →「익명/사용자」 |
| 21 | 수정 **무제한** |
| 22 | foreground **in-app 배너** |
| 23 | Read **전부 API** |
| 24 | 약관 앱+웹, **재동의** |
| 25 | **탈퇴 P0** |
| 26 | 개인정보 앱+웹 P0 |
| 27 | 댓글 **200자** |
| 28 | 토큰 write **API** |
| 29 | i18n 구조; **ko P0** |
| 30 | iOS16/Android10 |
| 31~36 | 금칙어 API; fail token inactive; linking Ph2; Admin 1명; Analytics 6; blocked_words **PostgreSQL** |
| 37~44 | pull-refresh; Firebase session; 신고 1일20; legal routes; offline error; **API 분리**; Crashlytics; Bearer+Anonymous |
| 45~60 | Anonymous lazy; rate limit strict; push later detail; blocked_words CRUD; ko.arb; terms full-screen; deeplink; 탈퇴 표시; channel; published/archived; profanity posts; Vercel URL; manual CI; Analytics+Crashlytics |
| 61~80 | userId 유지; CORS N/A; archived redirect; smoke 3; preview P0; min 1 char; local time; App Check Ph2; consent_logs both; archive only; OpenAPI; Riverpod; terms log; no users anonymous; feed 20; v1 API; error JSON; no idempotency; com.pushcommunity.app; monorepo |
| 81 | **DB = Supabase PostgreSQL**; Firestore 미사용 |
| 82 | **Firebase = FCM + App Auth + Analytics/Crashlytics** |
| 83 | **Admin MFA = Auth.js TOTP** (Blaze 회피) |
| 84 | **무료 티어 MVP** 비용 가정 (§1.5) |
| 85 | monorepo **`supabase/`** migrations 추가 |

</details>

---

## 10. Next Steps

1. [x] Plan v0.7 결정 반영
2. [x] Plan v0.8 **호스팅·Supabase DB** 반영
3. [x] `/pdca design push-community`
4. [ ] monorepo scaffold: `admin/`, `api-user/`, `app/`, `firebase/`, `supabase/`, `packages/shared`
5. [ ] `/pdca do push-community --scope module-infra`

---

## Version History

| Ver | Date | Changes |
|-----|------|---------|
| 0.1~0.6 | 2026-06-18 | 초안~MFA |
| 0.7 | 2026-06-18 | 결정 1~80 전체 반영, P0/Ph2 분리, monorepo·API 분리 |
| **0.8** | 2026-06-18 | **§1.5 Hosting/Cost**, **Supabase PostgreSQL**, Firebase FCM·App Auth만, Admin Auth.js TOTP, 결정 81~85 |
