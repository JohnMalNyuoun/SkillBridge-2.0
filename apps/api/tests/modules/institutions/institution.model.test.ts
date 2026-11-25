import {
  INSTITUTION_STATUSES,
  type InstitutionStatus
} from "@skillbridge/shared";
import { describe, expect, it } from "vitest";
import {
  institutionSchema,
  InstitutionModel
} from "../../../src/modules/institutions/models/institution.model.js";

describe("Institution model", () => {
  it("models an organization independently from human accounts", async () => {
    const institution = new InstitutionModel({
      displayName: "  SkillBridge Learning Center  "
    });

    await institution.validate();

    expect(institution.displayName).toBe("SkillBridge Learning Center");
    expect(institution.status).toBe("pending_review");
    expect(institutionSchema.path("role")).toBeUndefined();
    expect(institutionSchema.options.timestamps).toBe(true);
  });

  it("validates organization status against the shared enumeration", async () => {
    expect(INSTITUTION_STATUSES).toEqual([
      "pending_review",
      "approved",
      "rejected",
      "suspended"
    ]);

    const institution = new InstitutionModel({
      displayName: "Learning Center"
    });
    institution.status = "unrecognized" as InstitutionStatus;

    await expect(institution.validate()).rejects.toThrow();
  });

  it("declares the institution status and creation-time lookup index", () => {
    const statusIndex = institutionSchema
      .indexes()
      .find(([keys]) => keys.status === 1 && keys.createdAt === 1);

    expect(statusIndex?.[1]).toMatchObject({
      name: "idx_institutions_status_created_at"
    });
  });
});
