-- Grant anon and authenticated roles access to the reports table
-- Required because auto_expose_new_tables is disabled by default
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON reports TO anon, authenticated;
