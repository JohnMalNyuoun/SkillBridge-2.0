import type {
  LearnerRegistrationRequest
} from "@skillbridge/shared";
import {
  savePublicLearnerAccount
} from "../repositories/account.repository.js";
import type { PublicLearnerAccountInput } from "./account.factory.js";
import { hashPassword } from "./password-hasher.js";

export type RegisterLearner = (
  input: LearnerRegistrationRequest
) => Promise<void>;

export type PasswordHasher = (password: string) => Promise<string>;

export type LearnerAccountPersister = (
  input: PublicLearnerAccountInput
) => Promise<void>;

export interface LearnerRegistrationDependencies {
  hashPassword: PasswordHasher;
  persistLearner: LearnerAccountPersister;
}

export function createLearnerRegistrationService(
  dependencies: LearnerRegistrationDependencies
): RegisterLearner {
  return async (input) => {
    const passwordHash = await dependencies.hashPassword(input.password);

    await dependencies.persistLearner({
      email: input.email,
      displayName: input.fullName,
      passwordHash
    });
  };
}

export const registerLearner = createLearnerRegistrationService({
  hashPassword,
  persistLearner: savePublicLearnerAccount
});
