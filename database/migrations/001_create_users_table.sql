-- Migration: 001_create_users_table.sql
-- Description: Creates the users table for StockRush authentication and wallet system
-- Author: Arjun
-- Date: 2026-02-16

-- Create ENUM types
CREATE TYPE market_type AS ENUM ('stock', 'crypto', 'prediction');
CREATE TYPE trade_side AS ENUM ('buy', 'sell');

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100),
    balance DECIMAL(12, 2) NOT NULL DEFAULT 10000.00,
    xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

