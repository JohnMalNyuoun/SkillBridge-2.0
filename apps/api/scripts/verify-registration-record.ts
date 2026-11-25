import "dotenv/config";
import mongoose from "mongoose";
import { z } from "zod";
import { loadConfig } from "../src/config/env.js";
import { AccountModel } from "../src/modules/identity/models/account.model.js";
import { normalizeEmail } from "../src/modules/identity/utils/normalize-email.js";

async function verifyRegistrationRecord(): Promise<void> {
  const config = loadConfig();
  const emailResult = z.string().trim().email().max(320).safeParse(
    process.env.VERIFY_EMAIL
  );
  const httpStatusResult = z.coerce.number().int().min(100).max(599).safeParse(
    process.env.REGISTRATION_HTTP_STATUS
  );

  if (!emailResult.success) {
    throw new Error("VERIFY_EMAIL must contain a valid email address.");
  }
  if (!httpStatusResult.success) {
    throw new Error("REGISTRATION_HTTP_STATUS must be a valid HTTP status code.");
  }

  const normalizedEmail = normalizeEmail(emailResult.data);

  try {
    await mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });

    const indexes = await AccountModel.collection.indexes();
    const hasUniqueNormalizedEmailIndex = indexes.some(
      (index) =>
        index.name === "uniq_accounts_normalized_email" &&
        index.unique === true &&
        index.key.normalizedEmail === 1
    );

    if (!hasUniqueNormalizedEmailIndex) {
      throw new Error("Required normalized-email unique index is unavailable.");
    }

    const matchingNormalizedEmailRecords = await AccountModel.countDocuments({
      normalizedEmail
    })
      .read("primary")
      .exec();
    const accounts = await AccountModel.find({ normalizedEmail })
      .read("primary")
      .select({
        _id: 0,
        normalizedEmail: 1,
        status: 1,
        role: 1
      })
      .lean()
      .exec();

    console.log(
      JSON.stringify(
        {
          httpResponseStatus: httpStatusResult.data,
          verificationReadPreference: "primary",
          matchingNormalizedEmailRecords,
          accounts: accounts.map((account) => ({
            status: account.status,
            role: account.role,
            storedNormalizedEmailMatchesExpected:
              account.normalizedEmail === normalizedEmail
          }))
        },
        null,
        2
      )
    );
  } finally {
    await mongoose.disconnect();
  }
}

verifyRegistrationRecord().catch(() => {
  console.error(
    "Read-only verification failed. Check API configuration, MongoDB connectivity, VERIFY_EMAIL, and the normalized-email unique index."
  );
  process.exitCode = 1;
});
