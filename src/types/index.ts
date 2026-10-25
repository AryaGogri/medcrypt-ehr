export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: number;
  uuid: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: number;
  failed_login_attempts?: number;
  locked_until?: string | null;
  created_at?: string;
  profile?: PatientProfile | DoctorProfile;
}

export interface PatientProfile {
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  emergency_contact?: string;
  medical_history_summary?: string;
  allergies?: string;
}

export interface DoctorProfile {
  specialization?: string;
  license_number?: string;
  hospital_affiliation?: string;
  contact_phone?: string;
  consultation_hours?: string;
}

export interface MedicalReport {
  id: number;
  uuid: string;
  patient_id: number;
  patient_name?: string;
  patient_email?: string;
  title: string;
  report_type: string;
  description?: string;
  original_filename: string;
  file_size_bytes: number;
  mime_type: string;
  storage_filename: string;
  sha256_hash: string;
  metadata_hmac: string;
  created_at: string;
  updated_at?: string;
  active_shares?: number;
}

export interface ReportPermission {
  id: number;
  uuid: string;
  report_id: number;
  patient_id: number;
  doctor_id: number;
  doctor_name?: string;
  doctor_email?: string;
  specialization?: string;
  hospital_affiliation?: string;
  license_number?: string;
  notes?: string;
  status: 'active' | 'revoked' | 'expired';
  granted_at: string;
  expires_at?: string | null;
  revoked_at?: string | null;
}

export interface AuditLog {
  id: number;
  actor_id?: number;
  actor_email?: string;
  actor_role?: string;
  action: string;
  target_type?: string;
  target_id?: string;
  ip_address?: string;
  user_agent?: string;
  status: 'SUCCESS' | 'FAILURE' | 'WARNING';
  details?: string;
  timestamp: string;
}

export interface AccessRequest {
  id: number;
  uuid: string;
  report_id: number;
  patient_id: number;
  doctor_id: number;
  doctor_name?: string;
  doctor_email?: string;
  specialization?: string;
  hospital_affiliation?: string;
  report_title?: string;
  report_type?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
  responded_at?: string;
}

export interface DashboardStats {
  totalUsers: number;
  patientCount: number;
  doctorCount: number;
  adminCount: number;
  totalEncryptedReports: number;
  activeSharingPermissions: number;
  successfulIntegrityChecks: number;
  failedIntegrityChecks: number;
  failedLoginAttempts: number;
}

export interface VerificationResult {
  verified: boolean;
  status: string;
  error_message?: string;
  details?: {
    sha256_match: boolean;
    expected_sha256: string;
    computed_sha256?: string;
    gcm_auth_tag_valid: boolean;
    hmac_metadata_valid: boolean;
    file_size_bytes?: number;
    failure_reason?: string;
    verified_at: string;
  };
}
