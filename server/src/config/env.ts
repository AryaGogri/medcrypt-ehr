import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: parseInt(process.env.DB_PORT || '3306', 10),
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'medcrypt_db',
  JWT_SECRET: process.env.JWT_SECRET || 'medcrypt_jwt_secure_key_change_in_production_32chars!',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  HMAC_SECRET: process.env.HMAC_SECRET || 'medcrypt_hmac_secret_sha256_academic_demo_key_9921',
  KMS_KEYS_DIR: process.env.KMS_KEYS_DIR || path.resolve(process.cwd(), 'server/keys'),
  ENCRYPTED_STORAGE_DIR: path.resolve(process.cwd(), 'server/storage/encrypted-reports'),
};
