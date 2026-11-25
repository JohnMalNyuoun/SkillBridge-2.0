import {
  createPublicLearnerAccount,
  type PublicLearnerAccountInput
} from "../services/account.factory.js";

function isDuplicateNormalizedEmailError(error: unknown): boolean {
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error) ||
    !("keyPattern" in error)
  ) {
    return false;
  }

  const keyPattern = error.keyPattern;
  return (
    error.code === 11000 &&
    typeof keyPattern === "object" &&
    keyPattern !== null &&
    "normalizedEmail" in keyPattern
  );
}

export async function savePublicLearnerAccount(
  input: PublicLearnerAccountInput
): Promise<void> {
  const account = createPublicLearnerAccount(input);

  try {
    await account.save();
  } catch (error: unknown) {
    if (isDuplicateNormalizedEmailError(error)) {
      return;
    }

    throw error;
  }
}
