/// <reference types="jest" />

const { ProductService } = require(
  "../dist/services/product.service"
);

const { encodeCursor } = require(
  "../dist/utils/pagination-cursor"
);

describe("ProductService", () => {
  const email = "ab@example.com";

  /** @type {{ findByEmail: jest.Mock }} */
  const users = {
    findByEmail: jest.fn()
  };

  /** @type {{ findById: jest.Mock }} */
  const groups = {
    findById: jest.fn()
  };

  /** @type {{ findBySegment: jest.Mock }} */
  const products = {
    findBySegment: jest.fn()
  };

  const service = new ProductService(
    users,
    groups,
    products
  );

  /**
   * @param {string} id
   * @param {"A" | "B"} segment
   */
  function product(id, segment) {
    return {
      id,
      name: `Product ${id}`,
      description: "Sample product",
      price: 1000,
      segment
    };
  }

  beforeEach(() => {
    jest.resetAllMocks();

    users.findByEmail.mockResolvedValue({
      email,
      passwordHash: "unused",
      groupId: "AB"
    });

    groups.findById.mockResolvedValue({
      id: "AB",
      allowedSegments: ["A", "B"]
    });

    products.findBySegment.mockResolvedValue({
      items: [],
      lastEvaluatedKey: undefined
    });
  });

  test("rejects a nonexistent user", async () => {
    users.findByEmail.mockResolvedValue(null);

    await expect(
      service.list(email, 10)
    ).rejects.toMatchObject({
      statusCode: 401
    });

    expect(products.findBySegment)
      .not.toHaveBeenCalled();
  });

  test("rejects a nonexistent group", async () => {
    groups.findById.mockResolvedValue(null);

    await expect(
      service.list(email, 10)
    ).rejects.toMatchObject({
      statusCode: 403
    });
  });

  test("rejects invalid group permissions", async () => {
    groups.findById.mockResolvedValue({
      id: "AB",
      allowedSegments: null
    });

    await expect(
      service.list(email, 10)
    ).rejects.toMatchObject({
      statusCode: 403
    });
  });

  test("rejects a group without permissions", async () => {
    groups.findById.mockResolvedValue({
      id: "NONE",
      allowedSegments: []
    });

    await expect(
      service.list(email, 10)
    ).rejects.toMatchObject({
      statusCode: 403
    });

    expect(products.findBySegment)
      .not.toHaveBeenCalled();
  });

  test.each(["A", "B"])(
    "lists only authorized segment %s",
    async (segment) => {
      groups.findById.mockResolvedValue({
        id: segment,
        allowedSegments: [segment]
      });

      const item = product(
        "1",
        segment === "A" ? "A" : "B"
      );

      products.findBySegment.mockResolvedValue({
        items: [item],
        lastEvaluatedKey: undefined
      });

      const result = await service.list(email, 10);

      expect(result.items).toEqual([item]);
      expect(result.nextCursor).toBeNull();

      expect(products.findBySegment)
        .toHaveBeenCalledTimes(1);

      expect(products.findBySegment)
        .toHaveBeenCalledWith(
          segment,
          10,
          undefined
        );
    }
  );

  test("combines authorized segments within the limit", async () => {
    const itemA = product("1", "A");
    const itemB = product("2", "B");

    products.findBySegment
      .mockResolvedValueOnce({
        items: [itemA],
        lastEvaluatedKey: undefined
      })
      .mockResolvedValueOnce({
        items: [itemB],
        lastEvaluatedKey: undefined
      });

    const result = await service.list(email, 2);

    expect(result.items).toEqual([itemA, itemB]);

    expect(products.findBySegment)
      .toHaveBeenNthCalledWith(
        1, "A", 2, undefined
      );

    expect(products.findBySegment)
      .toHaveBeenNthCalledWith(
        2, "B", 1, undefined
      );

    expect(result.nextCursor).toBeNull();
  });

  test("resumes pagination using a signed cursor", async () => {
    const key = {
      id: "1",
      segment: "A"
    };

    products.findBySegment.mockResolvedValueOnce({
      items: [product("1", "A")],
      lastEvaluatedKey: key
    });

    const firstPage = await service.list(email, 1);

    expect(firstPage.nextCursor)
      .toEqual(expect.any(String));

    products.findBySegment.mockResolvedValueOnce({
      items: [product("2", "A")],
      lastEvaluatedKey: undefined
    });

    const secondPage = await service.list(
      email,
      1,
      firstPage.nextCursor
    );

    expect(secondPage.items).toEqual([
      product("2", "A")
    ]);

    expect(products.findBySegment)
      .toHaveBeenLastCalledWith("A", 1, key);
  });

  test("moves to segment B after exhausting segment A", async () => {
    products.findBySegment.mockResolvedValueOnce({
      items: [product("1", "A")],
      lastEvaluatedKey: undefined
    });

    const firstPage = await service.list(email, 1);

    expect(firstPage.nextCursor)
      .toEqual(expect.any(String));

    products.findBySegment.mockResolvedValueOnce({
      items: [product("2", "B")],
      lastEvaluatedKey: undefined
    });

    const secondPage = await service.list(
      email,
      1,
      firstPage.nextCursor
    );

    expect(secondPage.items).toEqual([
      product("2", "B")
    ]);

    expect(secondPage.nextCursor).toBeNull();
  });

  test("rejects a cursor after permissions change", async () => {
    const cursor = encodeCursor({
      email,
      segments: ["A", "B"],
      segment: "A"
    });

    groups.findById.mockResolvedValue({
      id: "A",
      allowedSegments: ["A"]
    });

    await expect(
      service.list(email, 10, cursor)
    ).rejects.toMatchObject({
      statusCode: 400
    });
  });

  test("handles empty authorized segments", async () => {
    const result = await service.list(email, 10);

    expect(result.items).toEqual([]);
    expect(result.nextCursor).toBeNull();

    expect(products.findBySegment)
      .toHaveBeenCalledTimes(2);
  });

  test("rejects an inconsistent database pagination key", async () => {
    products.findBySegment.mockResolvedValueOnce({
      items: [product("1", "A")],
      lastEvaluatedKey: {
        id: "1",
        segment: "B"
      }
    });

    await expect(
      service.list(email, 1)
    ).rejects.toThrow();
  });

  test("propagates database failures", async () => {
    products.findBySegment.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.list(email, 10)
    ).rejects.toThrow("Database unavailable");
  });
});