-- Migration 015: Persist NewsAPI moderation decisions (STOCK-198)
-- Replaces the in-memory approvalStore in externalLearningService.js so
-- approve/reject decisions survive server restarts and are visible across
-- multiple instances. Keyed by article_url to match how the service already
-- looks state up.
--
-- Author: Nikola Markovic

CREATE TABLE IF NOT EXISTS external_resource_moderation (
    article_url  TEXT PRIMARY KEY,
    status       VARCHAR(10) NOT NULL CHECK (status IN ('approved', 'rejected')),
    reviewed_by  VARCHAR(50) NOT NULL,
    reviewed_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_external_resource_moderation_status
    ON external_resource_moderation(status);
