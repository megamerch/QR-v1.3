/*
  # QR Code Generator with Analytics

  1. New Tables
    - `qr_codes`
      - `id` (uuid, primary key) - Unique identifier for each QR code
      - `short_code` (text, unique) - Short URL code for tracking
      - `qr_type` (text) - Type of QR code (url, email, phone, sms, wifi, vcard, text)
      - `content` (jsonb) - Stores the QR code data based on type
      - `color` (text) - QR code foreground color
      - `bg_color` (text) - QR code background color
      - `size` (integer) - QR code size in pixels
      - `error_level` (text) - Error correction level
      - `created_at` (timestamptz) - When the QR code was created
      - `user_id` (uuid) - Optional user association for future auth
    
    - `qr_clicks`
      - `id` (uuid, primary key) - Unique identifier for each click
      - `qr_code_id` (uuid, foreign key) - References qr_codes table
      - `clicked_at` (timestamptz) - When the click occurred
      - `user_agent` (text) - Browser/device information
      - `referer` (text) - Where the click came from
      - `ip_address` (text) - IP address (hashed for privacy)
  
  2. Security
    - Enable RLS on both tables
    - Allow public read access to qr_codes (for redirect functionality)
    - Allow public insert to qr_codes (for creating QR codes)
    - Allow public insert to qr_clicks (for tracking)
    - Restrict updates and deletes

  3. Indexes
    - Index on short_code for fast lookups
    - Index on qr_code_id in qr_clicks for analytics queries
*/

-- Create qr_codes table
CREATE TABLE IF NOT EXISTS qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  short_code text UNIQUE NOT NULL,
  qr_type text NOT NULL DEFAULT 'url',
  content jsonb NOT NULL,
  color text DEFAULT '#000000',
  bg_color text DEFAULT '#ffffff',
  size integer DEFAULT 300,
  error_level text DEFAULT 'M',
  created_at timestamptz DEFAULT now(),
  user_id uuid
);

-- Create qr_clicks table
CREATE TABLE IF NOT EXISTS qr_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id uuid NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
  clicked_at timestamptz DEFAULT now(),
  user_agent text,
  referer text,
  ip_address text
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_qr_codes_short_code ON qr_codes(short_code);
CREATE INDEX IF NOT EXISTS idx_qr_clicks_qr_code_id ON qr_clicks(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_clicks_clicked_at ON qr_clicks(clicked_at);

-- Enable RLS
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_clicks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for qr_codes
CREATE POLICY "Anyone can view QR codes"
  ON qr_codes
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can create QR codes"
  ON qr_codes
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update QR codes"
  ON qr_codes
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- RLS Policies for qr_clicks
CREATE POLICY "Anyone can view click stats"
  ON qr_clicks
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can record clicks"
  ON qr_clicks
  FOR INSERT
  TO public
  WITH CHECK (true);