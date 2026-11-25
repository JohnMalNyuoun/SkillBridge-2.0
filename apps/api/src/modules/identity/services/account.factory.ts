import { AccountModel, type AccountDocument } from "../models/account.model.js";

export interface PublicLearnerAccountInput {
  email: string;
  displayName: string;
  passwordHash: string;
}

export function createPublicLearnerAccount(
  input: PublicLearnerAccountInput
): AccountDocument {
  return new AccountModel({
    email: input.email,
    displayName: input.displayName,
    passwordHash: input.passwordHash,
    role: "learner",
    status: "pending_verification",
    emailVerifiedAt: null,
    passwordChangedAt: null
  });
}
