export const ACCOUNT_ROLES = [
  "learner",
  "instructor",
  "institution_admin",
  "platform_admin"
] as const;

export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const ACCOUNT_STATUSES = [
  "pending_verification",
  "active",
  "suspended",
  "closed"
] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const INSTITUTION_STATUSES = [
  "pending_review",
  "approved",
  "rejected",
  "suspended"
] as const;

export type InstitutionStatus = (typeof INSTITUTION_STATUSES)[number];

export const INSTITUTION_MEMBERSHIP_STATUSES = [
  "invited",
  "active",
  "suspended",
  "revoked"
] as const;

export type InstitutionMembershipStatus =
  (typeof INSTITUTION_MEMBERSHIP_STATUSES)[number];

export const INSTITUTION_SCOPED_PERMISSIONS = [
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
] as const;

export type InstitutionScopedPermission =
  (typeof INSTITUTION_SCOPED_PERMISSIONS)[number];

export interface LearnerRegistrationRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface LearnerRegistrationAccepted {
  accepted: true;
}
