import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import type { QueryCommandInput } from "@aws-sdk/lib-dynamodb";

import { dynamoDB } from "../config/dynamodb";
import type { Product } from "../models/product";
import type { Segment } from "../models/segment";
import { env } from "../config/env";

type PaginationKey = QueryCommandInput["ExclusiveStartKey"];

interface ProductQueryResult {
  items: Product[];
  lastEvaluatedKey?: PaginationKey;
}

export class ProductRepository {
  async findBySegment(
    segment: Segment,
    limit: number,
    exclusiveStartKey?: PaginationKey
  ): Promise<ProductQueryResult> {
    const result = await dynamoDB.send(
      new QueryCommand({
       TableName: env.tables.products,
       IndexName: env.tables.productsSegmentIndex,
        KeyConditionExpression: "#segment = :segment",
        ExpressionAttributeNames: {
          "#segment": "segment"
        },
        ExpressionAttributeValues: {
          ":segment": segment
        },
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    return {
      items: (result.Items ?? []) as Product[],
      lastEvaluatedKey: result.LastEvaluatedKey
    };
  }
}