import { Request, Response } from 'express';
import crypto from 'crypto';
import { dbQuery } from '../config/database.js';
import { storeEncryptedReport, retrieveAndVerifyReport } from '../storage/fileStorage.js';
import { logAuditEvent } from '../services/auditService.js';

export async function uploadReport(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'patient') {
      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Only registered patients can upload medical records.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        error: 'Missing File',
        message: 'Please provide a medical report file to upload.',
      });
      return;
    }

    const { title, report_type, description } = req.body;

    if (!title || !report_type) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Report title and report type are required.',
      });
      return;
    }

    const reportUuid = `rep-${crypto.randomUUID()}`;
    const originalFilename = req.file.originalname;
    const fileBuffer = req.file.buffer;

    // Perform AES-256-GCM + RSA-OAEP + SHA-256 + HMAC-SHA-256 processing
    const stored = await storeEncryptedReport(fileBuffer, originalFilename, req.user.id, reportUuid);

    // Insert record in MySQL
    const [result] = await dbQuery(
      `INSERT INTO medical_reports 
       (uuid, patient_id, title, report_type, description, original_filename, file_size_bytes, mime_type, 
        storage_filename, enc_wrapped_key, enc_iv, enc_auth_tag, sha256_hash, metadata_hmac)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reportUuid,
        req.user.id,
        title,
        report_type,
        description || '',
        originalFilename,
        stored.fileSizeBytes,
        stored.detectedMimeType,
        stored.storageFilename,
        stored.encWrappedKey,
        stored.encIv,
        stored.encAuthTag,
        stored.sha256Hash,
        stored.metadataHmac,
      ]
    );

    const reportId = result.insertId;

    await logAuditEvent({
      req,
      action: 'REPORT_UPLOADED',
      targetType: 'MEDICAL_REPORT',
      targetId: reportUuid,
      status: 'SUCCESS',
      details: `Report '${title}' encrypted with AES-256-GCM, key wrapped with RSA-OAEP, SHA-256: ${stored.sha256Hash.slice(0, 16)}...`,
    });

    res.status(201).json({
      success: true,
      message: 'Medical report encrypted and stored securely.',
      report: {
        id: reportId,
        uuid: reportUuid,
        title,
        report_type,
        original_filename: originalFilename,
        file_size_bytes: stored.fileSizeBytes,
        mime_type: stored.detectedMimeType,
        sha256_hash: stored.sha256Hash,
        metadata_hmac: stored.metadataHmac,
      },
    });
  } catch (err: any) {
    console.error('[ReportController.uploadReport] Error:', err);
    res.status(500).json({
      success: false,
      error: 'Upload Failed',
      message: err.message || 'Error occurred while encrypting and storing file.',
    });
  }
}

export async function listPatientReports(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const [reports] = await dbQuery(
      `SELECT id, uuid, title, report_type, description, original_filename, file_size_bytes, mime_type, 
              sha256_hash, metadata_hmac, created_at, updated_at
       FROM medical_reports 
       WHERE patient_id = ? 
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    // Get active sharing counts for each report
    const [permissions] = await dbQuery(
      `SELECT report_id, COUNT(*) as active_shares 
       FROM report_permissions 
       WHERE patient_id = ? AND status = 'active' AND (expires_at IS NULL OR expires_at > NOW())
       GROUP BY report_id`,
      [req.user.id]
    );

    const shareCountMap: Record<number, number> = {};
    if (permissions && Array.isArray(permissions)) {
      permissions.forEach((p: any) => {
        shareCountMap[p.report_id] = p.active_shares;
      });
    }

    const reportsWithShares = (reports || []).map((r: any) => ({
      ...r,
      active_shares: shareCountMap[r.id] || 0,
    }));

    res.json({
      success: true,
      reports: reportsWithShares,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getReportDetails(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    // Fetch report
    const [reports] = await dbQuery(
      `SELECT r.*, u.full_name as patient_name, u.email as patient_email
       FROM medical_reports r
       JOIN users u ON r.patient_id = u.id
       WHERE r.id = ? OR r.uuid = ?`,
      [id, id]
    );

    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];

    // Check authorization: Must be owner patient OR doctor with active permission OR admin
    let hasAccess = false;
    let permissionInfo: any = null;

    if (req.user.role === 'patient') {
      hasAccess = report.patient_id === req.user.id;
    } else if (req.user.role === 'doctor') {
      const [perms] = await dbQuery(
        `SELECT * FROM report_permissions 
         WHERE report_id = ? AND doctor_id = ? AND status = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())`,
        [report.id, req.user.id]
      );
      if (perms && perms.length > 0) {
        hasAccess = true;
        permissionInfo = perms[0];
      }
    } else if (req.user.role === 'admin') {
      // Admin can see metadata but not download without patient consent
      hasAccess = true;
    }

    if (!hasAccess) {
      await logAuditEvent({
        req,
        action: 'UNAUTHORIZED_REPORT_INSPECTION_ATTEMPT',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'WARNING',
        details: `Access denied to report ${report.uuid}. No active permission found.`,
      });

      res.status(403).json({
        success: false,
        error: 'Access Denied',
        message: 'You do not have active authorized access to this medical record.',
      });
      return;
    }

    // Fetch sharing permissions list (for patient)
    let sharedWith: any[] = [];
    if (req.user.role === 'patient' || req.user.role === 'admin') {
      const [shares] = await dbQuery(
        `SELECT p.id, p.uuid, p.doctor_id, p.notes, p.status, p.granted_at, p.expires_at, p.revoked_at,
                u.full_name as doctor_name, u.email as doctor_email,
                dp.specialization, dp.hospital_affiliation
         FROM report_permissions p
         JOIN users u ON p.doctor_id = u.id
         LEFT JOIN doctor_profiles dp ON u.id = dp.user_id
         WHERE p.report_id = ?
         ORDER BY p.granted_at DESC`,
        [report.id]
      );
      sharedWith = shares || [];
    }

    res.json({
      success: true,
      report: {
        id: report.id,
        uuid: report.uuid,
        patient_id: report.patient_id,
        patient_name: report.patient_name,
        patient_email: report.patient_email,
        title: report.title,
        report_type: report.report_type,
        description: report.description,
        original_filename: report.original_filename,
        file_size_bytes: report.file_size_bytes,
        mime_type: report.mime_type,
        storage_filename: report.storage_filename,
        sha256_hash: report.sha256_hash,
        metadata_hmac: report.metadata_hmac,
        created_at: report.created_at,
        updated_at: report.updated_at,
      },
      permission: permissionInfo,
      sharedWith,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function verifyReportIntegrity(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    // 1. Fetch report row
    const [reports] = await dbQuery(
      `SELECT * FROM medical_reports WHERE id = ? OR uuid = ?`,
      [id, id]
    );

    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];

    // 2. Authorization check
    let authorized = false;
    if (req.user.role === 'patient') {
      authorized = report.patient_id === req.user.id;
    } else if (req.user.role === 'doctor') {
      const [perms] = await dbQuery(
        `SELECT id FROM report_permissions 
         WHERE report_id = ? AND doctor_id = ? AND status = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())`,
        [report.id, req.user.id]
      );
      authorized = perms && perms.length > 0;
    } else if (req.user.role === 'admin') {
      authorized = true;
    }

    if (!authorized) {
      await logAuditEvent({
        req,
        action: 'UNAUTHORIZED_INTEGRITY_CHECK_ATTEMPT',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'WARNING',
        details: 'Unauthorized user attempted cryptographic integrity verification.',
      });

      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'You are not authorized to verify this medical report.',
      });
      return;
    }

    // 3. Perform live cryptographic verification
    try {
      const result = await retrieveAndVerifyReport(report);

      await logAuditEvent({
        req,
        action: 'INTEGRITY_CHECK_SUCCESS',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'SUCCESS',
        details: `Integrity check PASSED. SHA-256 match (${report.sha256_hash.slice(0, 16)}...), GCM Auth Tag valid, HMAC valid.`,
      });

      res.json({
        success: true,
        verified: true,
        status: 'AUTHENTIC_AND_VERIFIED',
        details: {
          sha256_match: true,
          expected_sha256: report.sha256_hash,
          computed_sha256: result.sha256Hash,
          gcm_auth_tag_valid: true,
          hmac_metadata_valid: true,
          file_size_bytes: report.file_size_bytes,
          verified_at: new Date().toISOString(),
        },
      });
    } catch (cryptoErr: any) {
      await logAuditEvent({
        req,
        action: 'INTEGRITY_CHECK_FAILED',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'FAILURE',
        details: `TAMPERING DETECTED on report ${report.uuid}: ${cryptoErr.message}`,
      });

      res.status(200).json({
        success: true,
        verified: false,
        status: 'INTEGRITY_CHECK_FAILED',
        error_message: cryptoErr.message,
        details: {
          sha256_match: false,
          gcm_auth_tag_valid: false,
          hmac_metadata_valid: false,
          expected_sha256: report.sha256_hash,
          failure_reason: cryptoErr.message,
          verified_at: new Date().toISOString(),
        },
      });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function downloadReport(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const [reports] = await dbQuery('SELECT * FROM medical_reports WHERE id = ? OR uuid = ?', [id, id]);
    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];

    // Authorization check
    let authorized = false;
    if (req.user.role === 'patient') {
      authorized = report.patient_id === req.user.id;
    } else if (req.user.role === 'doctor') {
      const [perms] = await dbQuery(
        `SELECT id FROM report_permissions 
         WHERE report_id = ? AND doctor_id = ? AND status = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())`,
        [report.id, req.user.id]
      );
      authorized = perms && perms.length > 0;
    }

    if (!authorized) {
      await logAuditEvent({
        req,
        action: 'UNAUTHORIZED_REPORT_DOWNLOAD_ATTEMPT',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'WARNING',
        details: 'Attempted to download protected report without valid permission.',
      });

      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Unauthorized. You do not possess valid active permission to download this report.',
      });
      return;
    }

    // Retrieve and strictly verify integrity before releasing plaintext!
    try {
      const result = await retrieveAndVerifyReport(report);

      await logAuditEvent({
        req,
        action: 'REPORT_DOWNLOADED_VERIFIED',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'SUCCESS',
        details: `Decrypted and downloaded '${report.original_filename}' after successful cryptographic verification.`,
      });

      // Stream verified file with security headers
      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(result.originalFilename)}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");
      res.send(result.plaintextBuffer);
    } catch (cryptoErr: any) {
      await logAuditEvent({
        req,
        action: 'DOWNLOAD_BLOCKED_TAMPERED_DATA',
        targetType: 'MEDICAL_REPORT',
        targetId: report.uuid,
        status: 'FAILURE',
        details: `Blocked download of tampered report ${report.uuid}. Reason: ${cryptoErr.message}`,
      });

      res.status(409).json({
        success: false,
        error: 'Integrity Violation',
        message: `Security Alert: This file failed cryptographic integrity verification (${cryptoErr.message}). Plaintext release has been blocked.`,
      });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function listDoctorSharedReports(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'doctor') {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    const [reports] = await dbQuery(
      `SELECT r.id, r.uuid, r.title, r.report_type, r.description, r.original_filename, 
              r.file_size_bytes, r.mime_type, r.sha256_hash, r.created_at,
              p.id as permission_id, p.uuid as permission_uuid, p.granted_at, p.expires_at, p.status as permission_status, p.notes,
              u.full_name as patient_name, u.email as patient_email,
              pp.blood_group, pp.gender, pp.allergies
       FROM report_permissions p
       JOIN medical_reports r ON p.report_id = r.id
       JOIN users u ON r.patient_id = u.id
       LEFT JOIN patient_profiles pp ON u.id = pp.user_id
       WHERE p.doctor_id = ? AND p.status = 'active'
       AND (p.expires_at IS NULL OR p.expires_at > NOW())
       ORDER BY p.granted_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      reports: reports || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}
