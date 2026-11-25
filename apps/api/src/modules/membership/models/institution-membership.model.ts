import {
  INSTITUTION_MEMBERSHIP_STATUSES,
  INSTITUTION_SCOPED_PERMISSIONS,
  type InstitutionMembershipStatus,
  type InstitutionScopedPermission
} from "@skillbridge/shared";
import mongoose, {
  Schema,
  type Types,
  type Model
} from "mongoose";

export interface InstitutionMembership {
  accountId: Types.ObjectId;
  institutionId: Types.ObjectId;
  status: InstitutionMembershipStatus;
  permissions: InstitutionScopedPermission[];
}

export const institutionMembershipSchema =
  new Schema<InstitutionMembership>(
    {
      accountId: {
        type: Schema.Types.ObjectId,
        ref: "Account",
        required: true
      },
      institutionId: {
        type: Schema.Types.ObjectId,
        ref: "Institution",
        required: true
      },
      status: {
        type: String,
        enum: INSTITUTION_MEMBERSHIP_STATUSES,
        required: true,
        default: "invited"
      },
      permissions: {
        type: [
          {
            type: String,
            enum: INSTITUTION_SCOPED_PERMISSIONS
          }
        ],
        required: true,
        default: []
      }
    },
    {
      collection: "institution_memberships",
      strict: "throw",
      timestamps: true
    }
  );

institutionMembershipSchema.index(
  { institutionId: 1, accountId: 1 },
  {
    unique: true,
    name: "uniq_memberships_institution_account"
  }
);

institutionMembershipSchema.index(
  { accountId: 1, status: 1 },
  { name: "idx_memberships_account_status" }
);

institutionMembershipSchema.index(
  { institutionId: 1, status: 1 },
  { name: "idx_memberships_institution_status" }
);

const existingInstitutionMembershipModel =
  mongoose.models.InstitutionMembership;

export const InstitutionMembershipModel: Model<InstitutionMembership> =
  existingInstitutionMembershipModel
    ? (existingInstitutionMembershipModel as Model<InstitutionMembership>)
    : mongoose.model<InstitutionMembership>(
        "InstitutionMembership",
        institutionMembershipSchema
      );
