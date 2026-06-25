-- Add rescue-focused fields to reports table
-- These help rescue teams prioritize and plan their approach

-- Type of structure where people are trapped
ALTER TABLE reports ADD COLUMN IF NOT EXISTS building_type TEXT
  CHECK (building_type IN ('casa', 'edificio', 'comercio', 'escuela', 'otro'));

-- Signs of life detected (stored as comma-separated values for simplicity)
-- Possible values: voces, golpes, movimiento, ninguna
ALTER TABLE reports ADD COLUMN IF NOT EXISTS signs_of_life TEXT[];

-- Hours since last sign of life was detected (null = unknown)
ALTER TABLE reports ADD COLUMN IF NOT EXISTS hours_since_last_sign INTEGER;

-- Hazards present at the site
ALTER TABLE reports ADD COLUMN IF NOT EXISTS hazards TEXT[];

-- Floor or area where people are believed to be
ALTER TABLE reports ADD COLUMN IF NOT EXISTS location_detail TEXT;
