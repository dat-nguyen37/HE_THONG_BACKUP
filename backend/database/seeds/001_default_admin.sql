-- Seed: Create Default Admin User
-- Created: 2026-07-23
-- Description: Create default admin user for initial setup

-- Password: Admin@123 (bcrypt hash)
-- WARNING: Change this password in production!

INSERT INTO users (username, email, password_hash, full_name, role, status)
VALUES (
    'admin',
    'admin@webbackupmanager.com',
    '$2a$10$YourHashedPasswordHere',  -- TODO: Generate actual bcrypt hash
    'System Administrator',
    'admin',
    'active'
)
ON CONFLICT (username) DO NOTHING;

-- Note: To generate the actual bcrypt hash, run:
-- node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('Admin@123', 10).then(hash => console.log(hash));"
