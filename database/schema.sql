-- ============================================================================
-- MedCrypt EHR - Secure Medical Report Sharing & Integrity Verification
-- Database Schema for MySQL 8.0+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS medcrypt_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE medcrypt_db;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  role ENUM('patient', 'doctor', 'admin') NOT NULL DEFAULT 'patient',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  failed_login_attempts INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. PATIENT PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  date_of_birth DATE NULL,
  gender VARCHAR(20) NULL,
  blood_group VARCHAR(10) NULL,
  emergency_contact VARCHAR(100) NULL,
  medical_history_summary TEXT NULL,
  allergies TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. DOCTOR PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctor_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  specialization VARCHAR(100) NOT NULL,
  license_number VARCHAR(50) NOT NULL UNIQUE,
  hospital_affiliation VARCHAR(150) NOT NULL,
  contact_phone VARCHAR(50) NULL,
  consultation_hours VARCHAR(100) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. MEDICAL REPORTS (Stores Cryptographic Metadata & Wrapped Keys)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medical_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) NOT NULL UNIQUE,
  patient_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  report_type VARCHAR(100) NOT NULL,
  description TEXT NULL,
  original_filename VARCHAR(255) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  storage_filename VARCHAR(255) NOT NULL UNIQUE,
  enc_wrapped_key TEXT NOT NULL,          -- AES-256 key wrapped with Server RSA-OAEP Public Key (Base64)
  enc_iv VARCHAR(64) NOT NULL,            -- AES-256-GCM 96-bit initialization vector/nonce (Hex)
  enc_auth_tag VARCHAR(64) NOT NULL,      -- AES-256-GCM 128-bit authentication tag (Hex)
  sha256_hash VARCHAR(64) NOT NULL,       -- SHA-256 digest of original plaintext for integrity verification (Hex)
  metadata_hmac VARCHAR(64) NOT NULL,     -- HMAC-SHA-256 signature of report critical metadata (Hex)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_reports_patient (patient_id),
  INDEX idx_reports_type (report_type)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. REPORT SHARING PERMISSIONS (Granular Access Control)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) NOT NULL UNIQUE,
  report_id INT NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  notes VARCHAR(255) NULL,
  status ENUM('active', 'revoked', 'expired') NOT NULL DEFAULT 'active',
  granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL,
  revoked_at DATETIME NULL,
  FOREIGN KEY (report_id) REFERENCES medical_reports(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_perm_lookup (report_id, doctor_id, status),
  INDEX idx_perm_doctor (doctor_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. AUDIT LOGS (Security and Accountability Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  actor_email VARCHAR(255) NULL,
  actor_role VARCHAR(50) NULL,
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(50) NULL,
  target_id VARCHAR(100) NULL,
  ip_address VARCHAR(50) NULL,
  user_agent VARCHAR(255) NULL,
  status ENUM('SUCCESS', 'FAILURE', 'WARNING') NOT NULL DEFAULT 'SUCCESS',
  details TEXT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_action (action),
  INDEX idx_audit_timestamp (timestamp),
  INDEX idx_audit_actor (actor_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. ACCESS REQUESTS (Doctor Initiated Access Requests)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS access_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) NOT NULL UNIQUE,
  report_id INT NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responded_at DATETIME NULL,
  FOREIGN KEY (report_id) REFERENCES medical_reports(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
