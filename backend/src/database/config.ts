import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

// Database configuration
const dbHost = process.env.DB_HOST || "localhost";
const dbPort = parseInt(process.env.DB_PORT || "5432");
const dbName = process.env.DB_NAME || "webbackupmanager";
const dbUser = process.env.DB_USER || "postgres";
const dbPassword = process.env.DB_PASSWORD || "";

/**
 * Create Sequelize instance with PostgreSQL
 */
const sequelize = new Sequelize(dbName, dbUser, dbPassword, {
  host: dbHost,
  port: dbPort,
  dialect: "postgres",
  logging: process.env.NODE_ENV === "development" ? console.log : false,
  pool: {
    max: 20,
    min: 5,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
  },
});

/**
 * Initialize database - Create if not exists and sync models
 */
export const initializeDatabase = async (): Promise<void> => {
  try {
    // First, connect to PostgreSQL without specifying database
    const tempSequelize = new Sequelize({
      host: dbHost,
      port: dbPort,
      dialect: "postgres",
      username: dbUser,
      password: dbPassword,
      logging: false,
    });

    // Tên DB lấy từ env nhưng vẫn kiểm tra: CREATE DATABASE không tham số hoá được tên
    if (!/^[A-Za-z0-9_-]{1,63}$/.test(dbName)) {
      throw new Error(`DB_NAME không hợp lệ: chỉ dùng chữ, số, "_" hoặc "-" (tối đa 63 ký tự)`);
    }

    // Check if database exists
    const [results] = await tempSequelize.query("SELECT 1 FROM pg_database WHERE datname = :dbName", {
      replacements: { dbName },
    });

    if (results.length === 0) {
      console.log(`📦 Database '${dbName}' not found. Creating...`);
      await tempSequelize.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database '${dbName}' created successfully`);
    } else {
      console.log(`✅ Database '${dbName}' already exists`);
    }

    // Close temporary connection
    await tempSequelize.close();

    // Authenticate with the target database
    await sequelize.authenticate();
    console.log("✅ Connected to PostgreSQL database");

    // Sync all models (create tables if not exist)
    console.log("🔄 Syncing database models...");
    await import("./models");
    // PostgreSQL không cho Sequelize sync({ alter: true }) tự thêm giá trị ENUM sạch sẽ → bổ sung trước
    try {
      const [enumExists]: any = await sequelize.query(
        `SELECT 1 FROM pg_type WHERE typname = 'enum_filesync_jobs_conflict_strategy'`,
      );
      if (Array.isArray(enumExists) && enumExists.length > 0) {
        await sequelize.query(
          `ALTER TYPE "enum_filesync_jobs_conflict_strategy" ADD VALUE IF NOT EXISTS 'overwrite_changed'`,
        );
      }
    } catch (enumErr) {
      console.warn("⚠️ Không thể bổ sung enum conflict_strategy:", enumErr);
    }
    await sequelize.sync({
      alter: true, // Tự động thêm/sửa columns theo model (KHÔNG xóa data)
    });
    console.log("✅ Database models synced successfully");

    // Tạo công ty mặc định & backfill dữ liệu cũ chưa có company_id
    const { migrateDefaultCompany } = await import("./migrate-companies");
    await migrateDefaultCompany();
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    throw error;
  }
};

export default sequelize;
