import type {
  ApiErrorDetails,
  ApiFieldError,
  ApiSuccessResponse,
  LearnerRegistrationAccepted
} from "@skillbridge/shared";
import type { RequestHandler } from "express";
import { HttpError } from "../../../middleware/errors.js";
import { createApiMeta } from "../../../utils/apiResponse.js";
import type { RegisterLearner } from "../services/learner-registration.service.js";
import { learnerRegistrationSchema } from "../validators/learner-registration.schema.js";

function createValidationDetails(issues: readonly {
  path: PropertyKey[];
  message: string;
  code: string;
}[]): ApiErrorDetails {
  const fields: ApiFieldError[] = issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join(".") : "body",
    message: issue.message,
    code: issue.code
  }));

  return { fields };
}

export function createRegistrationController(
  registerLearner: RegisterLearner
): RequestHandler {
  return async (request, response) => {
    const result = learnerRegistrationSchema.safeParse(request.body);

    if (!result.success) {
      throw new HttpError(
        400,
        "VALIDATION_ERROR",
        "Registration request is invalid.",
        createValidationDetails(result.error.issues)
      );
    }

    await registerLearner(result.data);

    const body: ApiSuccessResponse<LearnerRegistrationAccepted> = {
      success: true,
      data: { accepted: true },
      meta: createApiMeta(response)
    };

    response.status(202).json(body);
  };
}
