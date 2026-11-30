# Deployment Guide — AI Expense Assistant

This guide prepares a **genuinely free-tier** public deployment:

| Component | Platform | In-repo automation |
|-----------|----------|-------------------|
| Frontend | Cloudflare Pages | `frontend/public/_redirects`, `VITE_API_BASE_URL` |
| Backend | Render (Docker) | `backend/Dockerfile`, `application-prod.yml`, optional `render.yaml` |
| Database | TiDB Cloud Starter (MySQL-compatible) | Flyway migrations only (no host changes) |
| Custom domain (frontend) | `zaid-expenseassistantai.is-a.dev` | CORS env on Render; DNS is **manual** |

Local development with `docker-compose.yml` and the `dev` Spring profile is unchanged.

---

## 1. Deployment architecture

```
Browser
  → https://zaid-expenseassistantai.is-a.dev  (Cloudflare Pages, React/Vite)
  → https://<api>.onrender.com/api/v1         (Render, Spring Boot Docker)
  → TiDB Cloud Starter                        (MySQL protocol, Flyway V1–V4)
  → Gemini API                                (Google AI Studio key on Render only)
```

Authentication: JWT in `sessionStorage` (`Authorization: Bearer`). No cookies; CORS does not use credentials.

---

## 2. Required free-tier accounts

Create accounts (no paid tier required for the paths below):

1. **GitHub** — source repo (already: `zaid-mushtaq-software-engineer/AI_Expense_Assistant`).
2. **TiDB Cloud** — [https://tidbcloud.com](https://tidbcloud.com) — **Starter**, MySQL-compatible cluster.
3. **Render** — [https://render.com](https://render.com) — **Free** web service (Docker).
4. **Cloudflare** — [https://dash.cloudflare.com](https://dash.cloudflare.com) — **Pages** (free).
5. **Google AI Studio** — Gemini API key (free tier limits apply).
6. **is-a.dev** — register subdomain when ready (see §8); DNS is manual.

---

## 3. Database setup (TiDB Cloud Starter)

**Manual steps**

1. Create a **MySQL-compatible TiDB Cloud Starter** cluster (same region as Render if possible).
2. Create database (e.g. `expense_assistant`) and a dedicated user with DML/DDL on that database only.
3. Copy the **public connection** parameters (host, port, database, user, password). TiDB often uses port **4000** and **TLS**.
4. Build JDBC URL for Render `DB_URL`, for example:

   ```
   jdbc:mysql://<tidb-host>:4000/expense_assistant?sslMode=VERIFY_IDENTITY&serverTimezone=UTC
   ```

   Adjust query parameters per TiDB console “Connect” instructions (CA/cert options may apply).

5. On **first backend deploy**, Flyway applies `V1`–`V4` automatically. Verify in Render logs: migrations succeeded.

### TiDB vs local MySQL 8.4 migrations

| Feature in migrations | TiDB Starter expectation |
|-----------------------|-------------------------|
| `utf8mb4_0900_ai_ci` | Supported (TiDB 7.4+) |
| `ENGINE=InnoDB` | Accepted (ignored) |
| Foreign keys (V2, V3) | Supported on current TiDB |
| `CHECK` constraints (V2) | DDL succeeds; enforcement may need `tidb_enable_check_constraint=ON` on TiDB — app validates writes in Java |
| `JSON`, `ENUM`, `TIMESTAMP(6)` | Supported |

**Fallback** if TiDB DDL fails: run MySQL 8.4 on **Oracle Cloud Always Free** compute using the same image/settings as `docker-compose.yml` (you operate the VM; migrations unchanged).

**Do not** modify `docker-compose.yml` or local data for production setup.

---

## 4. Backend deployment on Render

### Automated in repo

- [`backend/Dockerfile`](../backend/Dockerfile) — Java 21 multi-stage build, JRE runtime, `-Xmx384m` for free tier RAM.
- [`backend/src/main/resources/application-prod.yml`](../backend/src/main/resources/application-prod.yml) — datasource, Flyway, JPA, Hikari pool, prod logging.
- [`render.yaml`](../render.yaml) — optional Blueprint (free Docker web service).

### Manual steps

1. **New → Web Service** → connect GitHub repo.
2. **Root Directory:** `backend`
3. **Environment:** Docker
4. **Instance type:** Free
5. **Health check path:** `/actuator/health`
6. Set environment variables (§6); `PORT` is injected by Render — do not override.
7. Deploy. Note the URL: `https://<service-name>.onrender.com`
8. Optional: Apply Blueprint from `render.yaml` and fill in `sync: false` secrets in the dashboard.

### Free-tier behavior

- Service **spins down after ~15 minutes** of no traffic (Render free plan).
- **Cold starts** (30s–2min+) on first request after sleep.
- Health checks and user traffic wake the instance.

---

## 5. Frontend deployment on Cloudflare Pages

### Automated in repo

- Build: `npm run build` → output `dist/`
- [`frontend/public/_redirects`](../frontend/public/_redirects) — SPA fallback for client-side routes

### Manual steps

1. **Workers & Pages → Create → Connect to Git**
2. **Project settings:**
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Framework preset:** None or Vite (if offered)
3. **Environment variable (Production):**
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api/v1`
4. Deploy and open the `*.pages.dev` URL to verify login against production API.

---

## 6. Environment variable configuration

### Render (backend)

| Variable | Required | Example / notes |
|----------|----------|-----------------|
| `SPRING_PROFILES_ACTIVE` | Yes | `prod` |
| `PORT` | Auto | Set by Render; app uses `${PORT:8080}` |
| `DB_URL` | Yes | TiDB JDBC URL with TLS (see §3) |
| `DB_USER` | Yes | TiDB user |
| `DB_PASSWORD` | Yes | TiDB password |
| `JWT_SECRET` | Yes | ≥32 characters; `openssl rand -base64 32` |
| `GEMINI_API_KEY` | Yes (for AI) | From AI Studio |
| `SPRING_AI_MODEL_CHAT` | Yes (for AI) | `google-genai` |
| `CORS_ALLOWED_ORIGINS` | Yes | `https://zaid-expenseassistantai.is-a.dev` (comma-separated if multiple) |

Optional: `LLM_API_KEY` — fallback alias for `GEMINI_API_KEY` in `application.yml`.

Never commit real values. See root [`.env.example`](../.env.example) for local dev names only.

### Cloudflare Pages (frontend)

| Variable | Required | Example |
|----------|----------|---------|
| `VITE_API_BASE_URL` | Yes | `https://<render-host>.onrender.com/api/v1` |

No backend secrets in `VITE_*` variables.

---

## 7. Domain registration (is-a.dev)

**Manual**

1. Visit [https://is-a.dev](https://is-a.dev) and follow their process to claim **`zaid-expenseassistantai.is-a.dev`** (or your chosen hostname under `is-a.dev`).
2. This repo does **not** register the domain or change registrar settings.

---

## 8. DNS configuration

**Manual** (after Cloudflare Pages project exists)

1. In **Cloudflare Pages** → your project → **Custom domains** → add `zaid-expenseassistantai.is-a.dev`.
2. Cloudflare shows required DNS records (often CNAME to your Pages hostname).
3. At **is-a.dev** DNS (per their docs), add the records Cloudflare requires.
4. Wait for TLS provisioning (can take minutes to hours).
5. Update **`CORS_ALLOWED_ORIGINS`** on Render if you add staging origins (production frontend must include `https://zaid-expenseassistantai.is-a.dev` exactly — scheme + host, no trailing slash).

Backend can stay on `*.onrender.com` unless you later add a custom API subdomain (optional; update `VITE_API_BASE_URL` accordingly).

---

## 9. CORS configuration

- **Production:** set `CORS_ALLOWED_ORIGINS=https://zaid-expenseassistantai.is-a.dev` on Render (`prod` profile).
- **Local dev:** `application-dev.yml` allows `http://localhost:5173` and `http://127.0.0.1:5173` (no env var needed).
- Comma-separated values in one env var are supported ([`CorsProperties`](../backend/src/main/java/com/expenseassistant/config/CorsProperties.java)).
- Wildcard origins are **not** used in production.

---

## 10. Deployment verification

| Check | How |
|-------|-----|
| Backend health | `curl -s https://<render-host>/actuator/health` → `"status":"UP"`, `"db":"UP"` when DB connected |
| Register / login | Use production SPA; register a new user |
| API from browser | DevTools Network: API calls go to `VITE_API_BASE_URL`, no CORS errors |
| SPA deep link | Refresh on `/expenses/1` or `/assistant/<id>` — page loads (not 404) |
| Assistant | Send chat message (requires `GEMINI_API_KEY` + quota) |
| Secrets | Repo has no committed `.env` or API keys |

---

## 11. Troubleshooting

| Symptom | Likely cause | Action |
|---------|--------------|--------|
| CORS error in browser | Wrong/missing `CORS_ALLOWED_ORIGINS` | Match exact frontend origin (`https://...`, no path) |
| 502 / timeout on API | Render cold start or crash | Check Render logs; verify `JWT_SECRET` length; DB URL |
| Flyway failure on TiDB | DDL incompatibility | Read migration error; see §3 fallback |
| `JWT secret must be at least 32 bytes` | Short `JWT_SECRET` | Regenerate secret on Render |
| AI 503 | Missing key or `SPRING_AI_MODEL_CHAT` | Set `google-genai` + `GEMINI_API_KEY` |
| SPA 404 on refresh | Missing SPA fallback | Ensure `_redirects` is in `frontend/public/` and redeploy Pages |
| `VITE_API_BASE_URL is not set` | Pages build without env | Set variable in Cloudflare **Production** and rebuild |

---

## 12. Free-tier limitations

| Service | Limitation |
|---------|------------|
| **Render Free** | Sleep on idle, cold starts, ~512 MB RAM, shared CPU |
| **TiDB Starter** | Monthly RU/storage quotas; throttling when exceeded; ~400 concurrent connections |
| **Cloudflare Pages** | Build minutes/month; generous for small apps |
| **Gemini free tier** | RPM/RPD limits per Google project |

Plan for intermittent latency after idle periods; not suitable for SLA-critical production without paid tiers.

---

## 13. Security checklist

- [ ] `JWT_SECRET` ≥ 32 bytes, unique per environment, only on Render
- [ ] `GEMINI_API_KEY` only on Render (never in frontend env)
- [ ] `CORS_ALLOWED_ORIGINS` lists only trusted frontends (no `*`)
- [ ] Database user is not superuser; scoped to app database
- [ ] TiDB connection uses TLS (`sslMode` in JDBC URL)
- [ ] `.env` files not committed (see `.gitignore`)
- [ ] Production uses `SPRING_PROFILES_ACTIVE=prod`
- [ ] Review [SECURITY_AUDIT_REPORT.md](SECURITY_AUDIT_REPORT.md) for threat model notes

---

## Local development (unchanged)

```bash
docker compose up -d
cp .env.example .env   # edit JWT, Gemini, DB if needed
set -a && source .env && set +a
cd backend && mvn spring-boot:run   # SPRING_PROFILES_ACTIVE=dev
cd frontend && npm run dev
```

---

## Repository deployment files summary

| File | Purpose |
|------|---------|
| `backend/Dockerfile` | Render Docker image |
| `backend/.dockerignore` | Faster Docker builds |
| `backend/src/main/resources/application-prod.yml` | Production Spring config |
| `render.yaml` | Optional Render Blueprint |
| `frontend/public/_redirects` | Cloudflare SPA routing |
| `.env.example` | Local + production variable names |