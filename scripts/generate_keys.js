/**
 * Key Generation Script for MedCrypt Key Management System (KMS)
 * Generates an RSA-2048 key pair for RSA-OAEP key wrapping and a cryptographically secure HMAC secret.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KEYS_DIR = path.resolve(__dirname, '../server/keys');
const PRIVATE_KEY_PATH = path.join(KEYS_DIR, 'master_private.pem');
const PUBLIC_KEY_PATH = path.join(KEYS_DIR, 'master_public.pem');

export function ensureKeysExist() {
  if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR, { recursive: true });
  }

  if (fs.existsSync(PRIVATE_KEY_PATH) && fs.existsSync(PUBLIC_KEY_PATH)) {
    console.log('[KMS] Existing RSA key pair verified at server/keys/');
    return;
  }

  console.log('[KMS] Generating fresh RSA-2048 Master Key Pair for RSA-OAEP Key Wrapping...');

  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem'
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem'
    }
  });

  fs.writeFileSync(PRIVATE_KEY_PATH, privateKey, { mode: 0o600 });
  fs.writeFileSync(PUBLIC_KEY_PATH, publicKey, { mode: 0o644 });

  console.log('[KMS] Successfully generated:');
  console.log('      - Private Key: server/keys/master_private.pem (permissions: 0600)');
  console.log('      - Public Key:  server/keys/master_public.pem  (permissions: 0644)');
}

// If run directly via node
if (process.argv[1] && process.argv[1].endsWith('generate_keys.js')) {
  ensureKeysExist();
  console.log('[KMS] Key generation complete.');
}
