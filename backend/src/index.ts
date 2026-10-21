import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { initializeDatabase } from "./database/config";
import sequelize from "./database/config";

// Module imports
import { createAuthRoutes, createTwoFactorRoutes } from "./modules/auth";
import { createConnectionRoutes } from "./modules/connection";
import {
  createBackupRoutes,
  createScheduleRoutes,
  schedulerService,
} from "./modules/backup";
import { createRestoreRoutes } from "./modules/restore";
import {
  createFileRoutes,
  createRetentionRoutes,
  retentionScheduler,
} from "./modules/file";
import { createDashboardRoutes } from "./modules/dashboard";
import { createEmailRoutes } from "./modules/email";
import { createAlertRoutes, alertCheckScheduler } from "./modules/alert";
import { createSshRoutes, healthCheckScheduler } from "./modules/ssh";
import {
  createFileSyncSourceRoutes,
  createFileSyncDestinationRoutes,
  createFileSyncRuleRoutes,
  createFileSyncScheduleRoutes,
  createFileSyncRunRoutes,
  createFileSyncJobRoutes,
  createFileSyncGoogleRoutes,
} from "./modules/filesync";
import { checkSecurityConfig } from "./config/security-check";
import { recoverInterruptedJobs } from "./database/recover-interrupted-jobs";

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Backend chạy sau nginx (mạng docker nội bộ) → lấy IP thật của client từ X-Forwarded-For
// để rate limit / lịch sử đăng nhập không gộp mọi người vào IP của proxy.
// Chỉ tin proxy trong mạng nội bộ; đổi bằng env TRUST_PROXY nếu hạ tầng khác.
app.set("trust proxy", process.env.TRUST_PROXY || "loopback, linklocal, uniquelocal");
const PORT = process.env.PORT || 8080;

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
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
app.use("/api/filesync/runs", createFileSyncRunRoutes());
app.use("/api/filesync/jobs", createFileSyncJobRoutes());
app.use("/api/filesync/google", createFileSyncGoogleRoutes());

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
    // Dừng ngay nếu production thiếu secret bắt buộc
    checkSecurityConfig();

    console.log("🔧 Initializing database...");
    await initializeDatabase();

    // Job dở dang từ lần chạy trước (server tắt/crash) → failed + dọn file tạm
    try {
      await recoverInterruptedJobs();
    } catch (error) {
      console.error("❌ Không thể khôi phục trạng thái job bị gián đoạn:", error);
    }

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

      // Start schedulers
      console.log("⏰ Starting backup scheduler...");
      schedulerService.start();

      console.log("🧹 Starting retention scheduler...");
      retentionScheduler.start();

      console.log("🏥 Starting health check scheduler (every 30 minutes)...");
      healthCheckScheduler.start();

      console.log("🔔 Starting alert check scheduler (every hour)...");
      alertCheckScheduler.start();

      // Lịch FileSync chạy qua backup scheduler (BackupSchedule type="file")

      seedAdminUser();
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

const seedAdminUser = async (): Promise<void> => {
  try {
    const { seedAdminUser: seed } = await import("./database/seed");
    await seed();
  } catch (error) {
    console.error("❌ Admin user seed failed:", error);
  }
};

startServer();

// Promise lỗi không ai bắt (vd. ghi DB thất bại trong job nền) → ghi log thay vì làm sập server
process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled promise rejection:", reason);
});

const shutdown = (signal: string) => {
  console.log(`${signal} received, shutting down gracefully...`);
  schedulerService.stop();
  retentionScheduler.stop();
  healthCheckScheduler.stop();
  alertCheckScheduler.stop();
  process.exit(0);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default app;
