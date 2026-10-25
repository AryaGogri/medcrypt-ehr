/**
 * RSA-OAEP Key Wrapping Service (Envelope Encryption)
 * Protects per-file ephemeral AES-256 symmetric keys using RSA-2048 with OAEP padding and SHA-256 hash.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ENV } from '../config/env.js';

const PRIVATE_KEY_PATH = path.join(ENV.KMS_KEYS_DIR, 'master_private.pem');
const PUBLIC_KEY_PATH = path.join(ENV.KMS_KEYS_DIR, 'master_public.pem');

let cachedPublicKey: string | null = null;
let cachedPrivateKey: string | null = null;

function loadPublicKey(): string {
  if (cachedPublicKey) return cachedPublicKey;
  if (!fs.existsSync(PUBLIC_KEY_PATH)) {
    throw new Error(`[KMS] Public key not found at ${PUBLIC_KEY_PATH}. Run scripts/generate_keys.js first.`);
  }
  cachedPublicKey = fs.readFileSync(PUBLIC_KEY_PATH, 'utf-8');
  return cachedPublicKey;
}

function loadPrivateKey(): string {
  if (cachedPrivateKey) return cachedPrivateKey;
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    throw new Error(`[KMS] Private key not found at ${PRIVATE_KEY_PATH}. KMS initialization required.`);
  }
  cachedPrivateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf-8');
  return cachedPrivateKey;
}

/**
 * Wraps (encrypts) a 256-bit AES symmetric key using RSA-OAEP with SHA-256.
 * Returns Base64-encoded wrapped key.
 */
export function wrapAesKey(aesKey: Buffer): string {
  const publicKey = loadPublicKey();
  const wrappedBuffer = crypto.publicEncrypt(
    {
      key: publicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    aesKey
  );
  return wrappedBuffer.toString('base64');
}

/**
 * Unwraps (decrypts) a Base64-encoded wrapped AES key using RSA-OAEP with SHA-256.
 * Returns the raw 32-byte AES key Buffer.
 */
export function unwrapAesKey(wrappedKeyBase64: string): Buffer {
  const privateKey = loadPrivateKey();
  const wrappedBuffer = Buffer.from(wrappedKeyBase64, 'base64');
  return crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    wrappedBuffer
  );
}
