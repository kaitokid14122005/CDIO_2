-- Add culture_start_date column to ponds table
ALTER TABLE ponds ADD COLUMN IF NOT EXISTS culture_start_date date;
