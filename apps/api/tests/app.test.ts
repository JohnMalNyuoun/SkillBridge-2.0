import type { AppConfig } from "../src/config/env.js";
import { loadConfig } from "../src/config/env.js";
import { createApp } from "../src/app.js";
import request from "supertest";
import { describe, expect, it } from "vitest";

function createTestApp(isDatabaseConnected: () => boolean) {
  const config: Pick<AppConfig, "NODE_ENV" | "CORS_ORIGIN"> = loadConfig({
    NODE_ENV: "test",
    MONGODB_URI: "mongodb://127.0.0.1:27017/skillbridge2-test",
    CORS_ORIGIN: "http://localhost:5173"
  });

  return createApp({
    config,
    isDatabaseConnected
  });
}

describe("API health and errors", () => {
  it("reports liveness without claiming the database is ready", async () => {
    const app = createTestApp(() => false);
    const response = await request(app)
      .get("/api/v1/health/live")
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("alive");
    expect(response.headers["x-request-id"]).toBe(response.body.meta.requestId);
  });

  it("returns readiness only when the database is connected", async () => {
    const readyApp = createTestApp(() => true);
    const readyResponse = await request(readyApp)
      .get("/api/v1/health/ready")
      .expect(200);

    expect(readyResponse.body.data.status).toBe("ready");
    expect(readyResponse.body.data.dependencies.database).toBe("connected");

    const disconnectedApp = createTestApp(() => false);
    const unavailableResponse = await request(disconnectedApp)
      .get("/api/v1/health/ready")
      .expect(503);

    expect(unavailableResponse.body.success).toBe(false);
    expect(unavailableResponse.body.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(unavailableResponse.body.error.details.fields[0].code).toBe(
      "DATABASE_DISCONNECTED"
    );
  });

  it("uses readiness for the general health endpoint", async () => {
    const app = createTestApp(() => false);
    await request(app).get("/api/v1/health").expect(503);
  });

  it("returns the shared not-found error shape for unknown API routes", async () => {
    const app = createTestApp(() => true);
    const response = await request(app)
      .get("/api/v1/not-a-route")
      .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.body.meta.requestId).toBe(response.headers["x-request-id"]);
  });

  it("maps malformed JSON through centralized error handling", async () => {
    const app = createTestApp(() => true);
    const response = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send('{"invalid":')
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("allows only configured browser origins through CORS", async () => {
    const app = createTestApp(() => true);
    const response = await request(app)
      .get("/api/v1/health/live")
      .set("Origin", "http://localhost:5173")
      .expect(200);

    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );
  });
});
