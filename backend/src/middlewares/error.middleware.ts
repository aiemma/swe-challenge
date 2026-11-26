import type { ErrorRequestHandler } from "express";

import { AppError } from "../errors/app.error";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _request,
  response,
  next
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      message: error.message
    });

    return;
  }

  if (error?.type === "entity.parse.failed") {
    response.status(400).json({
      message: "Invalid JSON body"
    });

    return;
  }

  if (error?.type === "entity.too.large") {
    response.status(413).json({
      message: "Request body too large"
    });

    return;
  }

  console.error(
    "Unhandled application error:",
    error instanceof Error ? error.name : "UnknownError"
  );

  response.status(500).json({
    message: "Internal server error"
  });
};