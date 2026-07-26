import sequelize, { initializeDatabase } from './config';
import { User } from './models';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Seed default admin user
 */
const seedAdminUser = async (): Promise<void> => {
  try {
    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      where: { username: 'admin' },
    });

    if (existingAdmin) {
      console.log('ℹ️  Admin user already exists, skipping...');
      return;
    }

    // Create admin user
    // Note: Password will be hashed automatically by the User model hook
    const adminUser = await User.create({
      username: 'admin',
      email: 'admin@webbackupmanager.com',
      password_hash: 'Admin@123', // Will be hashed by beforeCreate hook
      full_name: 'System Administrator',
      role: 'admin',
      status: 'active',
    });

    console.log('✅ Admin user created successfully');
    console.log(`   Username: ${adminUser.username}`);
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Role: ${adminUser.role}`);
    console.log('');
    console.log('⚠️  Default credentials:');
    console.log('   Username: admin');
    console.log('   Password: Admin@123');
    console.log('');
    console.log('⚠️  CHANGE THIS PASSWORD IN PRODUCTION!');

  } catch (error) {
    console.error('❌ Failed to seed admin user:', error);
    throw error;
  }
};

/**
 * Main seed function
 */
const seed = async (): Promise<void> => {
  try {
    console.log('🌱 Starting database seeding...');
    console.log('');

    // Initialize database first
    await initializeDatabase();

    console.log('');
    console.log('📝 Seeding data...');

    // Seed admin user
    await seedAdminUser();

    console.log('');
    console.log('✅ Seeding completed successfully!');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    // Close database connection
    await sequelize.close();
  }
};

// Run seed if this file is executed directly
if (require.main === module) {
  seed();
}

export { seed, seedAdminUser };
