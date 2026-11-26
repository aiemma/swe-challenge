import { Router } from "express";

import { UserRepository } from
  "../repositories/user.repository";

import { AuthService } from
  "../services/auth.service";

import { AuthController } from
  "../controllers/auth.controller";

import { loginRateLimiter } from
  "../middlewares/rate-limit.middleware";

const router = Router();

const userRepository = new UserRepository();

const authService = new AuthService(
  userRepository
);

const authController = new AuthController(
  authService
);

router.post(
  "/login",
  loginRateLimiter,
  authController.login
);

export default router;