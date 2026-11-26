/// <reference types="jest" />

const { createHmac } = require("node:crypto");

const { env } = require("../dist/config/env");

const {
  encodeCursor,
  decodeCursor
} = require("../dist/utils/pagination-cursor");

describe("Pagination cursor", () => {
  const email = "ab@example.com";

  /** @type {("A" | "B")[]} */
  const segments = ["A", "B"];

  const payload = {
    email,
    segments,
    segment: "A",
    lastEvaluatedKey: {
      id: "product-1",
      segment: "A"
    }
  };

  /**
   * Creates a valid signature for testing
   * structurally invalid cursor payloads.
   *
   * @param {object} value
   * @returns {string}
   */
  function signPayload(value) {
    const key = createHmac(
      "sha256",
      env.jwt.secret
    )
      .update("swe-challenge:pagination:v1")
      .digest();

    const encoded = Buffer.from(
      JSON.stringify(value)
    ).toString("base64url");

    const signature = createHmac("sha256", key)
      .update(encoded)
      .digest("base64url");

    return `${encoded}.${signature}`;
  }

  test("encodes and decodes a valid cursor", () => {
    const cursor = encodeCursor(payload);

    expect(
      decodeCursor(cursor, email, segments)
    ).toEqual(payload);
  });

  test("supports a cursor without a database key", () => {
    const value = {
      email,
      segments,
      segment: "B"
    };

    const cursor = encodeCursor(value);

    expect(
      decodeCursor(cursor, email, segments)
    ).toEqual(value);
  });

  test("rejects a cursor from another user", () => {
    const cursor = encodeCursor(payload);

    expect(() =>
      decodeCursor(
        cursor,
        "another@example.com",
        segments
      )
    ).toThrow("Invalid pagination cursor");
  });

  test("rejects a cursor with outdated permissions", () => {
    const cursor = encodeCursor(payload);

    expect(() =>
      decodeCursor(cursor, email, ["A"])
    ).toThrow("Invalid pagination cursor");
  });

  test("rejects a modified payload", () => {
    const cursor = encodeCursor(payload);
    const [, signature] = cursor.split(".");

    const modified = Buffer.from(
      JSON.stringify({
        ...payload,
        segment: "B"
      })
    ).toString("base64url");

    expect(() =>
      decodeCursor(
        `${modified}.${signature}`,
        email,
        segments
      )
    ).toThrow("Invalid pagination cursor");
  });

  test("rejects a modified signature", () => {
    const cursor = encodeCursor(payload);
    const [encoded, signature] = cursor.split(".");

    const replacement =
      signature[0] === "A" ? "B" : "A";

    const modified =
      replacement + signature.slice(1);

    expect(() =>
      decodeCursor(
        `${encoded}.${modified}`,
        email,
        segments
      )
    ).toThrow("Invalid pagination cursor");
  });

  test.each([
    "",
    "invalid",
    "a.b.c",
    "a.%",
    "a.b",
    "a".repeat(4097)
  ])("rejects a malformed cursor", (cursor) => {
    expect(() =>
      decodeCursor(cursor, email, segments)
    ).toThrow("Invalid pagination cursor");
  });

  test.each([
    {
      ...payload,
      segment: "C"
    },
    {
      ...payload,
      segments: null
    },
    {
      ...payload,
      segments: ["B"]
    },
    {
      ...payload,
      lastEvaluatedKey: null
    },
    {
      ...payload,
      lastEvaluatedKey: {
        id: "",
        segment: "A"
      }
    },
    {
      ...payload,
      lastEvaluatedKey: {
        id: "product-1",
        segment: "B"
      }
    }
  ])(
    "rejects a signed but structurally invalid cursor",
    (value) => {
      const cursor = signPayload(value);

      expect(() =>
        decodeCursor(cursor, email, segments)
      ).toThrow("Invalid pagination cursor");
    }
  );
});
