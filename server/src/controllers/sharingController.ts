import { Request, Response } from 'express';
import crypto from 'crypto';
import { dbQuery } from '../config/database.js';
import { logAuditEvent } from '../services/auditService.js';

export async function shareReportWithDoctor(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'patient') {
      res.status(403).json({ success: false, error: 'Forbidden', message: 'Only patients can share their medical records.' });
      return;
    }

    const { report_id, doctor_id, expires_at, notes } = req.body;

    if (!report_id || !doctor_id) {
      res.status(400).json({ success: false, error: 'Validation Error', message: 'Report ID and Doctor ID are required.' });
      return;
    }

    // 1. Verify report ownership
    const [reports] = await dbQuery('SELECT id, uuid, title, patient_id FROM medical_reports WHERE id = ? OR uuid = ?', [
      report_id,
      report_id,
    ]);

    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];
    if (report.patient_id !== req.user.id) {
      res.status(403).json({ success: false, error: 'Forbidden', message: 'You do not own this medical report.' });
      return;
    }

    // 2. Verify doctor exists and has doctor role
    const [doctors] = await dbQuery('SELECT id, full_name, email, role, is_active FROM users WHERE id = ? AND role = "doctor"', [
      doctor_id,
    ]);

    if (!doctors || doctors.length === 0) {
      res.status(400).json({ success: false, error: 'Invalid Doctor', message: 'Selected doctor is not registered in the system.' });
      return;
    }

    const doctor = doctors[0];
    if (!doctor.is_active) {
      res.status(400).json({ success: false, error: 'Inactive Doctor', message: 'Selected doctor account is currently inactive.' });
      return;
    }

    // 3. Create or update permission
    const permUuid = `perm-${crypto.randomUUID()}`;
    const expirationDate = expires_at ? new Date(expires_at).toISOString() : null;

    // Check existing active permission
    const [existing] = await dbQuery(
      'SELECT id FROM report_permissions WHERE report_id = ? AND doctor_id = ? AND status = "active"',
      [report.id, doctor.id]
    );

    if (existing && existing.length > 0) {
      // Update expiration and status
      await dbQuery(
        'UPDATE report_permissions SET expires_at = ?, notes = ?, status = ?, granted_at = NOW() WHERE id = ?',
        [expirationDate, notes || null, 'active', existing[0].id]
      );
    } else {
      await dbQuery(
        `INSERT INTO report_permissions 
         (uuid, report_id, patient_id, doctor_id, notes, status, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [permUuid, report.id, req.user.id, doctor.id, notes || null, 'active', expirationDate]
      );
    }

    await logAuditEvent({
      req,
      action: 'PERMISSION_GRANTED',
      targetType: 'REPORT_PERMISSION',
      targetId: report.uuid,
      status: 'SUCCESS',
      details: `Patient granted report '${report.title}' access to Dr. ${doctor.full_name} (${doctor.email}). Expiry: ${expirationDate || 'Never'}`,
    });

    res.status(200).json({
      success: true,
      message: `Access granted to Dr. ${doctor.full_name}`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function revokeReportPermission(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'patient') {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    const { permission_id } = req.body;

    if (!permission_id) {
      res.status(400).json({ success: false, error: 'Missing permission ID' });
      return;
    }

    const [perms] = await dbQuery(
      `SELECT p.*, r.title as report_title, r.uuid as report_uuid, u.full_name as doctor_name
       FROM report_permissions p
       JOIN medical_reports r ON p.report_id = r.id
       JOIN users u ON p.doctor_id = u.id
       WHERE p.id = ? OR p.uuid = ?`,
      [permission_id, permission_id]
    );

    if (!perms || perms.length === 0) {
      res.status(404).json({ success: false, error: 'Permission record not found' });
      return;
    }

    const perm = perms[0];
    if (perm.patient_id !== req.user.id) {
      res.status(403).json({ success: false, error: 'Forbidden', message: 'You cannot revoke permissions for reports you do not own.' });
      return;
    }

    // Set revoked
    await dbQuery(
      'UPDATE report_permissions SET status = "revoked", revoked_at = NOW() WHERE id = ?',
      [perm.id]
    );

    await logAuditEvent({
      req,
      action: 'PERMISSION_REVOKED',
      targetType: 'REPORT_PERMISSION',
      targetId: perm.report_uuid,
      status: 'SUCCESS',
      details: `Patient revoked report '${perm.report_title}' access for Dr. ${perm.doctor_name}`,
    });

    res.json({
      success: true,
      message: 'Access revoked successfully. Future access has been blocked.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getRegisteredDoctors(req: Request, res: Response): Promise<void> {
  try {
    const [doctors] = await dbQuery(
      `SELECT u.id, u.uuid, u.full_name, u.email, 
              dp.specialization, dp.license_number, dp.hospital_affiliation, dp.consultation_hours
       FROM users u
       LEFT JOIN doctor_profiles dp ON u.id = dp.user_id
       WHERE u.role = 'doctor' AND u.is_active = 1
       ORDER BY u.full_name ASC`
    );

    res.json({
      success: true,
      doctors: doctors || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function listPatientAccessRequests(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'patient') {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    const [requests] = await dbQuery(
      `SELECT ar.*, u.full_name as doctor_name, u.email as doctor_email,
              dp.specialization, dp.hospital_affiliation,
              r.title as report_title, r.report_type
       FROM access_requests ar
       JOIN users u ON ar.doctor_id = u.id
       LEFT JOIN doctor_profiles dp ON u.id = dp.user_id
       JOIN medical_reports r ON ar.report_id = r.id
       WHERE ar.patient_id = ?
       ORDER BY ar.requested_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      requests: requests || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function requestAccessByDoctor(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'doctor') {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    const { report_id, reason } = req.body;

    if (!report_id || !reason) {
      res.status(400).json({ success: false, error: 'Report ID and Clinical Reason are required.' });
      return;
    }

    const [reports] = await dbQuery('SELECT id, patient_id, title FROM medical_reports WHERE id = ? OR uuid = ?', [
      report_id,
      report_id,
    ]);

    if (!reports || reports.length === 0) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    const report = reports[0];
    const reqUuid = `req-${crypto.randomUUID()}`;

    await dbQuery(
      `INSERT INTO access_requests (uuid, report_id, patient_id, doctor_id, reason, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [reqUuid, report.id, report.patient_id, req.user.id, reason]
    );

    await logAuditEvent({
      req,
      action: 'ACCESS_REQUEST_SUBMITTED',
      targetType: 'ACCESS_REQUEST',
      targetId: reqUuid,
      status: 'SUCCESS',
      details: `Dr. ${req.user.full_name} requested access to report '${report.title}'`,
    });

    res.status(201).json({
      success: true,
      message: 'Access request submitted to patient.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function respondToAccessRequest(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user || req.user.role !== 'patient') {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    const { request_id, decision, expires_at } = req.body; // decision: 'approved' | 'rejected'

    if (!request_id || !['approved', 'rejected'].includes(decision)) {
      res.status(400).json({ success: false, error: 'Invalid request or decision' });
      return;
    }

    const [requests] = await dbQuery('SELECT * FROM access_requests WHERE id = ? OR uuid = ?', [
      request_id,
      request_id,
    ]);

    if (!requests || requests.length === 0) {
      res.status(404).json({ success: false, error: 'Request not found' });
      return;
    }

    const requestItem = requests[0];
    if (requestItem.patient_id !== req.user.id) {
      res.status(403).json({ success: false, error: 'Forbidden' });
      return;
    }

    await dbQuery('UPDATE access_requests SET status = ?, responded_at = NOW() WHERE id = ?', [
      decision,
      requestItem.id,
    ]);

    if (decision === 'approved') {
      const permUuid = `perm-${crypto.randomUUID()}`;
      const expirationDate = expires_at ? new Date(expires_at).toISOString() : null;

      await dbQuery(
        `INSERT INTO report_permissions 
         (uuid, report_id, patient_id, doctor_id, notes, status, expires_at)
         VALUES (?, ?, ?, ?, 'Approved via doctor request', 'active', ?)`,
        [permUuid, requestItem.report_id, req.user.id, requestItem.doctor_id, expirationDate]
      );
    }

    await logAuditEvent({
      req,
      action: decision === 'approved' ? 'ACCESS_REQUEST_APPROVED' : 'ACCESS_REQUEST_REJECTED',
      targetType: 'ACCESS_REQUEST',
      targetId: requestItem.id,
      status: 'SUCCESS',
      details: `Patient ${decision} doctor access request.`,
    });

    res.json({
      success: true,
      message: `Request ${decision} successfully.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}
