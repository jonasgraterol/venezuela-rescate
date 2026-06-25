-- VenezuelaRescate MVP - Database Schema
-- Single table: reports of trapped persons

-- Enable PostGIS extension (schema depends on Supabase config)
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
-- Make PostGIS functions available without schema prefix
SET search_path TO public, extensions;

-- Reports table
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Location
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
  ) STORED,
  address TEXT,

  -- Report details
  description TEXT NOT NULL,
  estimated_people INTEGER DEFAULT 1 CHECK (estimated_people > 0),
  urgency TEXT NOT NULL CHECK (urgency IN ('critico', 'alto', 'medio')),

  -- Status workflow
  status TEXT NOT NULL DEFAULT 'reportado' CHECK (status IN (
    'reportado', 'equipo_asignado', 'en_rescate', 'rescatado', 'fallecido'
  )),

  -- Photo (Supabase Storage URL)
  photo_url TEXT,

  -- Reporter info (optional)
  reporter_name TEXT,
  reporter_phone TEXT,

  -- Coordination
  rescue_notes TEXT,
  duplicate_of UUID REFERENCES reports(id),

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for map queries (active reports by location)
CREATE INDEX idx_reports_location ON reports USING GIST (location);
CREATE INDEX idx_reports_status ON reports (status);
CREATE INDEX idx_reports_urgency ON reports (urgency);
CREATE INDEX idx_reports_created_at ON reports (created_at DESC);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER reports_updated_at
  BEFORE UPDATE ON reports
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- RLS Policies
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Anyone can read reports (public map)
CREATE POLICY "reports_select_public" ON reports
  FOR SELECT USING (true);

-- Anyone can insert reports (public form, no auth required)
CREATE POLICY "reports_insert_public" ON reports
  FOR INSERT WITH CHECK (true);

-- Only authenticated users can update (coordination panel)
CREATE POLICY "reports_update_authenticated" ON reports
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Storage bucket for photos (may fail if storage schema not ready; safe to ignore)
DO $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('report-photos', 'report-photos', true)
  ON CONFLICT (id) DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Storage bucket creation skipped: %', SQLERRM;
END $$;

-- Storage policies (may fail if bucket doesn't exist yet; safe to ignore)
DO $$
BEGIN
  CREATE POLICY "report_photos_insert" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'report-photos');
  CREATE POLICY "report_photos_select" ON storage.objects
    FOR SELECT USING (bucket_id = 'report-photos');
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Storage policies skipped: %', SQLERRM;
END $$;
