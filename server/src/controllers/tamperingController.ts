/**
 * Academic Tampering Demonstration Controller
 * Simulates active adversary tampering on ciphertext, GCM tags, or hash digests in a controlled sandbox.
 * Demonstrates cryptographic failure modes (AES-GCM authentication failure, SHA-256 mismatch, HMAC corruption)
 * and verifies that plaintext release is blocked.
 */
import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { dbQuery } from '../config/database.js';
import { ENV } from '../config/env.js';
import { logAuditEvent } from '../services/auditService.js';

// In-memory or file-backed storage of tampering backups
interface ReportBackup {
  reportId: number;
  originalCiphertext: Buffer;
  originalAuthTag: string;
  originalSha256: string;
  originalHmac: string;
  tamperedType: string;
  tamperedAt: string;
}

const activeBackups = new Map<number, ReportBackup>();

export async function simulateTampering(req: Request, res: Response): Promise<void> {
  try {
    const { report_id, tamper_type } = req.body;
    // tamper_type: 'ciphertext' | 'auth_tag' | 'sha256_hash' | 'metadata_hmac'

    if (!report_id || !tamper_type) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Report ID and tamper type are required.',
      });
      return;
    }

    const [reports] = await dbQuery('SELECT * FROM medical_reports WHERE id = ? OR uuid = ?', [report_id, report_id]);
    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];
    const filePath = path.join(ENV.ENCRYPTED_STORAGE_DIR, path.basename(report.storage_filename));

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ success: false, error: 'Storage file not found' });
      return;
    }

    // 1. Create backup if not already backed up
    if (!activeBackups.has(report.id)) {
      const originalCiphertext = fs.readFileSync(filePath);
      activeBackups.set(report.id, {
        reportId: report.id,
        originalCiphertext,
        originalAuthTag: report.enc_auth_tag,
        originalSha256: report.sha256_hash,
        originalHmac: report.metadata_hmac,
        tamperedType: tamper_type,
        tamperedAt: new Date().toISOString(),
      });
    }

    let explanation = '';

    // 2. Perform requested tampering
    if (tamper_type === 'ciphertext') {
      // Bit-flipping attack on stored ciphertext
      const buffer = fs.readFileSync(filePath);
      if (buffer.length > 32) {
        // Invert bytes at offset 16-24
        for (let i = 16; i < 24 && i < buffer.length; i++) {
          buffer[i] = buffer[i] ^ 0xff;
        }
      } else {
        buffer[0] = buffer[0] ^ 0xff;
      }
      fs.writeFileSync(filePath, buffer);
      explanation = 'Flipped 8 bytes in stored AES-256-GCM ciphertext on disk. When decrypted, AES-GCM tag verification will fail, proving ciphertext integrity.';
    } else if (tamper_type === 'auth_tag') {
      // Corrupt GCM authentication tag
      const corruptedTag = '00000000000000000000000000000000';
      await dbQuery('UPDATE medical_reports SET enc_auth_tag = ? WHERE id = ?', [corruptedTag, report.id]);
      explanation = 'Replaced 128-bit AES-GCM authentication tag with zeros. Decryption will immediately detect MAC forgery and refuse to yield plaintext.';
    } else if (tamper_type === 'sha256_hash') {
      // Modify expected SHA-256 digest in database
      const fakeDigest = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'; // hash of empty string
      await dbQuery('UPDATE medical_reports SET sha256_hash = ? WHERE id = ?', [fakeDigest, report.id]);
      explanation = 'Tampered with expected SHA-256 digest in database record. Verification will flag integrity mismatch between decrypted data and stored hash.';
    } else if (tamper_type === 'metadata_hmac') {
      // Corrupt HMAC signature
      const fakeHmac = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
      await dbQuery('UPDATE medical_reports SET metadata_hmac = ? WHERE id = ?', [fakeHmac, report.id]);
      explanation = 'Corrupted HMAC-SHA-256 metadata signature. System will detect unauthorized modification of record metadata.';
    }

    await logAuditEvent({
      req,
      action: 'ACADEMIC_TAMPERING_SIMULATED',
      targetType: 'MEDICAL_REPORT',
      targetId: report.uuid,
      status: 'WARNING',
      details: `Academic test: Simulated [${tamper_type}] tampering on report '${report.title}'`,
    });

    res.json({
      success: true,
      message: 'Tampering simulation applied successfully.',
      tamper_type,
      explanation,
      is_tampered: true,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function restoreTamperedReport(req: Request, res: Response): Promise<void> {
  try {
    const { report_id } = req.body;

    if (!report_id) {
      res.status(400).json({ success: false, error: 'Report ID is required' });
      return;
    }

    const [reports] = await dbQuery('SELECT * FROM medical_reports WHERE id = ? OR uuid = ?', [report_id, report_id]);
    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];
    const backup = activeBackups.get(report.id);

    if (!backup) {
      res.status(200).json({
        success: true,
        message: 'Report is already in pristine, non-tampered state.',
        is_tampered: false,
      });
      return;
    }

    // 1. Restore ciphertext on disk
    const filePath = path.join(ENV.ENCRYPTED_STORAGE_DIR, path.basename(report.storage_filename));
    fs.writeFileSync(filePath, backup.originalCiphertext);

    // 2. Restore database values
    await dbQuery(
      'UPDATE medical_reports SET enc_auth_tag = ?, sha256_hash = ?, metadata_hmac = ? WHERE id = ?',
      [backup.originalAuthTag, backup.originalSha256, backup.originalHmac, report.id]
    );

    // Remove from active backups
    activeBackups.delete(report.id);

    await logAuditEvent({
      req,
      action: 'TAMPERING_RESTORED',
      targetType: 'MEDICAL_REPORT',
      targetId: report.uuid,
      status: 'SUCCESS',
      details: `Restored report '${report.title}' to authentic cryptographic state from secure backup.`,
    });

    res.json({
      success: true,
      message: 'Report restored to authentic state. Cryptographic integrity restored.',
      is_tampered: false,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getTamperingStatus(req: Request, res: Response): Promise<void> {
  try {
    const { report_id } = req.params;
    const [reports] = await dbQuery('SELECT id, uuid, title FROM medical_reports WHERE id = ? OR uuid = ?', [
      report_id,
      report_id,
    ]);

    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];
    const isTampered = activeBackups.has(report.id);
    const backup = activeBackups.get(report.id);

    res.json({
      success: true,
      is_tampered: isTampered,
      tamper_type: backup?.tamperedType || null,
      tampered_at: backup?.tamperedAt || null,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}
