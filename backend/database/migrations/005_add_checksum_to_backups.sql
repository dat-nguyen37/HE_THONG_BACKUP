-- Migration: Add checksum column to backups table
-- Created: 2026-08-09
-- Description: Thêm cột checksum (SHA256) để verify tính toàn vẹn file backup

-- Thêm cột checksum
ALTER TABLE backups ADD COLUMN checksum VARCHAR(64);
