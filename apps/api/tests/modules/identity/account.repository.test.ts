import { AccountModel } from "../../../src/modules/identity/models/account.model.js";
import { savePublicLearnerAccount } from "../../../src/modules/identity/repositories/account.repository.js";
import { afterEach, describe, expect, it, vi } from "vitest";

const accountInput = {
  email: "learner@example.org",
  displayName: "Learner",
  passwordHash: "$argon2id$v=19$m=65536,t=3,p=1$c2FsdA$ZGF0YQ"
};

describe("account repository", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("treats a normalized-email duplicate-key error as accepted registration", async () => {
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

    await expect(savePublicLearnerAccount(accountInput)).resolves.toBeUndefined();
  });

  it("rethrows duplicate-key errors for unrelated indexes", async () => {
    const unrelatedDuplicateError = Object.assign(
      new Error("duplicate unrelated key"),
      {
        code: 11000,
        keyPattern: { externalId: 1 }
      }
    );
    vi.spyOn(AccountModel.prototype, "save").mockRejectedValue(
      unrelatedDuplicateError
    );

    await expect(savePublicLearnerAccount(accountInput)).rejects.toBe(
      unrelatedDuplicateError
    );
  });
});
