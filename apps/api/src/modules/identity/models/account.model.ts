import {
  ACCOUNT_ROLES,
  ACCOUNT_STATUSES,
  type AccountRole,
  type AccountStatus
} from "@skillbridge/shared";
import mongoose, {
  Schema,
  type HydratedDocument,
  type Model
} from "mongoose";
import { normalizeEmail } from "../utils/normalize-email.js";

export interface Account {
  email: string;
  normalizedEmail: string;
  displayName: string;
  passwordHash: string;
  role: AccountRole;
  status: AccountStatus;
  emailVerifiedAt: Date | null;
  passwordChangedAt: Date | null;
}

export type AccountDocument = HydratedDocument<Account>;

function redactSensitiveAccountFields(
  _document: unknown,
  serialized: Record<string, unknown>
): Record<string, unknown> {
  delete serialized.passwordHash;
  delete serialized.__v;
  return serialized;
}

export const accountSchema = new Schema<Account>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      maxlength: 320,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    normalizedEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 320
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: /^\$argon2id\$/,
      maxlength: 512
    },
    role: {
      type: String,
      enum: ACCOUNT_ROLES,
      required: true,
      default: "learner"
    },
    status: {
      type: String,
      enum: ACCOUNT_STATUSES,
      required: true,
      default: "pending_verification"
    },
    emailVerifiedAt: {
      type: Date,
      default: null
    },
    passwordChangedAt: {
      type: Date,
      default: null
    }
  },
  {
    collection: "accounts",
    strict: "throw",
    timestamps: true,
    toJSON: { transform: redactSensitiveAccountFields },
    toObject: { transform: redactSensitiveAccountFields }
  }
);

accountSchema.pre("validate", function normalizeAccountEmail() {
  if (typeof this.email === "string") {
    this.email = this.email.trim();
    this.normalizedEmail = normalizeEmail(this.email);
  }
});

accountSchema.index(
  { normalizedEmail: 1 },
  { unique: true, name: "uniq_accounts_normalized_email" }
);

const existingAccountModel = mongoose.models.Account;

export const AccountModel: Model<Account> = existingAccountModel
  ? (existingAccountModel as Model<Account>)
  : mongoose.model<Account>("Account", accountSchema);
