import type { LearnerRegistrationRequest } from "@skillbridge/shared";
import { z } from "zod";

export const learnerRegistrationSchema: z.ZodType<LearnerRegistrationRequest> =
  z
    .object({
      fullName: z.string().trim().min(1).max(100),
      email: z.string().trim().email().max(320),
      password: z.string().min(12).max(128)
    })
    .strict();
