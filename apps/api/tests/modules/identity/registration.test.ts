import argon2 from "argon2";
import type {
  LearnerRegistrationRequest
} from "@skillbridge/shared";
import type { AppConfig } from "../../../src/config/env.js";
import { loadConfig } from "../../../src/config/env.js";
import { createApp } from "../../../src/app.js";
import { AccountModel } from "../../../src/modules/identity/models/account.model.js";
import { savePublicLearnerAccount } from "../../../src/modules/identity/repositories/account.repository.js";
import {
  createLearnerRegistrationService
} from "../../../src/modules/identity/services/learner-registration.service.js";
import { hashPassword } from "../../../src/modules/identity/services/password-hasher.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const validRegistration = {
  fullName: "Ada Learner",
  email: "Ada@Example.org",
  password: "A sufficiently long passphrase"
};

function createTestApp(registerLearner: (
  input: LearnerRegistrationRequest
) => Promise<void>) {
  const config: Pick<AppConfig, "NODE_ENV" | "CORS_ORIGIN"> = loadConfig({
    NODE_ENV: "test",
    MONGODB_URI: "mongodb://127.0.0.1:27017/skillbridge2-test",
    CORS_ORIGIN: "http://localhost:5173"
  });

  return createApp({
    config,
    isDatabaseConnected: () => false,
    registerLearner
  });
}

describe("learner registration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts valid input without returning account or password data", async () => {
    const registrations: LearnerRegistrationRequest[] = [];
    const app = createTestApp(async (input) => {
      registrations.push(input);
    });

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send(validRegistration)
      .expect(202);

    expect(response.body).toMatchObject({
      success: true,
      data: { accepted: true }
    });
    expect(response.body.meta.requestId).toBe(response.headers["x-request-id"]);
    expect(JSON.stringify(response.body)).not.toContain(validRegistration.password);
    expect(registrations).toEqual([validRegistration]);
  });

  it("rejects privileged role fields instead of accepting role escalation", async () => {
    const registerLearner = vi.fn(async (): Promise<void> => {});
    const app = createTestApp(registerLearner);

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...validRegistration, role: "platform_admin" })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(registerLearner).not.toHaveBeenCalled();
  });

  it("returns the same accepted response when the normalized email already exists", async () => {
    const duplicateEmailError = Object.assign(
      new Error("duplicate normalized email"),
      {
        code: 11000,
        keyPattern: { normalizedEmail: 1 }
      }
    );
    vi.spyOn(AccountModel.prototype, "save").mockRejectedValue(
      duplicateEmailError
    );
    const registerLearner = createLearnerRegistrationService({
      hashPassword: async () =>
        "$argon2id$v=19$m=65536,t=3,p=1$c2FsdA$ZGF0YQ",
      persistLearner: savePublicLearnerAccount
    });
    const app = createTestApp(registerLearner);

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send(validRegistration)
      .expect(202);

    expect(response.body).toMatchObject({
      success: true,
      data: { accepted: true }
    });
  });

  it.each([
    { ...validRegistration, fullName: " " },
    { ...validRegistration, email: "not-an-email" },
    { ...validRegistration, password: "short" },
    { ...validRegistration, password: "p".repeat(129) },
    { email: validRegistration.email, password: validRegistration.password }
  ])("rejects invalid registration input", async (input) => {
    const app = createTestApp(async () => {});

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send(input)
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("hashes passwords with Argon2id and verifies the resulting hash", async () => {
    const password = "A sufficiently long passphrase";
    const passwordHash = await hashPassword(password);

    expect(passwordHash).toMatch(/^\$argon2id\$/);
    expect(passwordHash).not.toBe(password);
    await expect(argon2.verify(passwordHash, password)).resolves.toBe(true);
  });

  it("persists only the Argon2id hash and forces the learner account path", async () => {
    const password = "A sufficiently long passphrase";
    const persistedAccounts: Array<{
      email: string;
      displayName: string;
      passwordHash: string;
    }> = [];
    const registerLearner = createLearnerRegistrationService({
      hashPassword,
      persistLearner: async (account) => {
        persistedAccounts.push(account);
      }
    });

    await registerLearner({
      fullName: "Ada Learner",
      email: "Ada@Example.org",
      password
    });

    expect(persistedAccounts).toHaveLength(1);
    const persistedAccount = persistedAccounts[0];
    if (!persistedAccount) {
      throw new Error("Expected learner account to be persisted.");
    }

    expect(persistedAccount).toMatchObject({
      email: "Ada@Example.org",
      displayName: "Ada Learner"
    });
    expect(persistedAccount.passwordHash).toMatch(/^\$argon2id\$/);
    expect(persistedAccount.passwordHash).not.toBe(password);
    expect(persistedAccount).not.toHaveProperty("password");
    await expect(
      argon2.verify(persistedAccount.passwordHash, password)
    ).resolves.toBe(true);
  });
});
