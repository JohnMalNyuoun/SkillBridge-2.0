import { describe, expect, it } from "vitest";
import {
  ConfigurationError,
  loadConfig
} from "../src/config/env.js";

describe("loadConfig", () => {
  it("uses safe defaults and parses comma-separated CORS origins", () => {
    const config = loadConfig({
      MONGODB_URI: "mongodb://127.0.0.1:27017/skillbridge2",
      CORS_ORIGIN: "http://localhost:5173, https://learn.example.org"
    });

    expect(config.NODE_ENV).toBe("development");
    expect(config.PORT).toBe(3000);
    expect(config.CORS_ORIGIN).toEqual([
      "http://localhost:5173",
      "https://learn.example.org"
    ]);
  });

  it("rejects a missing MongoDB URI with a clear configuration error", () => {
    expect(() => loadConfig({})).toThrow(ConfigurationError);
    expect(() => loadConfig({})).toThrow(/MONGODB_URI/);
    expect(() => loadConfig({})).toThrow(/apps\/api\/\.env/);
  });

  it("rejects invalid ports and non-origin CORS URLs", () => {
    expect(() =>
      loadConfig({
        PORT: "70000",
        MONGODB_URI: "mongodb://localhost:27017/skillbridge2",
        CORS_ORIGIN: "http://localhost:5173/dashboard"
      })
    ).toThrow(/PORT|CORS_ORIGIN/);
  });
});
