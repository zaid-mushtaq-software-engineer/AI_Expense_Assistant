# AI Expense Assistant — Frontend

React + TypeScript + Vite SPA for expenses, analytics, and the AI assistant.

## Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Backend API base (required) |

Authentication uses JWT: register or sign in at `/login`; the access token is stored in `sessionStorage` and sent as `Authorization: Bearer …` on API calls.

## Scripts

```bash
npm install
npm run dev
npm run build
```