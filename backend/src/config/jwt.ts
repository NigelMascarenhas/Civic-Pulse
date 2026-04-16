import jwt from "jsonwebtoken";
import { validateAndGetEnv } from "./env";

const env = validateAndGetEnv();

export const generateToken = (userId: string, email: string): string => {
  return jwt.sign(
    { id: userId, email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn } as jwt.SignOptions
  );
};

export const verifyToken = (token: string): any => {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};
