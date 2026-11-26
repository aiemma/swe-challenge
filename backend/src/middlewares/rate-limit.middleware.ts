import { rateLimit } from "express-rate-limit";

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    message: "Too many login attempts. Try again later."
  }
});

export const productRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (_request, response) => {
    const email = response.locals.auth?.email;

    if (typeof email !== "string" || !email) {
      throw new Error(
        "Authenticated user required for rate limiting"
      );
    }

    return email;
  },

  message: {
    message: "Too many requests. Try again later."
  }
});