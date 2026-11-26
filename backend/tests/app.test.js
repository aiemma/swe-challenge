/// <reference types="jest" />

jest.mock("../dist/config/dynamodb", () => ({
  dynamoDB: {
    send: jest.fn()
  }
}));

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = require("../dist/app").default;
const { env } = require("../dist/config/env");

const {
  dynamoDB
} = require("../dist/config/dynamodb");

jest.setTimeout(30000);

/** @type {jest.Mock} */
const send = /** @type {jest.Mock} */ (
  dynamoDB.send
);

describe("Application HTTP integration", () => {
  /** @type {import("node:http").Server} */
  let server;

  /** @type {string} */
  let baseUrl;

  /** @type {string} */
  let passwordHash;

  const password = "TestPassword@2026";

  /** @type {Record<string, ("A" | "B")[]>} */
  const permissions = {
    NONE: [],
    A: ["A"],
    B: ["B"],
    AB: ["A", "B"]
  };

  /**
   * @param {string} email
   * @param {import("jsonwebtoken").SignOptions} [options]
   */
  function tokenFor(email, options = {}) {
    return jwt.sign(
      {},
      env.jwt.secret,
      {
        algorithm: "HS256",
        subject: email,
        issuer: env.jwt.issuer,
        audience: env.jwt.audience,
        expiresIn: 3600,
        ...options
      }
    );
  }

  /**
   * @param {string} path
   * @param {RequestInit} [options]
   */
  async function request(path, options = {}) {
    const response = await fetch(
      `${baseUrl}${path}`,
      options
    );

    return {
      status: response.status,
      headers: response.headers,
      body: await response.json()
    };
  }

  /**
   * @param {object} body
   */
  function login(body) {
    return request("/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
  }

  /**
   * @param {string} token
   * @param {string} [query]
   */
  function listProducts(token, query = "") {
    return request(`/products${query}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  beforeAll(async () => {
    passwordHash = await bcrypt.hash(
      password,
      12
    );

    await new Promise((resolve) => {
      server = app.listen(
        0,
        "127.0.0.1",
        () => resolve(undefined)
      );
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error(
        "Unable to determine test server port"
      );
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve(undefined);
          }
        });
      });
    }
  });

  beforeEach(() => {
    send.mockReset();

    send.mockImplementation(async (command) => {
      const input = command.input;

      if (input.TableName === env.tables.users) {
        const email = input.Key.email;

        const groupId = email
          .split("@")[0]
          .toUpperCase();

        if (
          !Object.prototype.hasOwnProperty.call(
            permissions,
            groupId
          )
        ) {
          return {};
        }

        return {
          Item: {
            email,
            passwordHash,
            groupId
          }
        };
      }

      if (input.TableName === env.tables.groups) {
        const id = input.Key.id;

        if (
          !Object.prototype.hasOwnProperty.call(
            permissions,
            id
          )
        ) {
          return {};
        }

        return {
          Item: {
            id,
            allowedSegments: permissions[id]
          }
        };
      }

      if (input.TableName === env.tables.products) {
        const segment =
          input.ExpressionAttributeValues[":segment"];

        return {
          Items: [
            {
              id: `product-${segment}`,
              name: `Product ${segment}`,
              description: "Sample product",
              price: 1000,
              segment
            }
          ]
        };
      }

      throw new Error("Unexpected database command");
    });
  });

  describe("Authentication endpoint", () => {
    test("authenticates and normalizes email", async () => {
      const result = await login({
        email: " AB@EXAMPLE.COM ",
        password
      });

      expect(result.status).toBe(200);

      expect(result.body).toMatchObject({
        accessToken: expect.any(String),
        tokenType: "Bearer",
        expiresIn: 3600
      });

      expect(result.headers.get("cache-control"))
        .toBe("no-store");

      expect(result.body)
        .not.toHaveProperty("passwordHash");
    });

    test.each([
      {},
      {
        email: "invalid",
        password: "password"
      },
      {
        email: 123,
        password: "password"
      },
      {
        email: "a@example.com",
        password: ""
      },
      {
        email: "a@example.com",
        password: "a".repeat(73)
      }
    ])("rejects invalid login input", async (body) => {
      const result = await login(body);

      expect(result.status).toBe(400);
    });

    test("rejects incorrect credentials", async () => {
      const result = await login({
        email: "a@example.com",
        password: "WrongPassword"
      });

      expect(result.status).toBe(401);

      expect(result.body).toEqual({
        message: "Invalid credentials"
      });
    });

    test("rejects malformed JSON", async () => {
      const result = await request("/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: "{invalid"
      });

      expect(result.status).toBe(400);
    });

    test("rejects an oversized request body", async () => {
      const result = await login({
        email: "a@example.com",
        password: "a".repeat(20000)
      });

      expect(result.status).toBe(413);
    });
  });

  describe("Authentication middleware", () => {
    test("rejects a missing token", async () => {
      const result = await request("/products");

      expect(result.status).toBe(401);
    });

    test("rejects an invalid token", async () => {
      const result = await listProducts(
        "invalid-token"
      );

      expect(result.status).toBe(401);
    });

    test("rejects an expired token", async () => {
      const token = tokenFor(
        "a@example.com",
        { expiresIn: -1 }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });

    test("rejects an unexpected JWT algorithm", async () => {
      const token = tokenFor(
        "a@example.com",
        { algorithm: "HS384" }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });

    test("rejects an invalid issuer", async () => {
      const token = tokenFor(
        "a@example.com",
        { issuer: "invalid-issuer" }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });

    test("rejects an invalid audience", async () => {
      const token = tokenFor(
        "a@example.com",
        { audience: "invalid-audience" }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });

    test("rejects a token without a subject", async () => {
      const token = jwt.sign(
        {},
        env.jwt.secret,
        {
          algorithm: "HS256",
          issuer: env.jwt.issuer,
          audience: env.jwt.audience,
          expiresIn: 3600
        }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });

    test("rejects a token without expiration", async () => {
      const token = jwt.sign(
        {},
        env.jwt.secret,
        {
          algorithm: "HS256",
          subject: "a@example.com",
          issuer: env.jwt.issuer,
          audience: env.jwt.audience
        }
      );

      const result = await listProducts(token);

      expect(result.status).toBe(401);
    });
  });

  describe("Product authorization", () => {
    test("rejects users without permissions", async () => {
      const result = await listProducts(
        tokenFor("none@example.com")
      );

      expect(result.status).toBe(403);
    });

    test.each([
      ["a@example.com", ["A"]],
      ["b@example.com", ["B"]],
      ["ab@example.com", ["A", "B"]]
    ])(
      "returns authorized products for %s",
      async (email, expectedSegments) => {
        const result = await listProducts(
          tokenFor(email)
        );

        expect(result.status).toBe(200);

        expect(
          result.body.items.map(
            /** @param {{segment: string}} item */
            (item) => item.segment
          )
        ).toEqual(expectedSegments);

        expect(result.headers.get("cache-control"))
          .toBe("no-store");

        expect(result.body.nextCursor).toBeNull();
      }
    );
  });

  describe("Product input validation", () => {
    test.each([
      "?limit=0",
      "?limit=-1",
      "?limit=101",
      "?limit=abc",
      "?limit=1.5",
      "?limit=1&limit=2",
      "?cursor=",
      "?cursor=invalid",
      "?cursor=a&cursor=b"
    ])(
      "rejects invalid query parameters",
      async (query) => {
        const result = await listProducts(
          tokenFor("ab@example.com"),
          query
        );

        expect(result.status).toBe(400);
      }
    );

    test("returns a cursor for the next page", async () => {
      const result = await listProducts(
        tokenFor("ab@example.com"),
        "?limit=1"
      );

      expect(result.status).toBe(200);
      expect(result.body.items).toHaveLength(1);

      expect(result.body.nextCursor)
        .toEqual(expect.any(String));
    });
  });

  describe("Error handling", () => {
    test("returns a sanitized internal error", async () => {
      const consoleSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      send.mockRejectedValue(
        new Error("Sensitive database information")
      );

      try {
        const result = await listProducts(
          tokenFor("a@example.com")
        );

        expect(result.status).toBe(500);

        expect(result.body).toEqual({
          message: "Internal server error"
        });

        expect(JSON.stringify(result.body))
          .not.toContain("Sensitive database");
      } finally {
        consoleSpy.mockRestore();
      }
    });

    test("returns 404 for an unknown route", async () => {
      const result = await request(
        "/unknown-route"
      );

      expect(result.status).toBe(404);
    });
  });

  describe("Rate limiting", () => {
    test("limits repeated product requests", async () => {
      const token = tokenFor(
        "a@rate-limit.example.com"
      );

      for (let index = 0; index < 60; index++) {
        const result = await listProducts(token);

        expect(result.status).toBe(200);
      }

      const blocked = await listProducts(token);

      expect(blocked.status).toBe(429);

      const independent = await listProducts(
        tokenFor("b@rate-limit.example.com")
      );

      expect(independent.status).toBe(200);
    });

    test("limits unsuccessful login attempts", async () => {
      /** @type {number[]} */
      const statuses = [];

      for (let index = 0; index < 11; index++) {
        const result = await login({
          email: "missing@example.com",
          password: "WrongPassword"
        });

        statuses.push(result.status);

        if (result.status === 429) {
          break;
        }
      }

      expect(statuses).toContain(429);

      expect(statuses[statuses.length - 1])
        .toBe(429);
    });
  });
});