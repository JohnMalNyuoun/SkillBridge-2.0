import {
  INSTITUTION_STATUSES,
  type InstitutionStatus
} from "@skillbridge/shared";
import mongoose, { Schema, type Model } from "mongoose";

export interface Institution {
  displayName: string;
  status: InstitutionStatus;
}

export const institutionSchema = new Schema<Institution>(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200
    },
    status: {
      type: String,
      enum: INSTITUTION_STATUSES,
      required: true,
      default: "pending_review"
    }
  },
  {
    collection: "institutions",
    strict: "throw",
    timestamps: true
  }
);

institutionSchema.index(
  { status: 1, createdAt: 1 },
  { name: "idx_institutions_status_created_at" }
);

const existingInstitutionModel = mongoose.models.Institution;

export const InstitutionModel: Model<Institution> = existingInstitutionModel
  ? (existingInstitutionModel as Model<Institution>)
  : mongoose.model<Institution>("Institution", institutionSchema);
