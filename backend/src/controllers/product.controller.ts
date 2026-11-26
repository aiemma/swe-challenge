import type { RequestHandler } from "express";

import { AppError } from "../errors/app.error";

import type { ProductService } from
  "../services/product.service";

export class ProductController {
  constructor(
    private readonly productService: ProductService
  ) {}

  list: RequestHandler = async (request, response) => {
    const rawLimit = request.query.limit;
    const rawCursor = request.query.cursor;

    let limit = 10;

    if (rawLimit !== undefined) {
      if (
        typeof rawLimit !== "string" ||
        !/^[0-9]+$/.test(rawLimit)
      ) {
        throw new AppError(400, "Invalid limit");
      }

      limit = Number(rawLimit);

      if (
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        throw new AppError(
          400,
          "Limit must be between 1 and 100"
        );
      }
    }

    if (
      rawCursor !== undefined &&
      (
        typeof rawCursor !== "string" ||
        !rawCursor ||
        rawCursor.length > 4096
      )
    ) {
      throw new AppError(
        400,
        "Invalid pagination cursor"
      );
    }

    const email = response.locals.auth?.email;

    if (typeof email !== "string" || !email) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const result = await this.productService.list(
      email,
      limit,
      rawCursor
    );

    response.setHeader("Cache-Control", "no-store");

    response.status(200).json(result);
  };
}