-- Migration: 007_add_user_preferences.sql
-- Ticket: STOCK-159 — Add User Preferences Database Layer and API
-- Author: Aleena
-- Date: 2026-04-21
--
-- Adds a JSONB preferences column to the users table.
-- JSONB is used instead of separate columns so Angelica can add new
-- preference keys (theme, layout, density, etc.) without requiring
-- a new migration each time.
--
-- The DEFAULT '{}' means every existing user gets an empty object.
-- The service layer merges this with application-level defaults on read,
-- so the API always returns a complete preferences object.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS preferences JSONB NOT NULL DEFAULT '{}';
