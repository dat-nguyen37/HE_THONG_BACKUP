-- Migration: Add uri column to connections table
-- Created: 2026-07-27
-- Description: Thêm cột uri để hỗ trợ MongoDB Atlas connection string

-- Thêm cột uri (nullable, chỉ dùng cho MongoDB Atlas)
ALTER TABLE connections ADD COLUMN uri TEXT;

-- Cập nhật enum type trong PostgreSQL (nếu cần)
-- Không cần vì type enum đã có mongodb
