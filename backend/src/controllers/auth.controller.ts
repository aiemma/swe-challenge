import type { RequestHandler } from "express";

import { AppError } from "../errors/app.error";
import type { AuthService } from "../services/auth.service";

export class AuthController {
  constructor(
    private readonly authService: AuthService
  ) {}

  login: RequestHandler = async (request, response) => {
    const { email, password } = request.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      throw new AppError(400, "Invalid email or password");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const validEmail =
      normalizedEmail.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    const validPassword =
      password.length > 0 &&
      Buffer.byteLength(password, "utf8") <= 72;

    if (!validEmail || !validPassword) {
      throw new AppError(400, "Invalid email or password");
    }

    const result = await this.authService.login(
      normalizedEmail,
      password
    );

    response.setHeader("Cache-Control", "no-store");

    response.status(200).json(result);
  };
}