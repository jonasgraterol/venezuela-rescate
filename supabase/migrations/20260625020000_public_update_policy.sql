-- Allow public (anonymous) users to update specific safe fields on reports
-- This is needed for civilians to update signs of life, people count, etc.
-- The API route controls which fields can be updated.

-- Drop the old authenticated-only update policy
DROP POLICY IF EXISTS "reports_update_authenticated" ON reports;

-- Allow anyone to update reports (the API route restricts which fields)
CREATE POLICY "reports_update_public" ON reports
  FOR UPDATE USING (true)
  WITH CHECK (true);
