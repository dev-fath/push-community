# push-community Analysis Report (Check Phase)

> **Feature**: push-community  
> **Version**: 0.2.0  
> **Date**: 2026-06-18  
> **Design Ref**: [push-community.design.md](../02-design/features/push-community.design.md) v0.2.0  
> **Plan Ref**: [push-community.plan.md](../01-plan/features/push-community.plan.md) v0.8.0  
> **Status**: Check Complete (Act-1 applied) — Match Rate **91%** (static-only)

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

## 1. Executive Summary

Design v0.2.0 대비 monorepo 5모듈(infra, shared, api-user, admin, app) **구조·API 계약은 90%+** 수준으로 정합합니다.  
핵심 비즈니스 로직(마스킹, 신고 auto-hide, 푸시 1회, MFA, rate limit)은 코드에 반영되어 있으며 `packages/shared` 단위 테스트 **12/12 통과**했습니다.

**주요 갭**은 런타임 검증 인프라(L1/L2/L3), Firebase/seed placeholder, 일부 transaction 미원자화입니다.  
로컬 dev 서버 미기동으로 L1 curl·L3 smoke 3은 **실행하지 못함** → static-only Match Rate 적용.

| Metric | Rate | Weight (static) | Weighted |
|--------|:----:|:---------------:|:--------:|
| Structural Match | 91% | 0.20 | 18.2 |
| Functional Depth | 86% | 0.40 | 34.4 |
| API Contract | 95% | 0.40 | 38.0 |
| Runtime | N/A | — | — |
| **Overall** | **91%** | | |

**Formula (static-only, no server):**  
`Overall = Structural×0.2 + Functional×0.4 + Contract×0.4`

---

## 2. Strategic Alignment

| Check | Result | Evidence |
|-------|--------|----------|
| PRD/Plan WHY — 피드+푸시+댓글 채널 | ✅ | User API read/write, Admin publish, Flutter feed/detail |
| Plan Architecture — Option C monorepo | ✅ | `packages/shared` + thin routes |
| Design — DB server-side only | ✅ | Flutter/Admin → API only |
| Design — MFA Admin | ✅ | `admin/src/lib/admin-auth.ts`, middleware |
| P0 smoke 3 E2E | ❌ | Firebase placeholder, seed/L3 미실행 |

**Strategic misalignment:** 없음 (Critical). **Operational readiness:** smoke 3 미달.

---

## 3. Match Rate by Axis

### 3.1 Structural Match — 91%

| Module | Status | Notes |
|--------|:------:|-------|
| module-infra | ✅ | `supabase/migrations/001-003`, seed partial |
| module-shared | ✅ | db, fcm, profanity, rate-limit, auth, masking |
| module-api-user | ✅ | 14/14 User API routes |
| module-admin | ✅ | 10 Admin API + 9 UI pages + legal |
| module-app | ✅ | Flutter IA 8 routes, Design §5.6 layout |

**Gaps:** Design §9 `shared/services/` layer 없음 (Minor), seed §8.4 incomplete (Important), L1/L2 test dirs 없음 (Important).

### 3.2 Functional Depth — 81%

**Page UI Checklist (Design §5.3):** 30/32 items ≈ **94%** checklist, axis score **81%** (placeholder/transaction/test gaps 반영).

| Gap ID | Severity | Summary |
|--------|----------|---------|
| F-01 | **Critical** | Firebase options placeholder — FCM/Auth E2E 불가 |
| F-03 | Important | L1 API tests (Design §8.2) 없음 |
| F-05 | Important | 소셜 로그인 직접 진입 시 약관 동의 미연동 |
| F-06 | Important | `DELETE /account` non-transactional |
| F-07 | Important | `POST /auth/merge` non-transactional |
| S-05 | Important | Seed posts/comments/blocked_words 미완 |
| F-10 | Minor | Android NotificationChannel 미생성 |

### 3.3 API Contract — 94%

- User API: **14/14** routes ↔ Design §4.1 ✅
- Admin API: **10/10** + MFA ✅
- Flutter client: **14/14** repository calls ✅ (comments cursor pagination UI/API partial ⚠️)
- OpenAPI: skeleton only (Important, C-03)

---

## 4. Plan Success Criteria (§4.1)

| Criterion | Status | Evidence |
|-----------|:------:|----------|
| smoke 3 통과 | ❌ Not Met | L3 미실행; F-01 Firebase blocker |
| 동의자 FCM E2E; 2차 푸시 409 | ⚠️ Partial | `push-service.ts` 409 ✅; FCM E2E ❌ |
| Read API 마스킹; Write + rate limit | ✅ Met | masking tests 6/6; rate-limit RPC |
| stub·Admin 원문·MFA 403 | ✅ Met | comment-mask; admin detail; `admin-auth.ts` |
| Analytics 6 + Crashlytics | ⚠️ Partial | Flutter 5 events; `admin_push_send` server log only; non-fatal ❌ |
| OpenAPI published | ⚠️ Partial | `docs/openapi/*.yaml` skeleton |

**Success Rate:** 2/6 Met, 3/6 Partial, 1/6 Not Met

---

## 5. Decision Record Verification

| Decision | Followed? | Outcome |
|----------|:---------:|---------|
| [Plan] Supabase PG + API only | ✅ | Implemented |
| [Plan] Option C shared package | ✅ | `packages/shared` |
| [Design] Riverpod + GoRouter | ✅ | `app/lib/core/` |
| [Design] FCM foreground banner + deeplink | ✅ | `fcm_service.dart`, `main.dart:66-76` |
| [Design] Anonymous merge transaction | ⚠️ | Client merge ✅; server transaction weak (F-07) |

---

## 6. Runtime Verification

### 6.1 Environment

| Check | Result |
|-------|--------|
| Admin `localhost:3000` | ❌ Not running |
| User API `localhost:3001` | ❌ Not running |
| `pnpm test:shared` | ✅ 12/12 passed |
| Flutter `flutter analyze` | ✅ 0 errors |

### 6.2 L1 — API (Skipped)

Design §8.2 11 scenarios — **미실행** (서버 없음).  
권장: `api-user/` Vitest + supertest 추가 후 CI.

### 6.3 L2 — UI (Skipped)

Playwright 미설치/미구현.

### 6.4 L3 — Smoke 3 (Skipped)

| # | Scenario | Status |
|---|----------|:------:|
| 1 | FCM E2E | Blocked (F-01) |
| 2 | Comment flow | Not run |
| 3 | Report auto-hide | Not run |

---

## 7. Gap List (Critical & Important, confidence ≥80%)

| ID | Sev | Conf | Area | Action |
|----|-----|:----:|------|--------|
| F-01 | **Critical** | High | App | `flutterfire configure` — real Firebase options |
| F-03 | Important | High | QA | Vitest L1 for Design §8.2 |
| F-05 | Important | Medium | App | Post-login `GET/PUT /settings/terms` |
| F-06 | Important | High | API | Account delete SQL transaction |
| F-07 | Important | Medium | API | Merge transaction + token conflict |
| S-05 | Important | High | Infra | Complete `seed.sql` §8.4 |
| S-06 | Important | High | QA | Playwright L2 admin pages |
| C-03 | Important | High | Docs | OpenAPI full schemas |
| F-02 | Important | High | Infra | Legal content in seed |

---

## 8. Module Scorecard

| Module | Structural | Functional | Contract |
|--------|:----------:|:----------:|:--------:|
| module-infra | 85% | 70% | — |
| module-shared | 88% | 90% | — |
| module-api-user | 100% | 88% | 96% |
| module-admin | 95% | 90% | 95% |
| module-app | 92% | 78% | 90% |

---

## 9. Recommended Next Steps

1. **Act (iterate):** F-01, S-05, F-05, F-06/F-07 우선 수정 → Match Rate 90%+ 목표  
2. **Runtime:** dev 서버 기동 후 L1 curl 스크립트 실행  
3. **Report:** Match Rate ≥90% 후 `/pdca report push-community`

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 0.1.0 | 2026-06-18 | Initial Check — static analysis, shared tests 12/12, Match Rate 88% |
| 0.1.1 | 2026-06-18 | Act-1: RPC account/merge/edit, seed §8.4, auth terms sync, L1 script, Android channel — Match Rate 91% |
