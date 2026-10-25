# MedCrypt EHR — REST API Guide & Testing Instructions

Base URL: `http://localhost:3000/api`

---

## 1. Authentication Endpoints

### Register User
- **POST** `/auth/register`
- **Body (JSON)**:
  ```json
  {
    "email": "test.patient@medcrypt.local",
    "password": "Password@1234",
    "full_name": "Test Patient",
    "role": "patient",
    "patient_profile": {
      "blood_group": "O-Positive",
      "emergency_contact": "John Doe +1-555-0100"
    }
  }
  ```

### Login
- **POST** `/auth/login`
- **Body (JSON)**:
  ```json
  {
    "email": "alice@patient.medcrypt.local",
    "password": "Patient@1234"
  }
  ```
- **Response**: Returns JWT token and sets `medcrypt_token` HttpOnly cookie.

### Current User Profile
- **GET** `/auth/me`
- **Headers**: `Authorization: Bearer <TOKEN>`

---

## 2. Medical Report Endpoints

### Upload Encrypted Report (Patient Only)
- **POST** `/reports/upload`
- **Headers**: `Authorization: Bearer <TOKEN>`, `Content-Type: multipart/form-data`
- **Form Fields**:
  - `report_file`: File (PDF, PNG, JPG, CSV)
  - `title`: "Complete Blood Count Panel"
  - `report_type`: "Blood Test"
  - `description`: "Routine annual screening"

### List Patient Reports
- **GET** `/reports/patient-reports`
- **Headers**: `Authorization: Bearer <TOKEN>`

### Verify Report Cryptographic Integrity
- **GET** `/reports/:id/verify`
- **Headers**: `Authorization: Bearer <TOKEN>`
- **Response**:
  ```json
  {
    "success": true,
    "verified": true,
    "status": "AUTHENTIC_AND_VERIFIED",
    "details": {
      "sha256_match": true,
      "expected_sha256": "3a8f...",
      "computed_sha256": "3a8f...",
      "gcm_auth_tag_valid": true,
      "hmac_metadata_valid": true
    }
  }
  ```

### Download Decrypted Report
- **GET** `/reports/:id/download`
- **Headers**: `Authorization: Bearer <TOKEN>`

---

## 3. Sharing & Delegation Endpoints

### List Doctors
- **GET** `/sharing/doctors`
- **Headers**: `Authorization: Bearer <TOKEN>`

### Grant Access to Doctor
- **POST** `/sharing/grant`
- **Headers**: `Authorization: Bearer <TOKEN>`
- **Body (JSON)**:
  ```json
  {
    "report_id": 1,
    "doctor_id": 2,
    "expires_at": "2026-11-01T00:00:00.000Z",
    "notes": "Consultation for ECG assessment"
  }
  ```

### Revoke Doctor Access
- **POST** `/sharing/revoke`
- **Headers**: `Authorization: Bearer <TOKEN>`
- **Body (JSON)**:
  ```json
  {
    "permission_id": 1
  }
  ```

---

## 4. Tampering Simulation Endpoints (Academic Testing)

### Simulate Attack
- **POST** `/tampering/simulate`
- **Headers**: `Authorization: Bearer <TOKEN>`
- **Body (JSON)**:
  ```json
  {
    "report_id": 1,
    "tamper_type": "ciphertext" // "ciphertext" | "auth_tag" | "sha256_hash" | "metadata_hmac"
  }
  ```

### Restore Authentic State
- **POST** `/tampering/restore`
- **Headers**: `Authorization: Bearer <TOKEN>`
- **Body (JSON)**:
  ```json
  {
    "report_id": 1
  }
  ```
