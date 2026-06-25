-- Make description optional (people reporting from phones in emergencies
-- may not have time to write a description)
ALTER TABLE reports ALTER COLUMN description DROP NOT NULL;
ALTER TABLE reports ALTER COLUMN description SET DEFAULT '';
