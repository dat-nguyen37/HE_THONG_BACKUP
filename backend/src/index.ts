import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { initializeDatabase } from "./database/config";
import sequelize from "./database/config";
import { createAuthRoutes } from "./routes/auth.routes";
import { createConnectionRoutes } from "./routes/connection.routes";
import { createBackupRoutes } from "./routes/backup.routes";
import { createScheduleRoutes } from "./routes/schedule.routes";
import { createFileRoutes } from "./routes/file.routes";
import { createRestoreRoutes } from "./routes/restore.routes";
import { createDashboardRoutes } from "./routes/dashboard.routes";
import { createRetentionRoutes } from "./routes/retention.routes";
import { createEmailRoutes } from "./routes/email.routes";
import { createTwoFactorRoutes } from "./routes/two-factor.routes";
import { createAlertRoutes } from "./routes/alert.routes";
import { createSshRoutes } from "./routes/ssh.routes";
import {
  createFileSyncSourceRoutes,
  createFileSyncDestinationRoutes,
  createFileSyncRuleRoutes,
  createFileSyncScheduleRoutes,
  createFileSyncJobRoutes,
  filesyncCronService,
} from "./modules/filesync";
import schedulerService from "./services/scheduler.service";
import retentionScheduler from "./services/retention-scheduler.service";
import healthCheckScheduler from "./services/health-check-scheduler.service";

// Load environment variables
dotenv.config();

// Create Express app
const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(helmet()); // Security headers
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(morgan("dev")); // Logging
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Health check endpoint (before routes)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: "connected",
  });
});

// API Routes
app.use("/api/auth", createAuthRoutes());
app.use("/api/connections", createConnectionRoutes());
app.use("/api/backups", createBackupRoutes());
app.use("/api/schedules", createScheduleRoutes());
app.use("/api/files", createFileRoutes());
app.use("/api/restores", createRestoreRoutes());
app.use("/api/dashboard", createDashboardRoutes());
app.use("/api/retention", createRetentionRoutes());
app.use("/api/settings", createEmailRoutes());
app.use("/api/auth/2fa", createTwoFactorRoutes());
app.use("/api/alerts", createAlertRoutes());
app.use("/api/ssh", createSshRoutes());

// FileSync Module Routes
app.use("/api/filesync/sources", createFileSyncSourceRoutes());
app.use("/api/filesync/destinations", createFileSyncDestinationRoutes());
app.use("/api/filesync/rules", createFileSyncRuleRoutes());
app.use("/api/filesync/schedules", createFileSyncScheduleRoutes());
app.use("/api/filesync/jobs", createFileSyncJobRoutes());

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
});

// Error handler
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error("Unhandled error:", err);

    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message:
          process.env.NODE_ENV === "production"
            ? "Internal server error"
            : err.message,
      },
    });
  },
);

/**
 * Start server
 */
const startServer = async (): Promise<void> => {
  try {
    // Initialize database (create if not exists, sync models)
    console.log("🔧 Initializing database...");
    await initializeDatabase();

    // Start listening
    app.listen(PORT, () => {
      console.log("");
      console.log("🚀 ============================================");
      console.log(`   Server running on http://localhost:${PORT}`);
      console.log(
        `   📊 Environment: ${process.env.NODE_ENV || "development"}`,
      );
      console.log("🚀 ============================================");
      console.log("");
      console.log("📋 Available endpoints:");
      console.log("   GET  /health              - Health check");
      console.log("   POST /api/auth/login      - Login");
      console.log("   POST /api/auth/logout     - Logout");
      console.log("   POST /api/auth/refresh    - Refresh token");
      console.log("   GET  /api/auth/me         - Get current user");
      console.log("   GET  /api/connections     - List connections");
      console.log("   POST /api/connections     - Create connection");
      console.log("   GET  /api/connections/:id - Get connection");
      console.log("   PUT  /api/connections/:id - Update connection");
      console.log("   DEL  /api/connections/:id - Delete connection");
      console.log("   POST /api/connections/:id/test - Test connection");
      console.log("   POST /api/backups          - Start manual backup");
      console.log("   GET  /api/backups          - List backups");
      console.log("   GET  /api/backups/:id      - Get backup");
      console.log("   GET  /api/backups/:id/progress - Get backup progress");
      console.log("   POST /api/backups/:id/cancel - Cancel backup");
      console.log("");
      console.log("⏰ Starting backup scheduler...");
      schedulerService.start();

      console.log("🧹 Starting retention scheduler...");
      retentionScheduler.start();

      console.log("🏥 Starting health check scheduler (every 30 minutes)...");
      healthCheckScheduler.start();

      console.log("🔄 Starting FileSync scheduler...");
      filesyncCronService.start();

      // Seed admin user
      seedAdminUser();
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

/**
 * Seed admin user on first run
 */
const seedAdminUser = async (): Promise<void> => {
  try {
    const { User } = await import("./database/models");

    // Check if admin exists
    const adminExists = await User.findOne({ where: { username: "admin" } });

    if (!adminExists) {
      console.log("🌱 Seeding default admin user...");
      await User.create({
        username: "admin",
        email: "admin@webbackupmanager.com",
        password_hash: "Admin@123",
        full_name: "System Administrator",
        role: "admin",
        status: "active",
      });
      console.log(
        "✅ Admin user created (username: admin, password: Admin@123)",
      );
      console.log("⚠️  CHANGE THIS PASSWORD IN PRODUCTION!");
    }
  } catch (error) {
    // Ignore seed errors (user might already exist)
    console.log("ℹ️  Admin user seed skipped (may already exist)");
  }
};

// Start the server
startServer();

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully...");
  schedulerService.stop();
  retentionScheduler.stop();
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received, shutting down gracefully...");
  schedulerService.stop();
  retentionScheduler.stop();
  process.exit(0);
});

export default app;
