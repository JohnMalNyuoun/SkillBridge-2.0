import { Router } from "express";
import { createRegistrationController } from "../controllers/auth.controller.js";
import {
  registerLearner,
  type RegisterLearner
} from "../services/learner-registration.service.js";

export function createAuthRouter(
  registerLearnerService: RegisterLearner = registerLearner
): Router {
  const router = Router();

  router.post(
    "/register",
    createRegistrationController(registerLearnerService)
  );

  return router;
}
