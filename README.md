# MedCrypt EHR — Secure Medical Report Sharing & Integrity Verification System Using Cryptographic Techniques

A full-stack Electronic Health Record (EHR) security and integrity verification platform engineered for Third-Year Engineering students studying **Cryptography and Network Security**.

MedCrypt EHR protects electronic medical reports across three tiers:
1. **Confidentiality**: Zero plaintext is stored permanently on disk. Files are encrypted with per-document **AES-256-GCM** keys.
2. **Envelope Key Protection**: Symmetric file keys are wrapped using **RSA-OAEP-2048** with SHA-256 padding.
3. **Integrity & Tamper Detection**: Verified using **SHA-256** digests and **HMAC-SHA-256** metadata signatures with constant-time equality comparisons (`crypto.timingSafeEqual`).
4. **Patient-Governed Access Control**: Time-bounded permissions, 1-click revocations, and role-based server-enforced authorization for Patients, Doctors, and Administrators.

---

## 1. Demo Credentials (Pre-Seeded)

The system includes pre-seeded demo accounts with bcrypt password hashes:

| Role | Name | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Patient** | Alice M. Vance | `alice@patient.medcrypt.local` | `Patient@1234` | Uploads reports, manages EHR, delegates & revokes doctor permissions. |
| **Doctor** | Dr. Marcus Smith, MD | `dr.smith@cardiology.medcrypt.local` | `Doctor@1234` | Cardiology specialist; accesses patient records explicitly shared with him. |
| **Doctor** | Dr. Priya Patel, MD | `dr.patel@neurology.medcrypt.local` | `Doctor@1234` | Neurology specialist; submits access requests, views permitted records. |
| **Admin** | Security Administrator | `admin@medcrypt.local` | `Admin@1234` | Audits system security logs, user governance, account lockout administration. |

> *Note: For academic demonstration, the application includes a top role switcher toolbar allowing instant one-click switching between accounts without retyping passwords.*

---

## 2. Technical Architecture & Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, React Router 7, Axios, Lucide React icons.
- **Backend**: Node.js 20+, Express.js REST API in ES Modules / TypeScript.
- **Database**:
  - Primary target: **MySQL 8.0+** using `mysql2/promise` with parameterized queries (`?`).
  - **Dual-Mode Adapter**: In environments without a running MySQL daemon (such as the cloud preview sandbox), MedCrypt automatically activates an embedded file-backed relational store engine (`server/storage/embedded_db.json`) preserving identical SQL schemas, constraints, and tables.
- **Cryptographic Engine**: Node.js built-in `crypto` module:
  - AES-256-GCM (Authenticated Encryption with 96-bit IV and 128-bit MAC tag)
  - RSA-OAEP-2048 with SHA-256 padding (Envelope Key Wrapping)
  - SHA-256 pre-encryption plaintext hashing
  - HMAC-SHA-256 metadata signing
  - Constant-time verification (`crypto.timingSafeEqual`)
- **Security Middlewares**: `bcryptjs` (salt rounds = 10), `jsonwebtoken` (JWT), `helmet`, `express-rate-limit`, `cookie-parser`, `cors`.

---

## 3. Local Installation & Running Instructions (Windows / Linux / macOS)

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)
- Optional: MySQL Server 8.0+ (Installed locally on port 3306)

### Step 1: Clone or Open the Repository
```bash
cd medcrypt-ehr
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure your database credentials match your local MySQL configuration:
```ini
PORT=3000
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=medcrypt_db

JWT_SECRET=medcrypt_jwt_secure_key_change_in_production_32chars!
HMAC_SECRET=medcrypt_hmac_secret_sha256_academic_demo_key_9921
KMS_KEYS_DIR=./server/keys
```

### Step 4: Setup Database (If using local MySQL)
Log into your MySQL CLI:
```bash
mysql -u root -p
```
Run the schema and seed scripts:
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```
*(If MySQL is not installed, the built-in Dual-Mode engine automatically boots with all schemas and demo accounts!)*

### Step 5: Generate RSA Master Key Pair
```bash
npm run generate:keys
```
This provisions `server/keys/master_private.pem` (mode 0600) and `server/keys/master_public.pem`.

### Step 6: Start the Full-Stack Application
```bash
npm run dev
```
Open your browser and navigate to:
```
http://localhost:3000
```

---

## 4. Running the Automated Cryptographic Test Suite

Execute the automated test suite verifying AES-256-GCM, RSA-OAEP, SHA-256, HMAC, and magic-bytes binary rejection:
```bash
npm run test:crypto
```
All 20 test assertions will run and output verification results.

---

## 5. Walkthrough: Demonstrating Active Tampering & Verification

1. **Upload a Report**:
   - Log in as Patient Alice (`alice@patient.medcrypt.local`).
   - Navigate to **Upload Record**.
   - Click **Load Sample Blood Test (PDF)** and press **Encrypt & Upload Report**.
2. **Inspect Cryptographic Proofs**:
   - Click **Inspect & Verify**.
   - Notice the expected SHA-256 hash, valid AES-GCM tag, and valid HMAC.
3. **Simulate Adversary Attack**:
   - Navigate to **Tampering Lab** from the top menu.
   - Select your uploaded report.
   - Choose an attack vector:
     - *Bit-Flipping on Ciphertext on Disk*
     - *GCM Authentication Tag Forgery*
     - *Database Hash Modification*
   - Click **Simulate Tampering**.
4. **Observe Cryptographic Defense**:
   - Click **Run Cryptographic Verification**.
   - Notice that the backend immediately flags `SECURITY ALERT: TAMPERING DETECTED!`.
   - Attempt to click **Attempt Document Download**; the server blocks release with an Integrity Violation and logs an audit alarm.
5. **Restore Authentic State**:
   - Click **Restore Authentic State** to restore the verified cryptographic state from secure backup.

---

## 6. Directory Structure

```
├── database/
│   ├── schema.sql           # MySQL 8.0 DDL schema (users, reports, permissions, audit_logs)
│   └── seed.sql             # Demo accounts with bcrypt hashes
├── docs/
│   ├── CRYPTO_SPECIFICATION.md # Formal cryptographic primitive specs
│   └── POSTMAN_API_COLLECTION.md # Complete REST API reference
├── scripts/
│   ├── generate_keys.js     # RSA-2048 KMS key pair generator
│   └── test_crypto_security.js # 20-assertion crypto validation suite
├── server/
│   ├── keys/                # Master private and public PEM keys (git-ignored)
│   ├── storage/
│   │   └── encrypted-reports/ # Stored AES-256-GCM ciphertexts
│   └── src/
│       ├── config/          # Environment & dual-mode database connector
│       ├── controllers/     # Auth, Report, Sharing, Admin, Tampering
│       ├── crypto/          # AES-GCM, RSA-OAEP, SHA-256, HMAC services
│       ├── middleware/      # JWT auth, role guard, rate limiters
│       ├── routes/          # Express REST API routes
│       └── storage/         # File storage with magic bytes validation
├── src/
│   ├── components/          # Navbar, ProofModal, DemoSwitcherBar
│   ├── context/             # AuthContext with session management
│   ├── pages/               # Patient, Doctor, Admin, Tampering dashboards
│   ├── services/            # Axios API client
│   └── types/               # TypeScript interfaces
├── server.ts                # Full-stack server entry point (Express + Vite)
├── package.json
└── README.md
```

---

## 7. Project Defense & Academic Presentation Guide

When presenting this project for your Cryptography & Network Security coursework:
1. **Explain AEAD vs Plain Hashing**: Explain why plain SHA-256 is insufficient against an attacker who can alter both file and database. AES-GCM's 128-bit MAC tag provides cryptographic proof that the ciphertext was created with the legitimate key.
2. **Envelope Encryption Rationale**: Explain why asymmetric RSA-OAEP is used to protect symmetric AES keys. This allows fast symmetric encryption of large files while securely protecting keys under a master public key.
3. **Role Separation**: Demonstrate that Administrators cannot read patient medical files without permission.
4. **Time-Bounded Delegation**: Show how expiration timestamps automatically reject unauthorized doctor access.
