-- Track which member records are managed by the GitHub profile sync.
-- Existing and manually maintained records remain manual unless explicitly
-- claimed by a published GitHub profile during synchronization.
ALTER TABLE members
ADD COLUMN sync_source TEXT NOT NULL DEFAULT 'manual'
CHECK (sync_source IN ('manual', 'github'));
