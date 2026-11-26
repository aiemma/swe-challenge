import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamoDB } from "../config/dynamodb";
import type { User } from "../models/user";
import { env } from "../config/env";

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const result = await dynamoDB.send(
      new GetCommand({
        TableName: env.tables.users,
        Key: { email },
        ConsistentRead: true
      })
    );

    return result.Item
      ? (result.Item as User)
      : null;
  }
}