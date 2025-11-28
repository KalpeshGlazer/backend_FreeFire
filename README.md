# Free Fire Live Match Proxy

This repository exposes a very small HTTP server that proxies the
`https://suez-ind.garenanow.com/game/freefire/...` endpoint so the frontend can
call it without needing to be IP whitelisted.

## Getting Started

1. **Environment**
   - Duplicate `env.example` to `.env` (optional) or export the variables in
     your shell.
   - Update `CLIENT_ID` if Garena rotates the credential.

2. **Run the proxy**

   ```bash
   cd /Users/kalpeshmahale/backend_Free
   PORT=4000 CLIENT_ID=abaf75ac-98ce-49bf-ba57-f49229989ee6 npm start
   ```

   The service listens on `http://localhost:4000` by default.

## API

- `GET /healthz` – quick readiness check.
- `GET /api/freefire/livematch?matchid=<id>`
  - Required query parameter: `matchid`.
  - Response mirrors the upstream API JSON.
  - Includes permissive CORS headers so the frontend can call it directly.

## Notes

- The server uses the Node 20 builtin `fetch`, so no extra dependencies are
  required.
- Requests time out after 10 seconds; otherwise a `504` is returned.
- Any non-200 from the upstream API is surfaced as a `502` to the frontend with
  a short error payload.

