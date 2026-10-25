/**
 * SHA-256 Cryptographic Hashing and HMAC-SHA-256 Metadata Authentication Service
 * Provides tamper detection and authenticity proofs using constant-time comparisons.
 */
import crypto from 'crypto';
import { ENV } from '../config/env.js';

/**
 * Computes the SHA-256 hexadecimal digest of a buffer.
 */
export function computeSha256(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Verifies that a buffer matches an expected SHA-256 hash using constant-time comparison.
 */
export function verifySha256(buffer: Buffer, expectedHashHex: string): boolean {
  const actualHashHex = computeSha256(buffer);
  
  const actualBuffer = Buffer.from(actualHashHex, 'hex');
  const expectedBuffer = Buffer.from(expectedHashHex, 'hex');

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

/**
 * Generates canonical string representation of report metadata for HMAC calculation.
 */
function canonicalizeMetadata(metadata: {
  uuid: string;
  patientId: number | string;
  originalFilename: string;
  fileSizeBytes: number | string;
  sha256Hash: string;
}): string {
  return `UUID:${metadata.uuid}|PID:${metadata.patientId}|FN:${metadata.originalFilename}|SZ:${metadata.fileSizeBytes}|SHA:${metadata.sha256Hash}`;
}

/**
 * Computes HMAC-SHA-256 signature for report metadata.
 */
export function computeMetadataHmac(metadata: {
  uuid: string;
  patientId: number | string;
  originalFilename: string;
  fileSizeBytes: number | string;
  sha256Hash: string;
}): string {
  const canonical = canonicalizeMetadata(metadata);
  return crypto.createHmac('sha256', ENV.HMAC_SECRET).update(canonical).digest('hex');
}

/**
 * Verifies HMAC-SHA-256 signature using constant-time comparison.
 */
export function verifyMetadataHmac(
  metadata: {
    uuid: string;
    patientId: number | string;
    originalFilename: string;
    fileSizeBytes: number | string;
    sha256Hash: string;
  },
  storedHmacHex: string
): boolean {
  const computedHmacHex = computeMetadataHmac(metadata);

  const computedBuffer = Buffer.from(computedHmacHex, 'hex');
  const storedBuffer = Buffer.from(storedHmacHex, 'hex');

  if (computedBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(computedBuffer, storedBuffer);
}
