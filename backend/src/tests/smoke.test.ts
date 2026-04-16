import assert from "assert";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://localhost:27017/civicpulse_test";
process.env.JWT_SECRET = "test-secret";
process.env.CLOUDINARY_CLOUD_NAME = "cloud";
process.env.CLOUDINARY_API_KEY = "key";
process.env.CLOUDINARY_API_SECRET = "secret";

import { validateAndGetEnv } from "../config/env";
import { generateToken, verifyToken } from "../config/jwt";

const run = () => {
  const env = validateAndGetEnv();
  assert.strictEqual(env.jwtSecret, "test-secret");
  assert.strictEqual(env.mongodbUri, "mongodb://localhost:27017/civicpulse_test");

  const token = generateToken("user-1", "user@example.com");
  const decoded = verifyToken(token) as { id: string; email: string };

  assert.strictEqual(decoded.id, "user-1");
  assert.strictEqual(decoded.email, "user@example.com");
  console.log("smoke-tests: ok");
};

run();

