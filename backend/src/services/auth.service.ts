import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";

import { env } from "../config/env";
import { AppError } from "../errors/app.error";
import type { UserRepository } from "../repositories/user.repository";

interface LoginResult {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export class AuthService {
  private readonly dummyPasswordHash = bcrypt.hashSync(
    randomBytes(32).toString("hex"),
    12
  );

  constructor(
    private readonly userRepository: Pick<
      UserRepository,
      "findByEmail"
    >
  ) {}

  async login(
    email: string,
    password: string
  ): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(email);

    const passwordHash =
      user?.passwordHash ?? this.dummyPasswordHash;

    const validPassword = await bcrypt.compare(
      password,
      passwordHash
    );

    if (!user || !validPassword) {
      throw new AppError(401, "Invalid credentials");
    }

    const accessToken = jwt.sign(
      {},
      env.jwt.secret,
      {
        algorithm: "HS256",
        subject: user.email,
        issuer: env.jwt.issuer,
        audience: env.jwt.audience,
        expiresIn: env.jwt.expiresIn
      }
    );

    return {
      accessToken,
      tokenType: "Bearer",
      expiresIn: env.jwt.expiresIn
    };
  }
}