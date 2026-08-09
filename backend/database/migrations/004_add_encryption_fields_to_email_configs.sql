-- Migration: Add encryption fields to email_configs table
-- Created: 2026-08-09
-- Description: Thêm cột encryption_iv và encryption_tag để mã hóa SMTP password

-- Thêm cột encryption_iv (nullable cho rows cũ)
ALTER TABLE email_configs ADD COLUMN encryption_iv VARCHAR(255);

-- Thêm cột encryption_tag (nullable cho rows cũ)
ALTER TABLE email_configs ADD COLUMN encryption_tag VARCHAR(255);
