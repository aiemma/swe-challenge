import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

import { env } from "../config/env";
import { AppError } from "../errors/app.error";
import type { Segment } from "../models/segment";

export interface CursorKey {
  id: string;
  segment: Segment;
}

export interface PaginationCursor {
  email: string;
  segments: Segment[];
  segment: Segment;
  lastEvaluatedKey?: CursorKey;
}

const cursorSecret = createHmac(
  "sha256",
  env.jwt.secret
)
  .update("swe-challenge:pagination:v1")
  .digest();

function sign(payload: string): Buffer {
  return createHmac("sha256", cursorSecret)
    .update(payload)
    .digest();
}

function isSegment(value: unknown): value is Segment {
  return value === "A" || value === "B";
}

export function encodeCursor(
  cursor: PaginationCursor
): string {
  const payload = Buffer.from(
    JSON.stringify(cursor),
    "utf8"
  ).toString("base64url");

  const signature = sign(payload).toString("base64url");

  return `${payload}.${signature}`;
}

export function decodeCursor(
  cursor: string,
  email: string,
  segments: Segment[]
): PaginationCursor {
  try {
    if (cursor.length > 4096) {
      throw new Error("Cursor too large");
    }

    const parts = cursor.split(".");

    if (parts.length !== 2) {
      throw new Error("Invalid cursor format");
    }

    const [payload, signature] = parts;

    if (
      !/^[A-Za-z0-9_-]+$/.test(payload) ||
      !/^[A-Za-z0-9_-]+$/.test(signature)
    ) {
      throw new Error("Invalid cursor encoding");
    }

    const receivedSignature = Buffer.from(
      signature,
      "base64url"
    );

    const expectedSignature = sign(payload);

    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(
        receivedSignature,
        expectedSignature
      )
    ) {
      throw new Error("Invalid cursor signature");
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      !decoded ||
      typeof decoded !== "object" ||
      decoded.email !== email ||
      !Array.isArray(decoded.segments) ||
      JSON.stringify(decoded.segments) !==
        JSON.stringify(segments) ||
      !isSegment(decoded.segment) ||
      !segments.includes(decoded.segment)
    ) {
      throw new Error("Invalid cursor context");
    }

    const key = decoded.lastEvaluatedKey;

    if (
      key !== undefined &&
      (
        !key ||
        typeof key !== "object" ||
        typeof key.id !== "string" ||
        !key.id ||
        key.segment !== decoded.segment
      )
    ) {
      throw new Error("Invalid pagination key");
    }

    return decoded as PaginationCursor;

  } catch {
    throw new AppError(400, "Invalid pagination cursor");
  }
}