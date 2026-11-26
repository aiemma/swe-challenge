import jwt from "jsonwebtoken";
import type { RequestHandler } from "express";

import { env } from "../config/env";
import { AppError } from "../errors/app.error";

export const authMiddleware: RequestHandler = (
  request,
  response,
  next
) => {
  const authorization = request.headers.authorization;

  const match = authorization?.match(
    /^Bearer\s+(\S+)$/i
  );

  if (!match) {
    next(new AppError(401, "Authentication required"));
    return;
  }

  try {
    const payload = jwt.verify(
      match[1],
      env.jwt.secret,
      {
        algorithms: ["HS256"],
        issuer: env.jwt.issuer,
        audience: env.jwt.audience
      }
    );

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.exp !== "number"
    ) {
      throw new Error("Invalid token payload");
    }

    response.locals.auth = {
      email: payload.sub
    };

  } catch {
    next(new AppError(401, "Invalid or expired token"));
    return;
  }

  next();
};