import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

// Database configuration
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT || '5432');
const dbName = process.env.DB_NAME || 'webbackupmanager';
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || '';

/**
 * Create Sequelize instance with PostgreSQL
 */
const sequelize = new Sequelize(dbName, dbUser, dbPassword, {
  host: dbHost,
  port: dbPort,
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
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
      dialect: 'postgres',
      username: dbUser,
      password: dbPassword,
      logging: false,
    });

    // Check if database exists
    const [results] = await tempSequelize.query(
      `SELECT 1 FROM pg_database WHERE datname = '${dbName}'`
    );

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
    console.log('✅ Connected to PostgreSQL database');

    // Sync all models (create tables if not exist)
    console.log('🔄 Syncing database models...');
    await sequelize.sync({
      alter: process.env.NODE_ENV === 'development',
      force: false, // Set to true to drop and recreate tables (WARNING: Data loss!)
    });
    console.log('✅ Database models synced successfully');

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

export default sequelize;
