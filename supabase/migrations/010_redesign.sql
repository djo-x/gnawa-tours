-- Gnaoua Tours redesign: everything here only adds or relaxes, so the old site keeps working.

-- Programs: what the PDFs contain and the old form could not store
ALTER TABLE programs
  ADD COLUMN IF NOT EXISTS facts JSONB NOT NULL DEFAULT '[]'::jsonb,      -- [{label, value}]
  ADD COLUMN IF NOT EXISTS notice TEXT,                                   -- warning shown on the trip page
  ADD COLUMN IF NOT EXISTS included TEXT[] NOT NULL DEFAULT '{}',         -- "Tout est compris"
  ADD COLUMN IF NOT EXISTS packing TEXT[] NOT NULL DEFAULT '{}',          -- "Dans votre sac"
  ADD COLUMN IF NOT EXISTS faq JSONB NOT NULL DEFAULT '[]'::jsonb,        -- [{q, a}]
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
-- programs.itinerary stays JSONB: each day is now {day, title, description, night?, image?}

-- Empty price = "Prix sur demande"
ALTER TABLE programs
  ALTER COLUMN price_eur DROP NOT NULL, ALTER COLUMN price_eur DROP DEFAULT,
  ALTER COLUMN price_dzd DROP NOT NULL, ALTER COLUMN price_dzd DROP DEFAULT;

-- Two new section types: questions and map
ALTER TABLE dynamic_sections DROP CONSTRAINT IF EXISTS dynamic_sections_layout_type_check;
ALTER TABLE dynamic_sections ADD CONSTRAINT dynamic_sections_layout_type_check
  CHECK (layout_type IN ('text-left','text-right','centered','full-bleed','grid','faq','map'));

-- The booking form no longer asks for an email
ALTER TABLE bookings ALTER COLUMN email DROP NOT NULL;

-- New settings, never overwriting an existing value
INSERT INTO site_settings (key, value) VALUES
  ('whatsapp_number', '"213796655262"'::jsonb),
  ('instagram_url', '"https://www.instagram.com/gnaoua_tours"'::jsonb),
  ('departure_city', '"Alger"'::jsonb)
ON CONFLICT (key) DO NOTHING;
