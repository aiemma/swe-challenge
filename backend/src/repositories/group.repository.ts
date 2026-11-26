import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamoDB } from "../config/dynamodb";
import type { Group } from "../models/group";
import { env } from "../config/env";

export class GroupRepository {
  async findById(id: string): Promise<Group | null> {
    const result = await dynamoDB.send(
      new GetCommand({
        TableName: env.tables.groups,
        Key: { id },
        ConsistentRead: true
      })
    );

    return result.Item
      ? (result.Item as Group)
      : null;
  }
}