/// <reference types="jest" />
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { AuthService } = require(
  "../dist/services/auth.service"
);

const { env } = require("../dist/config/env");

describe("AuthService", () => {

  /** @type {InstanceType<typeof AuthService>} */
let service;

/** @type {{ findByEmail: jest.Mock }} */
let repository;

/** @type {import("../src/models/user").User} */
let user;

  const password = "TestPassword@2026";

  beforeAll(async () => {
    user = {
      email: "ab@example.com",
      passwordHash: await bcrypt.hash(password, 12),
      groupId: "AB"
    };

    repository = {
      findByEmail: jest.fn()
    };

    service = new AuthService(repository);
  });

  beforeEach(() => {
    repository.findByEmail.mockReset();
  });

  test("authenticates valid credentials", async () => {
    repository.findByEmail.mockResolvedValue(user);

    const result = await service.login(
      user.email,
      password
    );

    expect(result.tokenType).toBe("Bearer");
    expect(result.expiresIn).toBe(3600);

    expect(repository.findByEmail)
      .toHaveBeenCalledWith(user.email);

    const payload = jwt.verify(
      result.accessToken,
      env.jwt.secret,
      {
        algorithms: ["HS256"],
        issuer: env.jwt.issuer,
        audience: env.jwt.audience
      }
    );

    expect(payload.sub).toBe(user.email);
    expect(payload.exp - payload.iat).toBe(3600);

    expect(payload).not.toHaveProperty("password");
    expect(payload).not.toHaveProperty("passwordHash");
    expect(payload).not.toHaveProperty("groupId");
  });

  test("rejects an incorrect password", async () => {
    repository.findByEmail.mockResolvedValue(user);

    await expect(
      service.login(user.email, "WrongPassword")
    ).rejects.toMatchObject({
      statusCode: 401,
      message: "Invalid credentials"
    });
  });

  test("rejects a nonexistent user", async () => {
    repository.findByEmail.mockResolvedValue(null);

    await expect(
      service.login("missing@example.com", password)
    ).rejects.toMatchObject({
      statusCode: 401,
      message: "Invalid credentials"
    });
  });

  test("propagates repository failures", async () => {
    repository.findByEmail.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      service.login(user.email, password)
    ).rejects.toThrow("Database unavailable");
  });
});