import {
  ACCOUNT_ROLES,
  ACCOUNT_STATUSES,
  type AccountRole,
  type AccountStatus
} from "@skillbridge/shared";
import { describe, expect, it } from "vitest";
import {
  AccountModel,
  accountSchema
} from "../../../src/modules/identity/models/account.model.js";
import { createPublicLearnerAccount } from "../../../src/modules/identity/services/account.factory.js";

const validPasswordHash = "$argon2id$v=19$m=65536,t=3,p=1$c2FsdA$ZGF0YQ";

describe("Account model", () => {
  it("defines exactly the approved global roles and account statuses", () => {
    expect(ACCOUNT_ROLES).toEqual([
      "learner",
      "instructor",
      "institution_admin",
      "platform_admin"
    ]);
    expect(ACCOUNT_STATUSES).toEqual([
      "pending_verification",
      "active",
      "suspended",
      "closed"
    ]);
    expect(accountSchema.path("role")).toBeDefined();
  });

  it("normalizes the email and defaults public account documents to learner", async () => {
    const account = createPublicLearnerAccount({
      email: "  Learner@Example.ORG ",
      displayName: " Learner ",
      passwordHash: validPasswordHash
    });

    await account.validate();

    expect(account.email).toBe("Learner@Example.ORG");
    expect(account.normalizedEmail).toBe("learner@example.org");
    expect(account.displayName).toBe("Learner");
    expect(account.role).toBe("learner");
    expect(account.status).toBe("pending_verification");
    expect(accountSchema.options.timestamps).toBe(true);
  });

  it("defaults the schema role and validates every approved role", async () => {
    const defaultAccount = new AccountModel({
      email: "default@example.org",
      displayName: "Default",
      passwordHash: validPasswordHash
    });

    await defaultAccount.validate();
    expect(defaultAccount.role).toBe("learner");

    for (const role of ACCOUNT_ROLES) {
      const account = new AccountModel({
        email: `${role}@example.org`,
        displayName: role,
        passwordHash: validPasswordHash,
        role,
        status: "active"
      });

      await expect(account.validate()).resolves.toBeUndefined();
    }
  });

  it("ignores caller-supplied role and status in the public account factory", async () => {
    const inputWithPrivilegedFields = {
      email: "learner@example.org",
      displayName: "Learner",
      passwordHash: validPasswordHash,
      role: "platform_admin",
      status: "active"
    };
    const account = createPublicLearnerAccount(inputWithPrivilegedFields);

    await account.validate();

    expect(account.role).toBe("learner");
    expect(account.status).toBe("pending_verification");
  });

  it("rejects account roles and statuses outside the shared enumerations", async () => {
    const invalidRoleAccount = createPublicLearnerAccount({
      email: "learner@example.org",
      displayName: "Learner",
      passwordHash: validPasswordHash
    });
    invalidRoleAccount.role = "unrecognized" as AccountRole;

    await expect(invalidRoleAccount.validate()).rejects.toThrow();

    const invalidStatusAccount = createPublicLearnerAccount({
      email: "learner@example.org",
      displayName: "Learner",
      passwordHash: validPasswordHash
    });
    invalidStatusAccount.status = "unrecognized" as AccountStatus;

    await expect(invalidStatusAccount.validate()).rejects.toThrow();
  });

  it("requires a password hash and omits it from serialized account data", async () => {
    const account = createPublicLearnerAccount({
      email: "learner@example.org",
      displayName: "Learner",
      passwordHash: validPasswordHash
    });

    await account.validate();

    expect(accountSchema.path("passwordHash").options.select).toBe(false);
    expect(account.toJSON()).not.toHaveProperty("passwordHash");
    expect(account.toObject()).not.toHaveProperty("passwordHash");

    const plaintextPassword = createPublicLearnerAccount({
      email: "learner@example.org",
      displayName: "Learner",
      passwordHash: "plaintext"
    });
    await expect(plaintextPassword.validate()).rejects.toThrow();
  });

  it("declares a unique index on the normalized email", () => {
    const emailIndex = accountSchema
      .indexes()
      .find(([keys]) => keys.normalizedEmail === 1);

    expect(emailIndex?.[1]).toMatchObject({
      unique: true,
      name: "uniq_accounts_normalized_email"
    });
  });

  it("normalizes equivalent email spellings to the same unique index key", async () => {
    const upperCaseEmail = new AccountModel({
      email: " Person@Example.ORG ",
      displayName: "Person",
      passwordHash: validPasswordHash
    });
    const lowerCaseEmail = new AccountModel({
      email: "person@example.org",
      displayName: "Person",
      passwordHash: validPasswordHash
    });

    await Promise.all([
      upperCaseEmail.validate(),
      lowerCaseEmail.validate()
    ]);

    expect(upperCaseEmail.normalizedEmail).toBe("person@example.org");
    expect(lowerCaseEmail.normalizedEmail).toBe("person@example.org");
  });
});
