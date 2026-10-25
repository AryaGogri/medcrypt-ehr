-- ============================================================================
-- MedCrypt EHR - Initial Seed Data (Demo Academic Accounts)
-- ============================================================================

USE medcrypt_db;

-- Clear previous test data in proper order
DELETE FROM access_requests;
DELETE FROM report_permissions;
DELETE FROM medical_reports;
DELETE FROM doctor_profiles;
DELETE FROM patient_profiles;
DELETE FROM audit_logs;
DELETE FROM users;

-- ----------------------------------------------------------------------------
-- 1. SEED USERS
-- Passwords:
-- alice@patient.medcrypt.local       -> Patient@1234
-- dr.smith@cardiology.medcrypt.local  -> Doctor@1234
-- dr.patel@neurology.medcrypt.local   -> Doctor@1234
-- admin@medcrypt.local                -> Admin@1234
-- ----------------------------------------------------------------------------

INSERT INTO users (id, uuid, email, password_hash, full_name, role, is_active) VALUES
(1, 'usr-patient-alice-001', 'alice@patient.medcrypt.local', '$2b$10$B3COLGopbDdbDtM8qDYBnebSmyUXpWWuXBMwdGzZpC1UvQgO8QGIa', 'Alice M. Vance', 'patient', 1),
(2, 'usr-doctor-smith-002', 'dr.smith@cardiology.medcrypt.local', '$2b$10$uMTP5SF1e41YwzrDlisg/esPkDrCbmeg9Uw5v2W3Fuvi6aqgwuwZO', 'Dr. Marcus Smith, MD, FACC', 'doctor', 1),
(3, 'usr-doctor-patel-003', 'dr.patel@neurology.medcrypt.local', '$2b$10$uMTP5SF1e41YwzrDlisg/esPkDrCbmeg9Uw5v2W3Fuvi6aqgwuwZO', 'Dr. Priya Patel, MD, PhD', 'doctor', 1),
(4, 'usr-admin-sys-004', 'admin@medcrypt.local', '$2b$10$GvXz1aOTt3ovbOrdaJbRMuDgXHv2eh.MUywQPem2cOVaD2Ah6QO1q', 'Security Administrator', 'admin', 1);

-- ----------------------------------------------------------------------------
-- 2. SEED PATIENT PROFILE
-- ----------------------------------------------------------------------------
INSERT INTO patient_profiles (user_id, date_of_birth, gender, blood_group, emergency_contact, medical_history_summary, allergies) VALUES
(1, '1992-06-14', 'Female', 'O-Positive', 'David Vance (Spouse) +1-555-019-2831', 'Mild asthma diagnosed 2018, routine cardiac screening required annually.', 'Penicillin, Tree nuts');

-- ----------------------------------------------------------------------------
-- 3. SEED DOCTOR PROFILES
-- ----------------------------------------------------------------------------
INSERT INTO doctor_profiles (user_id, specialization, license_number, hospital_affiliation, contact_phone, consultation_hours) VALUES
(2, 'Cardiology & Electrophysiology', 'MED-LIC-NY-84920', 'Metropolitan Health Sciences Hospital', '+1-555-014-9921', 'Mon-Thu 09:00 - 15:00 EST'),
(3, 'Clinical Neurology & Neuroimaging', 'MED-LIC-MA-49102', 'St. Jude University Medical Center', '+1-555-014-8832', 'Tue-Fri 10:00 - 16:30 EST');

-- ----------------------------------------------------------------------------
-- 4. INITIAL AUDIT LOGS
-- ----------------------------------------------------------------------------
INSERT INTO audit_logs (actor_id, actor_email, actor_role, action, target_type, target_id, ip_address, user_agent, status, details) VALUES
(4, 'admin@medcrypt.local', 'admin', 'SYSTEM_INITIALIZED', 'SYSTEM', 'BOOTSTRAP', '127.0.0.1', 'MedCrypt-Bootstrap/1.0', 'SUCCESS', 'Initial database schema and secure cryptographic services initialized.');
