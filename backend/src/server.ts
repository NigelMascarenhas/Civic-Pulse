import express, { Application } from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";

import { connectDB, disconnectDB } from "./config/database";
import { validateAndGetEnv } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { initializeSocketIO } from "./services/socketService";
import { initializeFirebase, isFirebaseInitialized } from "./services/firebaseService";
import logger from "./utils/logger";
import mongoose from "mongoose";

// Route imports
import authRoutes from "./routes/auth.routes";
import reportRoutes from "./routes/report.routes";
import communityRoutes from "./routes/community.routes";
import rewardRoutes from "./routes/reward.routes";
import userRoutes from "./routes/user.routes";
import aiRoutes from "./routes/ai.routes";
import navigationRoutes from "./routes/navigation.routes";

// Load environment variables
dotenv.config();
const env = validateAndGetEnv();

// Initialize Express app
const app: Application = express();
const PORT = env.port;

// Connect to MongoDB
connectDB();

// Initialize Firebase Admin SDK
initializeFirebase();

// Trust proxy (for rate limiting behind reverse proxy)
app.set("trust proxy", 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: 16 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login/signup requests per windowMs
  message: "Too many authentication attempts, please try again later.",
});

// Middleware
app.use(helmet()); // Security headers
app.use(compression()); // Compress responses
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (env.nodeEnv !== "production" || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin not allowed"));
    },
    credentials: false,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Logging middleware
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(
    morgan("combined", {
      stream: {
        write: message => logger.info(message.trim()),
      },
    })
  );
}

// Serve static files for development (uploaded images)
if (process.env.NODE_ENV === "development") {
  app.use("/uploads", express.static("uploads"));
}

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    message: "CivicPulse API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

app.get("/ready", (_req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  const firebaseReady = isFirebaseInitialized();
  const ready = mongoReady && firebaseReady;

  res.status(ready ? 200 : 503).json({
    status: ready ? "READY" : "NOT_READY",
    dependencies: {
      mongodb: mongoReady,
      firebase: firebaseReady,
    },
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/reports", limiter, reportRoutes);
app.use("/api/community", limiter, communityRoutes);
app.use("/api/rewards", limiter, rewardRoutes);
app.use("/api/users", limiter, userRoutes);
app.use("/api/ai", limiter, aiRoutes);
app.use("/api/navigation", limiter, navigationRoutes);

// 404 handler
app.use(notFound);

// Error handler (must be last)
app.use(errorHandler);

// Create HTTP server
const httpServer = http.createServer(app);

// Initialize Socket.io
const io = initializeSocketIO(httpServer);

// Start server
const server = httpServer.listen(PORT, () => {
  logger.info("=================================");
  logger.info("CivicPulse API Server Running");
  logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
  logger.info(`URL: http://localhost:${PORT}`);
  logger.info(`Health: http://localhost:${PORT}/health`);
  logger.info(`Readiness: http://localhost:${PORT}/ready`);
  logger.info("WebSocket: Enabled");
  logger.info("=================================");
});

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    disconnectDB()
      .then(() => {
        logger.info("HTTP server closed");
        process.exit(0);
      })
      .catch((error) => {
        logger.error("Error closing MongoDB connection", error);
        process.exit(1);
      });
  });
});

process.on("SIGINT", () => {
  logger.info("SIGINT signal received: closing HTTP server");
  server.close(() => {
    disconnectDB()
      .then(() => {
        logger.info("HTTP server closed");
        process.exit(0);
      })
      .catch((error) => {
        logger.error("Error closing MongoDB connection", error);
        process.exit(1);
      });
  });
});

export default app;
