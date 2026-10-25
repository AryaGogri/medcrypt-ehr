import { Request, Response } from 'express';
import { dbQuery } from '../config/database.js';
import { logAuditEvent } from '../services/auditService.js';

export async function getDashboardStats(req: Request, res: Response): Promise<void> {
  try {
    // 1. Total users
    const [userCounts] = await dbQuery('SELECT role, COUNT(*) as count FROM users GROUP BY role');
    const rolesMap: Record<string, number> = { patient: 0, doctor: 0, admin: 0 };
    let totalUsers = 0;
    if (userCounts && Array.isArray(userCounts)) {
      userCounts.forEach((r: any) => {
        rolesMap[r.role] = Number(r.count);
        totalUsers += Number(r.count);
      });
    }

    // 2. Total encrypted reports
    const [reportRows] = await dbQuery('SELECT COUNT(*) as total FROM medical_reports');
    const totalReports = reportRows?.[0]?.total || 0;

    // 3. Active sharing permissions
    const [permRows] = await dbQuery(
      `SELECT COUNT(*) as total FROM report_permissions 
       WHERE status = 'active' AND (expires_at IS NULL OR expires_at > NOW())`
    );
    const activeShares = permRows?.[0]?.total || 0;

    // 4. Successful vs failed integrity checks from audit logs
    const [successChecks] = await dbQuery(
      `SELECT COUNT(*) as total FROM audit_logs WHERE action = 'INTEGRITY_CHECK_SUCCESS'`
    );
    const [failedChecks] = await dbQuery(
      `SELECT COUNT(*) as total FROM audit_logs WHERE action IN ('INTEGRITY_CHECK_FAILED', 'DOWNLOAD_BLOCKED_TAMPERED_DATA')`
    );

    // 5. Failed login attempts
    const [failedLogins] = await dbQuery(
      `SELECT COUNT(*) as total FROM audit_logs WHERE action IN ('FAILED_LOGIN_BAD_PASSWORD', 'FAILED_LOGIN_UNKNOWN_EMAIL', 'ACCOUNT_LOCKED')`
    );

    // 6. Recent 10 security logs
    const [recentLogs] = await dbQuery(
      `SELECT id, actor_email, actor_role, action, target_type, target_id, ip_address, status, details, timestamp
       FROM audit_logs 
       ORDER BY timestamp DESC LIMIT 10`
    );

    res.json({
      success: true,
      stats: {
        totalUsers,
        patientCount: rolesMap.patient || 0,
        doctorCount: rolesMap.doctor || 0,
        adminCount: rolesMap.admin || 0,
        totalEncryptedReports: Number(totalReports),
        activeSharingPermissions: Number(activeShares),
        successfulIntegrityChecks: Number(successChecks?.[0]?.total || 0),
        failedIntegrityChecks: Number(failedChecks?.[0]?.total || 0),
        failedLoginAttempts: Number(failedLogins?.[0]?.total || 0),
      },
      recentLogs: recentLogs || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function listAllUsers(req: Request, res: Response): Promise<void> {
  try {
    const [users] = await dbQuery(
      `SELECT u.id, u.uuid, u.email, u.full_name, u.role, u.is_active, u.failed_login_attempts, u.locked_until, u.created_at,
              dp.specialization, dp.license_number, dp.hospital_affiliation,
              pp.blood_group, pp.gender
       FROM users u
       LEFT JOIN doctor_profiles dp ON u.id = dp.user_id
       LEFT JOIN patient_profiles pp ON u.id = pp.user_id
       ORDER BY u.created_at DESC`
    );

    res.json({
      success: true,
      users: users || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function toggleUserActive(req: Request, res: Response): Promise<void> {
  try {
    const { user_id, is_active } = req.body;

    if (!user_id || is_active === undefined) {
      res.status(400).json({ success: false, error: 'User ID and active status required' });
      return;
    }

    // Prevent deactivating own account
    if (req.user && req.user.id === Number(user_id)) {
      res.status(400).json({ success: false, error: 'Cannot deactivate your own active administrative account.' });
      return;
    }

    await dbQuery('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, user_id]);

    await logAuditEvent({
      req,
      action: is_active ? 'USER_ACTIVATED_BY_ADMIN' : 'USER_DEACTIVATED_BY_ADMIN',
      targetType: 'USER',
      targetId: user_id,
      status: 'SUCCESS',
      details: `Administrator changed active status to ${is_active}`,
    });

    res.json({
      success: true,
      message: `User status updated to ${is_active ? 'Active' : 'Deactivated'}`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function listAuditLogs(req: Request, res: Response): Promise<void> {
  try {
    const { status, action, limit = 100 } = req.query;

    let sql = 'SELECT * FROM audit_logs';
    const params: any[] = [];

    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    if (action) {
      sql += status ? ' AND action = ?' : ' WHERE action = ?';
      params.push(action);
    }

    sql += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(Number(limit));

    const [logs] = await dbQuery(sql, params);

    res.json({
      success: true,
      logs: logs || [],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}
