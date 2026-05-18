-- Add created_at to prompts if it was omitted when the table was first created.
ALTER TABLE prompts
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- Backfill any existing rows.
UPDATE prompts SET created_at = NOW() WHERE created_at IS NULL;
