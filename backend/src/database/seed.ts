import sequelize, { initializeDatabase } from './config';
import { User } from './models';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

/**
 * Seed admin user đầu tiên (chỉ khi hệ thống chưa có admin nào).
 * Mật khẩu lấy từ ADMIN_INITIAL_PASSWORD; nếu không đặt thì sinh ngẫu nhiên
 * và in ra log MỘT lần duy nhất — đổi mật khẩu ngay sau khi đăng nhập.
 */
const seedAdminUser = async (): Promise<void> => {
  const adminCount = await User.count({ where: { role: 'admin' } });
  if (adminCount > 0) {
    return;
  }

  const envPassword = process.env.ADMIN_INITIAL_PASSWORD;
  // Đủ chữ hoa, chữ thường, số, ký tự đặc biệt
  const password = envPassword || `${crypto.randomBytes(12).toString('base64url')}aA1!`;

  // Note: Password will be hashed automatically by the User model hook
  await User.create({
    username: 'admin',
    email: 'admin@webbackupmanager.com',
    password_hash: password,
    full_name: 'System Administrator',
    role: 'admin',
    status: 'active',
  });

  console.log('✅ Admin user created (username: admin)');
  if (envPassword) {
    console.log('   Password: lấy từ ADMIN_INITIAL_PASSWORD');
  } else {
    console.log(`   Password (sinh ngẫu nhiên, chỉ hiển thị 1 lần): ${password}`);
  }
  console.log('⚠️  Đổi mật khẩu ngay sau khi đăng nhập lần đầu!');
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
