# Security Audit Report — AI Expense Assistant

**Date:** 2026-11-29  
**Scope:** Full-stack (Spring Boot backend, React frontend, MySQL, Gemini LLM integration)  
**Method:** Code review, dependency scans, automated regression tests (with local MySQL and `.env` loaded)

This report distinguishes **verified fixes** from **residual risks**. Passing this audit does not mean the application is “fully secure” for all threat models.

---

## Executive summary

The application already had a **strong multi-tenant baseline**: JWT authentication with token-version invalidation on logout, consistent `userId` scoping on expenses and conversations, parameterized JPA queries, and generic 500 error messages.

This audit **closed the highest-impact gap** (AI could create expenses immediately via `addExpense`) by requiring **pending confirmation** for creates, and added **rate limiting**, **HTTP security headers**, **401 handling** for missing credentials, production CORS profile, password complexity, client-side token expiry, and **automated security regression tests**.

| Severity | Found (actionable) | Fixed in this pass |
|----------|-------------------|---------------------|
| CRITICAL | 0 confirmed exploitable BOLA in code paths reviewed | N/A (pre-existing controls) |
| HIGH | 1 (immediate AI expense creation) | Yes |
| MEDIUM | 5 | Yes |
| LOW | 6 | Partially (documented + selective fixes) |
| INFORMATIONAL | Several | Documented |

---

## Security architecture overview

```
React SPA (sessionStorage JWT)
        │ Bearer Authorization
        ▼
RateLimitFilter → JwtAuthenticationFilter (HMAC + token_version)
        ▼
Controllers (requireUserId)
        ▼
Services (findByIdAndUserId / getOwned)
        ▼
MySQL

Assistant: User message → LLM → tools (userId from ToolContext only)
          Destructive/creates → PendingAction → POST confirm
```

---

## Authentication findings

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| A1 | INFO | HMAC JWT (`verifyWith`), subject = user id, `tv` claim vs DB `token_version`; logout increments version | Pre-existing; verified by `JwtServiceTest`, `AuthControllerTest` |
| A2 | MEDIUM | `AuthenticationCredentialsNotFoundException` mapped to HTTP 500 | **Fixed** — `GlobalExceptionHandler` returns 401 + `UNAUTHORIZED` |
| A3 | LOW | Register password only length-validated | **Fixed** — letter + digit pattern on `RegisterRequest` + Zod on frontend |
| A4 | LOW | JWT in `sessionStorage` (XSS can steal token) | **Mitigated** — client `expiresAt` from `expiresIn`; documented residual risk |
| A5 | INFO | Register exposes `EMAIL_ALREADY_EXISTS` (enumeration) | **Accepted** — login uses generic message |

---

## Authorization and data isolation

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| B1 | INFO | Expenses: `findByIdAndUserId`, specs always `forUser(userId)` | Pre-existing; `ExpenseApiLifecycleTest` |
| B2 | INFO | Conversations: `getOwned` before messages | Pre-existing; repository + integration tests |
| B3 | INFO | Analytics: JPQL scoped by `userId` | Pre-existing; repository tests |
| B4 | INFO | Pending actions: in-memory map with `userId` on confirm/cancel | Pre-existing; extended for `CREATE_EXPENSE` |
| B5 | INFO | AI tools: `userId` from server `ToolContext`, not LLM args | Pre-existing |

**New tests:** `MultiUserIsolationIntegrationTest`, `SecurityApiAccessTest`, `JwtSecurityIntegrationTest`.

---

## REST API security

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| R1 | INFO | Stateless JWT; CSRF disabled (Bearer SPA pattern) | Documented |
| R2 | MEDIUM | No security headers on API responses | **Fixed** — `X-Content-Type-Options`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy |
| R3 | MEDIUM | No rate limiting on auth / assistant | **Fixed** — `RateLimitFilter` (IP for login/register; userId for assistant POST) |
| R4 | MEDIUM | Request body size implicit defaults | **Fixed** — Tomcat post limits + multipart caps in `application.yml` |
| R5 | LOW | Some UI surfaces raw `ApiError.message` | **Partially fixed** — chat + expenses list use generic copy for unknown errors |

---

## Database and data security

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| D1 | INFO | JPA/JPQL; LIKE escaped in `ExpenseSpecifications` | Pre-existing |
| D2 | INFO | Native query `findLatestByConversationIds` uses `:conversationIds` binding | Pre-existing |
| D3 | INFO | Secrets via env (`JWT_SECRET`, DB_*, `GEMINI_API_KEY`) | Pre-existing |
| D4 | LOW | `.env.example` contained placeholder-looking API key value | **Fixed** — cleared; use real key only in local `.env` |

---

## AI / LLM security

| ID | Severity | Finding | Exploit | Impact | Fix | Verified |
|----|----------|---------|---------|--------|-----|----------|
| **H1** | **HIGH** | `addExpense` wrote immediately on tool call | Prompt injection or misleading model output could create expenses without explicit user confirmation | Unauthorized expense rows, financial integrity | Renamed to `proposeExpenseCreation`; `CREATE_EXPENSE` pending action; confirm API required | `ExpenseToolsTest`, `PendingActionServiceTest`, prompt `system.st` |

Additional controls:
- Rate limits on assistant POST endpoints
- LLM output still validated via `ExpenseWriteValidator` before pending action is stored
- System prompt updated: Confirm button only, not chat text

**Residual:** Prompt injection may still affect *proposed* actions or assistant wording; user must dismiss or not confirm. Defense in depth: rate limits + monitoring.

---

## Frontend security

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| F1 | LOW | JWT + user in `sessionStorage` | Documented; client expiry added |
| F2 | INFO | No `dangerouslySetInnerHTML`; React text escaping for chat | Pre-existing |
| F3 | INFO | Only `VITE_API_BASE_URL` in bundle | Pre-existing |
| F4 | INFO | Routes guarded client-side only | Documented; API enforces auth |

---

## Infrastructure and configuration

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| I1 | MEDIUM | Production CORS not defined | **Fixed** — `application-prod.yml` + `CORS_ALLOWED_ORIGINS` in `.env.example` |
| I2 | INFO | Actuator: `health`, `info` public; details `never` in base profile | Pre-existing |
| I3 | INFO | Dev profile: health `show-details: always` | Pre-existing; prod profile sets `never` |
| I4 | LOW | `.gitignore` `*.env` could ignore `.env.example` | **Fixed** — explicit exceptions |

---

## Dependency findings

| Component | Scan | Result |
|-----------|--------|--------|
| Frontend | `npm audit --omit=dev` | 0 vulnerabilities reported |
| Backend | Spring Boot 3.4.6, jjwt 0.12.6, Spring AI 1.1.6 | No automated CVE run in CI; manual review: stay on supported Spring Boot parent BOM |

Recommendation: run OWASP Dependency-Check or GitHub Dependabot on a schedule.

---

## Fixes implemented (summary)

1. **CREATE_EXPENSE** pending flow (`CreateExpensePayload`, `proposeExpenseCreation`, frontend `PendingActionType`).
2. **GlobalExceptionHandler** — `AuthenticationCredentialsNotFoundException` → 401.
3. **Security headers** + **RateLimitFilter** + **application-prod.yml**.
4. **Password complexity** (backend + frontend).
5. **Client JWT expiry** via `expiresAt` in session storage.
6. **Security regression tests** under `com.expenseassistant.security.*`.
7. **WebMvcTest** stability: exclude security auto-config in slice tests; security filters as `@Bean` only (not `@Component`).
8. **Sanitized `.env.example`** (no sample API key value).

---

## Tests executed

| Suite | Command | Result (2026-11-29) |
|-------|---------|---------------------|
| Backend | `source .env && mvn test` | **163 tests, 0 failures** |
| Backend package | `mvn package -DskipTests` | Success |
| Frontend | `npm run build` | Success |
| npm audit | `npm audit --omit=dev` | 0 issues |

Representative security tests:
- `SecurityApiAccessTest` — unauthenticated → 401
- `JwtSecurityIntegrationTest` — tampered/expired/post-logout → 401
- `MultiUserIsolationIntegrationTest` — cross-user expense/conversation/pending action
- `RateLimitIntegrationTest` — excessive login → 429
- `GlobalExceptionHandlerTest` — auth credentials → 401

---

## Severity-wise vulnerability summary

| Severity | Count addressed | Notes |
|----------|-----------------|-------|
| CRITICAL | 0 new | No confirmed cross-tenant read/write in tested APIs |
| HIGH | 1 fixed | AI immediate create |
| MEDIUM | 5 fixed | 401, headers, rate limit, prod CORS, body limits |
| LOW | 4 fixed/partial | Password, JWT expiry, UI errors, gitignore |
| INFORMATIONAL | Multiple | CSRF, JWT storage, pending-action clustering, enumeration |

---

## Remaining risks and recommendations

1. **JWT in sessionStorage** — Prefer httpOnly Secure cookies + CSRF strategy if threat model includes XSS.
2. **No refresh tokens** — Users re-login after expiry; acceptable for current scope.
3. **Pending actions in memory** — Not durable or multi-instance safe; use Redis/DB for clustered deployments.
4. **Rate limiting in-memory** — Per-node limits only; use shared store behind load balancers.
5. **Prompt injection** — Mitigated by confirm-gate; monitor abusive assistant usage and Gemini quotas.
6. **HSTS / CSP** — Terminate TLS at reverse proxy with HSTS; add CSP for frontend when deploying.
7. **Secrets hygiene** — Rotate any key ever committed to `.env.example`; never commit `.env`.

---

## Conclusion

The application’s **object-level authorization** was already sound for expenses and conversations. The audit **materially reduced AI abuse risk** by aligning expense creation with edit/delete confirmation, and hardened the **API perimeter** (headers, rate limits, error handling, production config). Continue periodic dependency scanning and extend integration tests if assistant endpoints are enabled in CI with a test double for Gemini.