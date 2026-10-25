/**
 * MedCrypt Cryptographic & Security Verification Test Suite
 * Automated tests for AES-256-GCM, RSA-OAEP, SHA-256 hashing, HMAC authentication,
 * and malicious input handling.
 *
 * Run with: node scripts/test_crypto_security.js
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import crypto functions
import { encryptFileWithAesGcm, decryptFileWithAesGcm } from '../server/src/crypto/aesGcm.js';
import { wrapAesKey, unwrapAesKey } from '../server/src/crypto/rsaOaep.js';
import { computeSha256, verifySha256, computeMetadataHmac, verifyMetadataHmac } from '../server/src/crypto/integrity.js';
import { validateFileSignature } from '../server/src/storage/fileStorage.js';
import { ensureKeysExist } from './generate_keys.js';

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName}`);
    failed++;
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('  MedCrypt EHR - Cryptographic & Security Verification Suite');
  console.log('================================================================\n');

  // 0. Ensure RSA keys
  ensureKeysExist();

  // Test 1: Bcrypt Password Hashing
  console.log('Test Group 1: Password Security (bcrypt)');
  const password = 'PatientSecure@9921';
  const hash = await bcrypt.hash(password, 10);
  assert(hash.startsWith('$2b$10$'), 'Bcrypt generates salted Blowfish hash with work factor 10');
  const validPass = await bcrypt.compare(password, hash);
  assert(validPass === true, 'Bcrypt correctly authenticates valid password');
  const invalidPass = await bcrypt.compare('WrongPassword', hash);
  assert(invalidPass === false, 'Bcrypt rejects incorrect password');

  // Test 2: AES-256-GCM Authenticated Encryption & Decryption
  console.log('\nTest Group 2: AES-256-GCM Authenticated Encryption (AEAD)');
  const samplePlaintext = Buffer.from(
    '%PDF-1.4\nMedCrypt Confidential Health Record\nPatient: Alice Vance\nDiagnosis: Normal Cardiac Rhythm'
  );
  const enc = encryptFileWithAesGcm(samplePlaintext);
  assert(enc.ciphertext.length > 0, 'AES-256-GCM produces non-empty ciphertext');
  assert(enc.ivHex.length === 24, 'AES-256-GCM uses 96-bit (12 bytes = 24 hex chars) nonce');
  assert(enc.authTagHex.length === 32, 'AES-256-GCM produces 128-bit (16 bytes = 32 hex chars) authentication tag');

  const decrypted = decryptFileWithAesGcm(enc.ciphertext, enc.aesKey, enc.ivHex, enc.authTagHex);
  assert(decrypted.equals(samplePlaintext), 'AES-256-GCM cleanly recovers original plaintext');

  // Test 3: AES-GCM Tampering Detection (Bit-Flipping on Ciphertext)
  console.log('\nTest Group 3: AES-GCM Ciphertext Tampering & Tag Verification');
  const tamperedCiphertext = Buffer.from(enc.ciphertext);
  tamperedCiphertext[10] = tamperedCiphertext[10] ^ 0xff; // Flip bits
  let bitFlipCaught = false;
  try {
    decryptFileWithAesGcm(tamperedCiphertext, enc.aesKey, enc.ivHex, enc.authTagHex);
  } catch (err) {
    bitFlipCaught = true;
  }
  assert(bitFlipCaught === true, 'AES-GCM throws authentication error on ciphertext bit-flip; plaintext release blocked');

  // Test 4: AES-GCM Forged Authentication Tag Detection
  console.log('\nTest Group 4: AES-GCM Authentication Tag Forgery');
  const forgedTag = '00000000000000000000000000000000';
  let tagForgeryCaught = false;
  try {
    decryptFileWithAesGcm(enc.ciphertext, enc.aesKey, enc.ivHex, forgedTag);
  } catch (err) {
    tagForgeryCaught = true;
  }
  assert(tagForgeryCaught === true, 'AES-GCM rejects forged authentication tag');

  // Test 5: RSA-OAEP-2048 Envelope Key Wrapping
  console.log('\nTest Group 5: RSA-OAEP-2048 Key Protection (Envelope Encryption)');
  const wrappedKey = wrapAesKey(enc.aesKey);
  assert(typeof wrappedKey === 'string' && wrappedKey.length > 100, 'RSA-OAEP successfully wraps 256-bit AES key');
  const unwrappedKey = unwrapAesKey(wrappedKey);
  assert(unwrappedKey.equals(enc.aesKey), 'RSA-OAEP correctly unwraps symmetric key matching original 32 bytes');

  // Test 6: SHA-256 Plaintext Hash & Tamper Detection
  console.log('\nTest Group 6: SHA-256 Integrity Verification');
  const preEncHash = computeSha256(samplePlaintext);
  assert(preEncHash.length === 64, 'SHA-256 produces 64-character hexadecimal digest');
  const hashMatches = verifySha256(decrypted, preEncHash);
  assert(hashMatches === true, 'SHA-256 confirms integrity of decrypted plaintext stream');
  const corruptedBuffer = Buffer.from('Corrupted Patient Data');
  const hashFails = verifySha256(corruptedBuffer, preEncHash);
  assert(hashFails === false, 'SHA-256 detects altered plaintext buffer using constant-time comparison');

  // Test 7: HMAC-SHA-256 Metadata Authentication
  console.log('\nTest Group 7: HMAC-SHA-256 Record Metadata Protection');
  const metadata = {
    uuid: 'rep-test-uuid-001',
    patientId: 1,
    originalFilename: 'ecg_record.pdf',
    fileSizeBytes: 1024,
    sha256Hash: preEncHash,
  };
  const hmac = computeMetadataHmac(metadata);
  assert(hmac.length === 64, 'HMAC-SHA-256 produces 64-character keyed digest');
  const hmacValid = verifyMetadataHmac(metadata, hmac);
  assert(hmacValid === true, 'HMAC-SHA-256 verifies authentic report metadata');
  const tamperedMetadata = { ...metadata, patientId: 999 }; // Impersonation attack
  const hmacCatchesTampering = verifyMetadataHmac(tamperedMetadata, hmac);
  assert(hmacCatchesTampering === false, 'HMAC-SHA-256 detects unauthorized metadata tampering');

  // Test 8: Magic-Bytes File Validation & Malicious Binary Rejection
  console.log('\nTest Group 8: File Upload Sanitization & Magic Bytes');
  const validPdfBuffer = Buffer.from('%PDF-1.4\nTest PDF');
  const pdfCheck = validateFileSignature(validPdfBuffer, 'report.pdf');
  assert(pdfCheck.isValid === true && pdfCheck.mimeType === 'application/pdf', 'Validates authentic PDF header %PDF-');

  const maliciousElf = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x01]); // ELF executable
  const elfCheck = validateFileSignature(maliciousElf, 'virus.pdf');
  assert(elfCheck.isValid === false, 'Rejects disguised ELF executable binary upload');

  const maliciousPe = Buffer.from([0x4d, 0x5a, 0x90, 0x00]); // Windows PE/EXE header
  const peCheck = validateFileSignature(maliciousPe, 'malware.png');
  assert(peCheck.isValid === false, 'Rejects disguised Windows PE binary upload');

  console.log('\n================================================================');
  console.log(`  Tests Completed: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
