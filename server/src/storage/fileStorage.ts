/**
 * Secure File Storage Service
 * Enforces magic-byte validation, path traversal guards, encrypted persistence on disk,
 * and authenticated decryption with integrity verification.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ENV } from '../config/env.js';
import { encryptFileWithAesGcm, decryptFileWithAesGcm } from '../crypto/aesGcm.js';
import { wrapAesKey, unwrapAesKey } from '../crypto/rsaOaep.js';
import { computeSha256, verifySha256, computeMetadataHmac, verifyMetadataHmac } from '../crypto/integrity.js';

// Max file size: 15MB
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export interface StoredReportPackage {
  storageFilename: string;
  encWrappedKey: string;
  encIv: string;
  encAuthTag: string;
  sha256Hash: string;
  metadataHmac: string;
  fileSizeBytes: number;
  detectedMimeType: string;
}

export interface DecryptedReportResult {
  plaintextBuffer: Buffer;
  mimeType: string;
  originalFilename: string;
  verifiedIntegrity: boolean;
  verifiedHmac: boolean;
  sha256Hash: string;
}

/**
 * Validates file signature (magic bytes) to prevent spoofed extensions or executable uploads.
 */
export function validateFileSignature(buffer: Buffer, originalFilename: string): { isValid: boolean; mimeType: string } {
  if (buffer.length < 4) {
    return { isValid: false, mimeType: 'application/octet-stream' };
  }

  // Check for executable headers (ELF: 0x7F 'E' 'L' 'F', PE/Windows: 'M' 'Z')
  if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return { isValid: false, mimeType: 'application/x-executable' };
  }
  if (buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return { isValid: false, mimeType: 'application/x-dosexec' };
  }

  // PDF signature: %PDF- (0x25 0x50 0x44 0x46)
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return { isValid: true, mimeType: 'application/pdf' };
  }

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { isValid: true, mimeType: 'image/png' };
  }

  // JPEG signature: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { isValid: true, mimeType: 'image/jpeg' };
  }

  // Text/CSV/JSON medical lab data: check for printable ASCII / UTF-8 without control null bytes
  const ext = path.extname(originalFilename).toLowerCase();
  if (['.txt', '.csv', '.json', '.xml', '.hl7'].includes(ext)) {
    const hasNullByte = buffer.slice(0, Math.min(buffer.length, 1024)).includes(0x00);
    if (!hasNullByte) {
      if (ext === '.csv') return { isValid: true, mimeType: 'text/csv' };
      if (ext === '.json') return { isValid: true, mimeType: 'application/json' };
      if (ext === '.xml') return { isValid: true, mimeType: 'application/xml' };
      return { isValid: true, mimeType: 'text/plain' };
    }
  }

  return { isValid: false, mimeType: 'application/octet-stream' };
}

/**
 * Encrypts and securely stores an uploaded report file on disk.
 */
export async function storeEncryptedReport(
  plaintextBuffer: Buffer,
  originalFilename: string,
  patientId: number | string,
  reportUuid: string
): Promise<StoredReportPackage> {
  // Ensure private storage directory exists
  if (!fs.existsSync(ENV.ENCRYPTED_STORAGE_DIR)) {
    fs.mkdirSync(ENV.ENCRYPTED_STORAGE_DIR, { recursive: true });
  }

  // 1. Validate magic bytes and mime type
  const { isValid, mimeType } = validateFileSignature(plaintextBuffer, originalFilename);
  if (!isValid) {
    throw new Error('Unsupported or potentially hazardous file format. Only medical PDFs, PNGs, JPEGs, and lab data are accepted.');
  }

  // 2. Compute pre-encryption SHA-256 digest of original plaintext
  const sha256Hash = computeSha256(plaintextBuffer);

  // 3. Encrypt file using AES-256-GCM
  const { ciphertext, ivHex, authTagHex, aesKey } = encryptFileWithAesGcm(plaintextBuffer);

  // 4. Wrap (protect) the AES key with RSA-OAEP Master Public Key
  const encWrappedKey = wrapAesKey(aesKey);

  // 5. Generate secure randomized storage filename (prevents path traversal)
  const storageFilename = `${crypto.randomUUID()}.enc`;
  const storagePath = path.join(ENV.ENCRYPTED_STORAGE_DIR, storageFilename);

  // 6. Write ONLY ciphertext to permanent storage disk
  fs.writeFileSync(storagePath, ciphertext, { mode: 0o600 });

  // 7. Calculate HMAC-SHA-256 for report metadata
  const metadataHmac = computeMetadataHmac({
    uuid: reportUuid,
    patientId,
    originalFilename,
    fileSizeBytes: plaintextBuffer.length,
    sha256Hash,
  });

  return {
    storageFilename,
    encWrappedKey,
    encIv: ivHex,
    encAuthTag: authTagHex,
    sha256Hash,
    metadataHmac,
    fileSizeBytes: plaintextBuffer.length,
    detectedMimeType: mimeType,
  };
}

/**
 * Retrieves, decrypts, and performs cryptographic verification of a stored medical report.
 */
export async function retrieveAndVerifyReport(reportRow: any): Promise<DecryptedReportResult> {
  // 1. Path traversal guard
  const safeStorageFilename = path.basename(reportRow.storage_filename);
  const filePath = path.join(ENV.ENCRYPTED_STORAGE_DIR, safeStorageFilename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Encrypted report file not found in storage: ${safeStorageFilename}`);
  }

  // 2. Verify Metadata HMAC first
  const isHmacValid = verifyMetadataHmac(
    {
      uuid: reportRow.uuid,
      patientId: reportRow.patient_id,
      originalFilename: reportRow.original_filename,
      fileSizeBytes: reportRow.file_size_bytes,
      sha256Hash: reportRow.sha256_hash,
    },
    reportRow.metadata_hmac
  );

  if (!isHmacValid) {
    throw new Error('HMAC Metadata Authentication Failed: Report record or database hashes have been altered!');
  }

  // 3. Unwrap the AES-256 symmetric key using Server RSA-OAEP Private Key
  const aesKey = unwrapAesKey(reportRow.enc_wrapped_key);

  // 4. Read ciphertext from disk
  const ciphertextBuffer = fs.readFileSync(filePath);

  // 5. Decrypt using AES-256-GCM and verify GCM authentication tag
  // Note: decryptFileWithAesGcm throws DecryptionError if authentication tag fails
  const decryptedPlaintext = decryptFileWithAesGcm(
    ciphertextBuffer,
    aesKey,
    reportRow.enc_iv,
    reportRow.enc_auth_tag
  );

  // 6. Verify SHA-256 integrity against expected pre-encryption digest
  const isSha256Valid = verifySha256(decryptedPlaintext, reportRow.sha256_hash);

  if (!isSha256Valid) {
    throw new Error('SHA-256 Integrity Verification Failed: Decrypted plaintext digest does not match expected cryptographic hash!');
  }

  return {
    plaintextBuffer: decryptedPlaintext,
    mimeType: reportRow.mime_type || 'application/octet-stream',
    originalFilename: reportRow.original_filename,
    verifiedIntegrity: true,
    verifiedHmac: true,
    sha256Hash: reportRow.sha256_hash,
  };
}
