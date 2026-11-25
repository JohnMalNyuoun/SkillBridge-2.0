import {
  INSTITUTION_MEMBERSHIP_STATUSES,
  INSTITUTION_SCOPED_PERMISSIONS,
  type InstitutionMembershipStatus,
  type InstitutionScopedPermission
} from "@skillbridge/shared";
import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import {
  institutionMembershipSchema,
  InstitutionMembershipModel
} from "../../../src/modules/membership/models/institution-membership.model.js";

describe("Institution membership model", () => {
  it("defaults to an unprivileged invited membership with no permissions", async () => {
    const membership = new InstitutionMembershipModel({
      accountId: new Types.ObjectId(),
      institutionId: new Types.ObjectId()
    });

    await membership.validate();

    expect(membership.status).toBe("invited");
    expect(membership.permissions).toEqual([]);
    expect(institutionMembershipSchema.path("role")).toBeUndefined();
    expect(institutionMembershipSchema.options.timestamps).toBe(true);
  });

  it("accepts only shared membership statuses and institution permissions", async () => {
    expect(INSTITUTION_MEMBERSHIP_STATUSES).toEqual([
      "invited",
      "active",
      "suspended",
      "revoked"
    ]);
    expect(INSTITUTION_SCOPED_PERMISSIONS).toEqual([
      "institution.manage_members",
      "institution.manage_settings",
      "course.create",
      "course.edit",
      "course.submit",
      "course.publish",
      "course.teach",
      "assessment.grade",
      "attendance.record",
      "certificate.issue"
    ]);

    const membership = new InstitutionMembershipModel({
      accountId: new Types.ObjectId(),
      institutionId: new Types.ObjectId(),
      status: "active",
      permissions: ["course.teach"]
    });

    await membership.validate();

    membership.status = "unrecognized" as InstitutionMembershipStatus;
    await expect(membership.validate()).rejects.toThrow();

    membership.status = "active";
    membership.permissions = [
      "system.manage_platform" as InstitutionScopedPermission
    ];
    await expect(membership.validate()).rejects.toThrow();
  });

  it("rejects a role field rather than treating membership as a global role", () => {
    const membershipInput = {
      accountId: new Types.ObjectId(),
      institutionId: new Types.ObjectId(),
      role: "institution_admin"
    };

    expect(
      () => new InstitutionMembershipModel(membershipInput)
    ).toThrow();
  });

  it("declares a unique institution/account index and lookup indexes", () => {
    const indexes = institutionMembershipSchema.indexes();
    const uniqueMembershipIndex = indexes.find(
      ([keys]) => keys.institutionId === 1 && keys.accountId === 1
    );

    expect(uniqueMembershipIndex?.[1]).toMatchObject({
      unique: true,
      name: "uniq_memberships_institution_account"
    });
    expect(
      indexes.some(
        ([keys]) => keys.accountId === 1 && keys.status === 1
      )
    ).toBe(true);
    expect(
      indexes.some(
        ([keys]) => keys.institutionId === 1 && keys.status === 1
      )
    ).toBe(true);
  });
});
