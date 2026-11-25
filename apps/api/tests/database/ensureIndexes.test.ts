import { beforeEach, describe, expect, it, vi } from "vitest";

const indexMocks = vi.hoisted(() => ({
  account: vi.fn<() => Promise<void>>(),
  institution: vi.fn<() => Promise<void>>(),
  membership: vi.fn<() => Promise<void>>()
}));

vi.mock("../../src/modules/identity/models/account.model.js", () => ({
  AccountModel: { createIndexes: indexMocks.account }
}));

vi.mock("../../src/modules/institutions/models/institution.model.js", () => ({
  InstitutionModel: { createIndexes: indexMocks.institution }
}));

vi.mock(
  "../../src/modules/membership/models/institution-membership.model.js",
  () => ({
    InstitutionMembershipModel: { createIndexes: indexMocks.membership }
  })
);

import { ensureDatabaseIndexes } from "../../src/database/ensureIndexes.js";

describe("ensureDatabaseIndexes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    indexMocks.account.mockResolvedValue(undefined);
    indexMocks.institution.mockResolvedValue(undefined);
    indexMocks.membership.mockResolvedValue(undefined);
  });

  it("creates indexes for account, institution, and membership models", async () => {
    await ensureDatabaseIndexes();

    expect(indexMocks.account).toHaveBeenCalledOnce();
    expect(indexMocks.institution).toHaveBeenCalledOnce();
    expect(indexMocks.membership).toHaveBeenCalledOnce();
  });

  it("propagates index creation failures", async () => {
    const indexError = new Error("Unique index could not be created.");
    indexMocks.account.mockRejectedValueOnce(indexError);

    await expect(ensureDatabaseIndexes()).rejects.toBe(indexError);
  });
});
