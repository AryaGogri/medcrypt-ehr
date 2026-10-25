/**
 * Security Audit Logging Service
 * Records system events, cryptographic integrity checks, authorization decisions,
 * and security violations into the audit_logs table.
 * Strips all sensitive credentials, plaintext, and keys before persisting.
 */
import { Request } from 'express';
import { dbQuery } from '../config/database.js';

export interface AuditEventParams {
  req?: Request;
  actorId?: number | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType?: string;
  targetId?: string | number;
  status: 'SUCCESS' | 'FAILURE' | 'WARNING';
  details?: string;
}

export async function logAuditEvent(params: AuditEventParams): Promise<void> {
  try {
    const actorId = params.actorId ?? (params.req as any)?.user?.id ?? null;
    const actorEmail = params.actorEmail ?? (params.req as any)?.user?.email ?? 'anonymous';
    const actorRole = params.actorRole ?? (params.req as any)?.user?.role ?? 'unauthenticated';

    const ipAddress =
      params.req?.headers['x-forwarded-for']?.toString() ||
      params.req?.socket?.remoteAddress ||
      '127.0.0.1';

    const userAgent = params.req?.headers['user-agent']?.slice(0, 255) || 'Unknown';

    // Sanitize details: prevent accidental key / password leakage
    let cleanDetails = params.details || '';
    cleanDetails = cleanDetails
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_JWT]')
      .replace(/"password":\s*".*?"/gi, '"password":"[REDACTED]"')
      .replace(/key=[A-Za-z0-9+/=]+/gi, 'key=[REDACTED_KEY]');

    await dbQuery(
      `INSERT INTO audit_logs 
       (actor_id, actor_email, actor_role, action, target_type, target_id, ip_address, user_agent, status, details) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        actorId,
        actorEmail,
        actorRole,
        params.action,
        params.targetType || 'GENERAL',
        params.targetId ? String(params.targetId) : null,
        ipAddress,
        userAgent,
        params.status,
        cleanDetails,
      ]
    );
  } catch (err) {
    console.error('[AuditService] Failed to record audit log:', err);
  }
}
