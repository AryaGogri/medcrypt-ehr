/**
 * AES-256-GCM Symmetric Encryption Service
 * Provides authenticated encryption with associated data (AEAD).
 * Guarantees both Confidentiality and Authenticity of the ciphertext.
 */
import crypto from 'crypto';

export interface EncryptedPayload {
  ciphertext: Buffer;
  ivHex: string;          // 96-bit (12 bytes) IV / Nonce
  authTagHex: string;     // 128-bit (16 bytes) GCM Authentication Tag
  aesKey: Buffer;         // 256-bit (32 bytes) symmetric key to be wrapped with RSA-OAEP
}

export class DecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecryptionError';
  }
}

/**
 * Encrypts a plaintext file buffer using AES-256-GCM.
 * Generates an ephemeral 256-bit AES key and a 96-bit IV.
 */
export function encryptFileWithAesGcm(plaintextBuffer: Buffer): EncryptedPayload {
  // 1. Generate fresh 256-bit (32-byte) AES key
  const aesKey = crypto.randomBytes(32);

  // 2. Generate fresh 96-bit (12-byte) IV recommended for GCM mode
  const iv = crypto.randomBytes(12);

  // 3. Initialize cipher
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);

  // 4. Encrypt data
  const ciphertextPart1 = cipher.update(plaintextBuffer);
  const ciphertextPart2 = cipher.final();
  const ciphertext = Buffer.concat([ciphertextPart1, ciphertextPart2]);

  // 5. Retrieve 128-bit authentication tag
  const authTag = cipher.getAuthTag();

  return {
    ciphertext,
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
    aesKey,
  };
}

/**
 * Decrypts an AES-256-GCM encrypted file buffer.
 * Authenticates the ciphertext using the supplied auth tag.
 * Throws DecryptionError if the ciphertext or tag has been tampered with.
 */
export function decryptFileWithAesGcm(
  ciphertextBuffer: Buffer,
  aesKey: Buffer,
  ivHex: string,
  authTagHex: string
): Buffer {
  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    if (iv.length !== 12) {
      throw new DecryptionError('Invalid IV length. AES-GCM requires 96-bit (12-byte) nonce.');
    }

    if (authTag.length !== 16) {
      throw new DecryptionError('Invalid Auth Tag length. AES-GCM requires 128-bit (16-byte) tag.');
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv);
    decipher.setAuthTag(authTag);

    const decryptedPart1 = decipher.update(ciphertextBuffer);
    const decryptedPart2 = decipher.final(); // Throws if auth tag verification fails!

    return Buffer.concat([decryptedPart1, decryptedPart2]);
  } catch (err: any) {
    throw new DecryptionError(
      `AES-GCM Authentication Failed: Ciphertext or authentication tag was modified or corrupted (${err.message}). Plaintext suppressed.`
    );
  }
}
