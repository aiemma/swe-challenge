process.env.NODE_ENV = "test";

process.env.PORT = "3000";

process.env.AWS_REGION = "us-east-1";
process.env.DYNAMODB_ENDPOINT = "http://localhost:8000";
process.env.AWS_ACCESS_KEY_ID = "local";
process.env.AWS_SECRET_ACCESS_KEY = "local";

process.env.USERS_TABLE_NAME = "users";
process.env.GROUPS_TABLE_NAME = "groups";
process.env.PRODUCTS_TABLE_NAME = "products";
process.env.PRODUCTS_SEGMENT_INDEX_NAME = "segment-index";

process.env.JWT_SECRET = "ab".repeat(32);
process.env.JWT_ISSUER = "swe-challenge-test";
process.env.JWT_AUDIENCE = "swe-challenge-api-test";
process.env.JWT_EXPIRES_IN = "3600";