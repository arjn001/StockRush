-- Migration: 004_create_market_data_table.sql
-- Description: Creates the market_data table for stocks and crypto pricing
-- Author: Sampada
-- Date: 2026-03-28

CREATE TABLE IF NOT EXISTS market_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(18, 8) NOT NULL,
    change_24h DECIMAL(8, 2) NOT NULL DEFAULT 0,
    volume_24h DECIMAL(18, 2) NOT NULL DEFAULT 0,
    market_type market_type NOT NULL,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX idx_market_data_symbol ON market_data(symbol);
CREATE INDEX idx_market_data_type ON market_data(market_type);
CREATE INDEX idx_market_data_updated ON market_data(last_updated);