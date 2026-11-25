# SkillBridge API

The API is an Express modular monolith. `src/app.ts` creates the application
without opening a network port; `src/server.ts` loads environment variables,
starts MongoDB connection attempts, listens for HTTP requests, and handles
graceful shutdown.

## Local configuration

Copy `.env.example` to `.env` and set `MONGODB_URI` to a local or managed
MongoDB database. The example uses a local MongoDB server and contains no
credentials.

`CORS_ORIGIN` is a comma-separated allowlist of complete browser origins, for
example `http://localhost:5173,https://learn.example.org`.

## Commands

From the repository root:

```powershell
npm run dev --workspace=api
npm run typecheck --workspace=api
npm run lint --workspace=api
npm run test --workspace=api
npm run build --workspace=api
```

The API listens on `PORT` (default `3000`). MongoDB connection failures are
logged and retried. Liveness remains available while the service starts, but
readiness returns `503` until MongoDB is connected and the declared account,
institution, and membership indexes have been created successfully.

## Health checks

- `GET /api/v1/health/live`: confirms that the API process can respond.
- `GET /api/v1/health/ready`: confirms that the API and MongoDB are ready.
- `GET /api/v1/health`: same readiness check for a general health probe.

Health responses use the shared response contracts and include an `X-Request-Id`
header.
