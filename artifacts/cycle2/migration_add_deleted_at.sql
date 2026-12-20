-- Migration: add soft delete column to teatres table
ALTER TABLE teatres
ADD COLUMN deleted_at TIMESTAMP NULL;

-- Optional: index for performance
CREATE INDEX idx_teatres_deleted_at ON teatres(deleted_at);

-- Ensure existing rows have NULL (meaning not deleted)
UPDATE teatres SET deleted_at = NULL WHERE deleted_at IS NULL;

-- For cascading soft delete? We'll handle in application logic:
-- When a theatre is soft-deleted, we can set deleted_at on related spettacoli and prenotazioni if needed,
-- but we keep prenotazioni for history, so we leave them untouched.
-- However, we may want to hide spettacoli of deleted teatres in queries.
-- Add a view or condition in queries: WHERE t.deleted_at IS NULL