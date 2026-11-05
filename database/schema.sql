-- STARXI Cricket Academy — Database Schema v2
CREATE DATABASE IF NOT EXISTS starxi_cricket_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE starxi_cricket_db;

-- ─── Admins (auth) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'super_admin') DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── Enquiries ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(100) NOT NULL,
  age_category ENUM('Under 13','Under 16','Under 19','Senior') NOT NULL,
  notes TEXT,
  status ENUM('Pending','Contacted','Admitted','Rejected') DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created (created_at),
  INDEX idx_status (status)
) ENGINE=InnoDB;

-- ─── Coaches ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coaches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  role_title VARCHAR(100) NOT NULL,
  specialization VARCHAR(150),
  experience_years INT DEFAULT 0,
  photo_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── Players ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  age_category ENUM('Under 13','Under 16','Under 19','Senior') NOT NULL,
  speciality ENUM('Opening Batsman','Middle Order Batsman','Fast Bowler','Spin Bowler','All-rounder','Wicketkeeper') NOT NULL,
  matches_played INT DEFAULT 0,
  runs_scored INT DEFAULT 0,
  wickets_taken INT DEFAULT 0,
  is_top_player BOOLEAN DEFAULT TRUE,
  badge_label VARCHAR(50) DEFAULT 'Star Player',
  photo_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (age_category),
  INDEX idx_top (is_top_player)
) ENGINE=InnoDB;

-- ─── Tournaments ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tournaments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('Upcoming','Ongoing','Completed') DEFAULT 'Upcoming',
  winner_details VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_dates (start_date, end_date)
) ENGINE=InnoDB;

-- ─── Media Gallery ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS media_gallery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  type ENUM('Photo','Video','LiveStream') NOT NULL,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_live BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type (type),
  INDEX idx_live (is_live)
) ENGINE=InnoDB;