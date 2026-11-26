/// <reference types="jest" />

jest.mock("../dist/config/dynamodb", () => ({
  dynamoDB: {
    send: jest.fn()
  }
}));

const {
  GetCommand,
  QueryCommand
} = require("@aws-sdk/lib-dynamodb");

const {
  dynamoDB
} = require("../dist/config/dynamodb");

const {
  env
} = require("../dist/config/env");

const {
  UserRepository
} = require("../dist/repositories/user.repository");

const {
  GroupRepository
} = require("../dist/repositories/group.repository");

const {
  ProductRepository
} = require("../dist/repositories/product.repository");

/** @type {jest.Mock} */
const send = /** @type {jest.Mock} */ (
  dynamoDB.send
);

describe("Repositories", () => {
  const users = new UserRepository();
  const groups = new GroupRepository();
  const products = new ProductRepository();

  beforeEach(() => {
    send.mockReset();
  });

  describe("UserRepository", () => {
    test("retrieves a user by email", async () => {
      const user = {
        email: "a@example.com",
        passwordHash: "sample-hash",
        groupId: "A"
      };

      send.mockResolvedValue({
        Item: user
      });

      const result = await users.findByEmail(
        user.email
      );

      expect(result).toEqual(user);

      expect(send).toHaveBeenCalledTimes(1);

      const command = send.mock.calls[0][0];

      expect(command).toBeInstanceOf(GetCommand);

      expect(command.input).toMatchObject({
        TableName: env.tables.users,
        Key: {
          email: user.email
        },
        ConsistentRead: true
      });
    });

    test("returns null for a nonexistent user", async () => {
      send.mockResolvedValue({});

      expect(
        await users.findByEmail(
          "missing@example.com"
        )
      ).toBeNull();
    });

    test("propagates database errors", async () => {
      send.mockRejectedValue(
        new Error("Database unavailable")
      );

      await expect(
        users.findByEmail("a@example.com")
      ).rejects.toThrow("Database unavailable");
    });
  });

  describe("GroupRepository", () => {
    test("retrieves a group by id", async () => {
      const group = {
        id: "AB",
        allowedSegments: ["A", "B"]
      };

      send.mockResolvedValue({
        Item: group
      });

      const result = await groups.findById("AB");

      expect(result).toEqual(group);

      const command = send.mock.calls[0][0];

      expect(command).toBeInstanceOf(GetCommand);

      expect(command.input).toMatchObject({
        TableName: env.tables.groups,
        Key: {
          id: "AB"
        },
        ConsistentRead: true
      });
    });

    test("returns null for a nonexistent group", async () => {
      send.mockResolvedValue({});

      expect(
        await groups.findById("missing")
      ).toBeNull();
    });

    test("propagates database errors", async () => {
      send.mockRejectedValue(
        new Error("Database unavailable")
      );

      await expect(
        groups.findById("A")
      ).rejects.toThrow("Database unavailable");
    });
  });

  describe("ProductRepository", () => {
    test("queries products using the segment index", async () => {
      const item = {
        id: "product-1",
        name: "Product 1",
        description: "Sample product",
        price: 1000,
        segment: "A"
      };

      const key = {
        id: item.id,
        segment: "A"
      };

      send.mockResolvedValue({
        Items: [item],
        LastEvaluatedKey: key
      });

      const result = await products.findBySegment(
        "A",
        5
      );

      expect(result).toEqual({
        items: [item],
        lastEvaluatedKey: key
      });

      const command = send.mock.calls[0][0];

      expect(command).toBeInstanceOf(QueryCommand);

      expect(command.input).toMatchObject({
        TableName: env.tables.products,
        IndexName: env.tables.productsSegmentIndex,
        KeyConditionExpression:
          "#segment = :segment",
        ExpressionAttributeNames: {
          "#segment": "segment"
        },
        ExpressionAttributeValues: {
          ":segment": "A"
        },
        Limit: 5
      });
    });

    test("forwards the exclusive start key", async () => {
      const key = {
        id: "product-1",
        segment: "B"
      };

      send.mockResolvedValue({
        Items: []
      });

      await products.findBySegment(
        "B",
        5,
        key
      );

      const command = send.mock.calls[0][0];

      expect(command.input.ExclusiveStartKey)
        .toEqual(key);
    });

    test("returns an empty list when no items exist", async () => {
      send.mockResolvedValue({});

      const result = await products.findBySegment(
        "A",
        10
      );

      expect(result.items).toEqual([]);
      expect(result.lastEvaluatedKey)
        .toBeUndefined();
    });

    test("propagates database errors", async () => {
      send.mockRejectedValue(
        new Error("Database unavailable")
      );

      await expect(
        products.findBySegment("A", 10)
      ).rejects.toThrow("Database unavailable");
    });
  });
});