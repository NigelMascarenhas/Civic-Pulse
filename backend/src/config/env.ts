import dotenv from "dotenv";

dotenv.config();

type NodeEnv = "development" | "test" | "production";

export interface AppEnv {
  nodeEnv: NodeEnv;
  port: number;
  mongodbUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  cloudinaryCloudName: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
  firebaseServiceAccountJson?: string;
}

const parsePort = (value: string | undefined): number => {
  if (!value) return 3000;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error("PORT must be a positive integer.");
  }
  return parsed;
};

const parseCorsOrigins = (value: string | undefined): string[] => {
  if (!value) return [];
  return value
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);
};

const requireValue = (value: string | undefined, key: string): string => {
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
};

export const validateAndGetEnv = (): AppEnv => {
  const nodeEnv = (process.env.NODE_ENV || "development") as NodeEnv;
  const missing: string[] = [];

  const requiredKeys = [
    "MONGODB_URI",
    "JWT_SECRET",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ];

  for (const key of requiredKeys) {
    if (!process.env[key] || !process.env[key]?.trim()) {
      missing.push(key);
    }
  }

  if (nodeEnv === "production") {
    const hasFirebaseJson = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim());
    const hasFirebaseFile = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim());
    if (!hasFirebaseJson && !hasFirebaseFile) {
      missing.push("FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH");
    }
    if (!process.env.CORS_ORIGINS?.trim()) {
      missing.push("CORS_ORIGINS");
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Environment validation failed. Missing: ${missing.join(", ")}`
    );
  }

  return {
    nodeEnv,
    port: parsePort(process.env.PORT),
    mongodbUri: requireValue(process.env.MONGODB_URI, "MONGODB_URI"),
    jwtSecret: requireValue(process.env.JWT_SECRET, "JWT_SECRET"),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
    cloudinaryCloudName: requireValue(
      process.env.CLOUDINARY_CLOUD_NAME,
      "CLOUDINARY_CLOUD_NAME"
    ),
    cloudinaryApiKey: requireValue(
      process.env.CLOUDINARY_API_KEY,
      "CLOUDINARY_API_KEY"
    ),
    cloudinaryApiSecret: requireValue(
      process.env.CLOUDINARY_API_SECRET,
      "CLOUDINARY_API_SECRET"
    ),
    firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON,
  };
};

