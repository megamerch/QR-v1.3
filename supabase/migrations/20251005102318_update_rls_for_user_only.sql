/*
  # Update RLS Policies for User-Only Access

  1. Changes
    - Drop existing public policies
    - Create new policies that restrict access to authenticated users only
    - Users can only view and manage their own QR codes
    - Public can still access QR codes for redirect functionality (via edge function)

  2. Security
    - Authenticated users can only view their own QR codes
    - Authenticated users can only update/delete their own QR codes
    - Click tracking remains accessible for analytics
*/

-- Drop old public policies
DROP POLICY IF EXISTS "Anyone can view active QR codes" ON qr_codes;
DROP POLICY IF EXISTS "Anyone can create QR codes" ON qr_codes;
DROP POLICY IF EXISTS "Users can update QR codes" ON qr_codes;
DROP POLICY IF EXISTS "Users can delete own QR codes" ON qr_codes;

-- Allow service role to view all QR codes (for edge function)
CREATE POLICY "Service role can view all QR codes"
  ON qr_codes
  FOR SELECT
  TO service_role
  USING (true);

-- Authenticated users can view only their own QR codes
CREATE POLICY "Users can view own QR codes"
  ON qr_codes
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Authenticated users can create QR codes
CREATE POLICY "Users can create QR codes"
  ON qr_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Authenticated users can update their own QR codes
CREATE POLICY "Users can update own QR codes"
  ON qr_codes
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Authenticated users can delete their own QR codes
CREATE POLICY "Users can delete own QR codes"
  ON qr_codes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
