import bcrypt from "bcrypt";
import { PutCommand } from "@aws-sdk/lib-dynamodb";

import { dynamoDB } from "../config/dynamodb";
import type { User } from "../models/user";
import type { Group } from "../models/group";
import type { Product } from "../models/product";
import type { Segment } from "../models/segment";
import { env } from "../config/env";

const SALT_ROUNDS = 12;

const groups: Group[] = [
  { id: "NONE", allowedSegments: [] },
  { id: "A", allowedSegments: ["A"] },
  { id: "B", allowedSegments: ["B"] },
  { id: "AB", allowedSegments: ["A", "B"] }
];

const segments: Segment[] = ["A", "B"];

const products: Product[] = segments.flatMap(
  (segment, segmentIndex) =>
    Array.from({ length: 10 }, (_, index) => {
      const sequence = segmentIndex * 10 + index + 1;

      return {
        id: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
        name: `Product ${segment}${index + 1}`,
        description: `Sample product from segment ${segment}`,
        price: 1000 + sequence * 250,
        segment
      };
    })
);

async function seed(): Promise<void> {
  const password = process.env.SEED_PASSWORD;

  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error(
      "SEED_PASSWORD must contain at least 12 characters and at most 72 UTF-8 bytes."
    );
  }

  console.log("Seeding groups...");

  for (const group of groups) {
    await dynamoDB.send(
      new PutCommand({
        TableName: env.tables.groups,
        Item: group
      })
    );
  }

  console.log("Seeding users...");

  for (const group of groups) {
    const user: User = {
      email: `${group.id.toLowerCase()}@example.com`,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
      groupId: group.id
    };

    await dynamoDB.send(
      new PutCommand({
        TableName: env.tables.users,
        Item: user
      })
    );
  }

  console.log("Seeding products...");

  for (const product of products) {
    await dynamoDB.send(
      new PutCommand({
        TableName: env.tables.products,
        Item: product
      })
    );
  }

  console.log("Seed completed successfully.");
  console.log(`Groups: ${groups.length}`);
  console.log(`Users: ${groups.length}`);
  console.log(`Products: ${products.length}`);
}

seed()
  .catch((error: unknown) => {
    console.error(
      "Seed failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    process.exitCode = 1;
  })
  .finally(() => {
    dynamoDB.destroy();
  });
