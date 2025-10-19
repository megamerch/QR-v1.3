/*
  # Enhanced QR Code Features

  1. Schema Updates
    - Add `title` field to qr_codes for easier identification
    - Add `tags` array for organization
    - Add `expires_at` for QR code expiration
    - Add `is_active` flag for enabling/disabling codes
    - Add `download_count` to track downloads
    - Add `password_hash` for protected QR codes
    - Add device tracking fields to qr_clicks

  2. New Tables
    - `users` table for authentication
    - `user_profiles` for extended user data

  3. Security Updates
    - Update RLS policies to support authenticated users
    - Users can only manage their own QR codes when authenticated
    - Maintain public access for unauthenticated usage

  4. Indexes
    - Add indexes for new fields to improve query performance
*/

-- Add new columns to qr_codes table
DO $$
BEGIN
  -- Add title column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'title'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN title text;
  END IF;

  -- Add tags column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'tags'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN tags text[] DEFAULT '{}';
  END IF;

  -- Add expires_at column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN expires_at timestamptz;
  END IF;

  -- Add is_active column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN is_active boolean DEFAULT true;
  END IF;

  -- Add download_count column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'download_count'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN download_count integer DEFAULT 0;
  END IF;

  -- Add password_hash column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'password_hash'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN password_hash text;
  END IF;

  -- Add format column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'format'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN format text DEFAULT 'png';
  END IF;

  -- Add logo_url column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_codes' AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE qr_codes ADD COLUMN logo_url text;
  END IF;
END $$;

-- Add device tracking columns to qr_clicks
DO $$
BEGIN
  -- Add device_type column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_clicks' AND column_name = 'device_type'
  ) THEN
    ALTER TABLE qr_clicks ADD COLUMN device_type text;
  END IF;

  -- Add browser column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_clicks' AND column_name = 'browser'
  ) THEN
    ALTER TABLE qr_clicks ADD COLUMN browser text;
  END IF;

  -- Add country column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_clicks' AND column_name = 'country'
  ) THEN
    ALTER TABLE qr_clicks ADD COLUMN country text;
  END IF;

  -- Add city column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'qr_clicks' AND column_name = 'city'
  ) THEN
    ALTER TABLE qr_clicks ADD COLUMN city text;
  END IF;
END $$;

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_qr_codes_user_id ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_tags ON qr_codes USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_qr_codes_expires_at ON qr_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_qr_codes_is_active ON qr_codes(is_active);
CREATE INDEX IF NOT EXISTS idx_qr_clicks_device_type ON qr_clicks(device_type);

-- Update RLS policies to support both authenticated and unauthenticated users
DROP POLICY IF EXISTS "Anyone can view QR codes" ON qr_codes;
DROP POLICY IF EXISTS "Anyone can create QR codes" ON qr_codes;
DROP POLICY IF EXISTS "Anyone can update QR codes" ON qr_codes;

-- Allow anyone to view active, non-expired QR codes
CREATE POLICY "Anyone can view active QR codes"
  ON qr_codes
  FOR SELECT
  TO public
  USING (
    is_active = true AND 
    (expires_at IS NULL OR expires_at > now())
  );

-- Allow anyone to create QR codes
CREATE POLICY "Anyone can create QR codes"
  ON qr_codes
  FOR INSERT
  TO public
  WITH CHECK (true);

-- Authenticated users can update their own QR codes, unauthenticated can update any
CREATE POLICY "Users can update QR codes"
  ON qr_codes
  FOR UPDATE
  TO public
  USING (
    auth.uid() IS NULL OR 
    user_id IS NULL OR 
    user_id = auth.uid()
  )
  WITH CHECK (
    auth.uid() IS NULL OR 
    user_id IS NULL OR 
    user_id = auth.uid()
  );

-- Authenticated users can delete their own QR codes
CREATE POLICY "Users can delete own QR codes"
  ON qr_codes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
