-- Sweety – Blood Glucose Tracker
-- Database Initialization Script (PostgreSQL 17)
--
-- IMPORTANT:
-- First create and connect to the "sweety_db" database, then run this script.
-- Example in psql:
--   CREATE DATABASE sweety_db;
--   \c sweety_db
--   \i server/src/db/init.sql
--
-- In pgAdmin 4:
--   1. Create a database named "sweety_db"
--   2. Right-click "sweety_db" -> Query Tool
--   3. Open/paste this file and click Execute (F5)

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  -- Always store a hashed password (e.g., bcrypt), never plain text
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Blood glucose readings table
CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  reading_date DATE NOT NULL,
  -- e.g., 'morning', 'afternoon', 'evening', 'before_breakfast', etc.
  time_slot VARCHAR(50) NOT NULL,
  -- Glucose reading in mg/dL, validated between 40 and 600
  glucose_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key linking each reading to a user
  CONSTRAINT fk_readings_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

  -- Prevent duplicate readings for the same user, date, and time slot
  CONSTRAINT unique_user_date_slot
    UNIQUE (user_id, reading_date, time_slot),

  -- Enforce valid glucose range (40 to 600 mg/dL)
  CONSTRAINT chk_glucose_value_range
    CHECK (glucose_value >= 40 AND glucose_value <= 600)
);
