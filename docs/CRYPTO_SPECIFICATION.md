# MedCrypt EHR — Cryptographic Specification & Architecture

This document outlines the cryptographic primitives, key management model, and integrity verification protocols implemented in MedCrypt EHR.

---

## 1. Cryptographic Primitives

| Purpose | Algorithm / Primitive | Parameters & Configuration | Justification |
| :--- | :--- | :--- | :--- |
| **Confidentiality & Ciphertext Authenticity** | **AES-256-GCM** | 256-bit Key, 96-bit Nonce/IV, 128-bit Tag | AEAD ensures that any modification to ciphertext on disk is instantly detected by MAC check before releasing plaintext. |
| **Key Wrapping (Envelope Encryption)** | **RSA-OAEP** | 2048-bit Key, SHA-256 Hash, OAEP Padding | Asymmetric encryption protects per-file ephemeral AES keys under the master public key. Plaintext AES keys never persist. |
| **Plaintext Pre-encryption Integrity** | **SHA-256** | 256-bit Digest, Constant-time check (`crypto.timingSafeEqual`) | Verifies that decrypted output matches exact pre-encryption bytes. Detects bit flips and silent storage corruption. |
| **Database Metadata Authentication** | **HMAC-SHA-256** | Keyed SHA-256 using dedicated server master secret | Defends against database tampering / SQL modification of file hashes, sizes, or ownership metadata. |
| **Password Storage** | **bcrypt** | Work factor = 10 (Salt rounds = 10) | Resistant to GPU brute-force attacks via adaptive key stretching. |
| **Session Security** | **JWT (JSON Web Token)** | HS256, 8-hour expiration, HttpOnly SameSite cookie | Server-enforced role verification for patients, doctors, and admins. |

---

## 2. Encryption Pipeline (Upload)

When a patient uploads a medical report:
1. **Magic-Byte Signature Verification**: Validates file headers (`%PDF-`, PNG magic bytes, JPEG SOI) to reject disguised executable binaries (ELF, PE).
2. **SHA-256 Plaintext Digest**: Calculates `H = SHA256(plaintext)`.
3. **AES Key & Nonce Generation**:
   - `K_aes = crypto.randomBytes(32)` (256-bit)
   - `IV = crypto.randomBytes(12)` (96-bit)
4. **AES-256-GCM Encryption**:
   - `(Ciphertext, AuthTag) = AES_GCM_Encrypt(K_aes, IV, plaintext)`
5. **RSA-OAEP Key Wrapping**:
   - `WrappedKey = RSA_OAEP_Encrypt(K_master_pub, K_aes)`
6. **HMAC-SHA-256 Metadata Signature**:
   - `HMAC = HMAC_SHA256(K_hmac, "UUID|PatientID|Filename|Size|SHA256")`
7. **Storage**:
   - Ciphertext saved to `server/storage/encrypted-reports/<random-uuid>.enc` with permissions `0600`.
   - Metadata (`WrappedKey`, `IV`, `AuthTag`, `SHA256`, `HMAC`) saved to MySQL.
   - Plaintext memory is wiped and temporary files safely deleted.

---

## 3. Decryption & Integrity Verification Pipeline (Retrieval)

When an authorized patient or doctor accesses a report:
1. **Authorization Verification**: Server checks that requester is the report owner OR is a doctor with an `active` non-expired permission.
2. **HMAC Metadata Check**: Server recomputes HMAC over DB fields and performs constant-time comparison. If mismatch, alerts tampering.
3. **RSA-OAEP Key Unwrapping**: Server private key unwraps `WrappedKey` in memory to recover `K_aes`.
4. **AES-256-GCM Authenticated Decryption**:
   - Decipher sets `AuthTag`. If ciphertext or tag was altered, `decipher.final()` throws an authentication error. Plaintext release is blocked.
5. **SHA-256 Verification**: Server hashes decrypted plaintext and compares with stored digest via `crypto.timingSafeEqual`.
6. **Streaming**: Plaintext is securely streamed to the client with `X-Content-Type-Options: nosniff`.
