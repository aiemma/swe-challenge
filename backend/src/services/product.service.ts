import { AppError } from "../errors/app.error";

import type { Product } from "../models/product";
import type { Segment } from "../models/segment";

import type { UserRepository } from
  "../repositories/user.repository";

import type { GroupRepository } from
  "../repositories/group.repository";

import type { ProductRepository } from
  "../repositories/product.repository";

import {
  encodeCursor,
  decodeCursor
} from "../utils/pagination-cursor";

import type {
  CursorKey
} from "../utils/pagination-cursor";

interface ProductListResult {
  items: Product[];
  nextCursor: string | null;
}

export class ProductService {
  constructor(
    private readonly userRepository: Pick<
      UserRepository,
      "findByEmail"
    >,

    private readonly groupRepository: Pick<
      GroupRepository,
      "findById"
    >,

    private readonly productRepository: Pick<
      ProductRepository,
      "findBySegment"
    >
  ) {}

  async list(
    email: string,
    limit: number,
    cursor?: string
  ): Promise<ProductListResult> {
    const user = await this.userRepository.findByEmail(
      email
    );

    if (!user) {
      throw new AppError(401, "Invalid user");
    }

    const group = await this.groupRepository.findById(
      user.groupId
    );

    if (!group || !Array.isArray(group.allowedSegments)) {
      throw new AppError(403, "Access denied");
    }

    const segments = (["A", "B"] as Segment[]).filter(
      segment => group.allowedSegments.includes(segment)
    );

    if (segments.length === 0) {
      throw new AppError(403, "Access denied");
    }

    const decoded = cursor
      ? decodeCursor(cursor, email, segments)
      : undefined;

    let segmentIndex = decoded
      ? segments.indexOf(decoded.segment)
      : 0;

    let lastEvaluatedKey = decoded?.lastEvaluatedKey;

    const items: Product[] = [];

    while (
      segmentIndex < segments.length &&
      items.length < limit
    ) {
      const segment = segments[segmentIndex];
      const remaining = limit - items.length;

      const result =
        await this.productRepository.findBySegment(
          segment,
          remaining,
          lastEvaluatedKey
        );

      items.push(...result.items);

      const key = result.lastEvaluatedKey;

      if (key && Object.keys(key).length > 0) {
        if (
          typeof key.id !== "string" ||
          !key.id ||
          key.segment !== segment
        ) {
          throw new Error(
            "Unexpected DynamoDB pagination key"
          );
        }

        lastEvaluatedKey = {
          id: key.id,
          segment
        } satisfies CursorKey;

      } else {
        segmentIndex++;
        lastEvaluatedKey = undefined;
      }
    }

    const nextCursor = segmentIndex < segments.length
      ? encodeCursor({
          email,
          segments,
          segment: segments[segmentIndex],
          lastEvaluatedKey
        })
      : null;

    return {
      items,
      nextCursor
    };
  }
}
