-- Migration: Add 'mssql' to backups connection_type enum
-- Created: 2026-07-27
-- Description: Thêm giá trị 'mssql' vào enum enum_backups_connection_type

-- Tạo enum mới với đầy đủ giá trị
CREATE TYPE enum_backups_connection_type_new AS ENUM ('postgresql', 'mysql', 'mongodb', 'redis', 'mssql');

-- Chuyển dữ liệu sang enum mới
ALTER TABLE backups ALTER COLUMN connection_type TYPE enum_backups_connection_type_new
  USING connection_type::text::enum_backups_connection_type_new;

-- Xóa enum cũ
DROP TYPE enum_backups_connection_type;

-- Đổi tên enum mới thành tên cũ
ALTER TYPE enum_backups_connection_type_new RENAME TO enum_backups_connection_type;
