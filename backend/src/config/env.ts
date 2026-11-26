function required(name: string): string {
  const value = process.env[name];

  if (!value || !value.trim()) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

function positiveInteger(name: string): number {
  const value = Number(required(name));

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Invalid environment variable: ${name}`);
  }

  return value;
}

const jwtSecret = required("JWT_SECRET");
const port = positiveInteger("PORT");

if (!/^[a-fA-F0-9]{64}$/.test(jwtSecret)) {
  throw new Error(
    "JWT_SECRET must contain 64 hexadecimal characters."
  );
}

if (port > 65535) {
  throw new Error("PORT must be between 1 and 65535.");
}

export const env = {
  port,

  aws: {
    region: required("AWS_REGION"),
    endpoint: required("DYNAMODB_ENDPOINT"),
    accessKeyId: required("AWS_ACCESS_KEY_ID"),
    secretAccessKey: required("AWS_SECRET_ACCESS_KEY")
  },

  tables: {
    users: required("USERS_TABLE_NAME"),
    groups: required("GROUPS_TABLE_NAME"),
    products: required("PRODUCTS_TABLE_NAME"),
    productsSegmentIndex: required(
      "PRODUCTS_SEGMENT_INDEX_NAME"
    )
  },

  jwt: {
    secret: Buffer.from(jwtSecret, "hex"),
    issuer: required("JWT_ISSUER"),
    audience: required("JWT_AUDIENCE"),
    expiresIn: positiveInteger("JWT_EXPIRES_IN")
  }
};