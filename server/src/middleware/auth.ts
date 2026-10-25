/**
 * Authentication and Role-Based Authorization Middleware
 * Verifies JWT tokens and enforces strict server-side access controls.
 */
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { dbQuery } from '../config/database.js';
import { logAuditEvent } from '../services/auditService.js';

export interface AuthUser {
  id: number;
  uuid: string;
  email: string;
  full_name: string;
  role: 'patient' | 'doctor' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Extracts and verifies JWT from Authorization header or cookie.
 */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.medcrypt_token) {
      token = req.cookies.medcrypt_token;
    }

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Authentication Required',
        message: 'No authorization token provided. Please log in.',
      });
      return;
    }

    // Verify token
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;

    // Check user in database
    const [users] = await dbQuery('SELECT id, uuid, email, full_name, role, is_active FROM users WHERE id = ?', [
      decoded.id,
    ]);

    if (!users || users.length === 0) {
      res.status(401).json({
        success: false,
        error: 'Invalid Session',
        message: 'Account associated with token no longer exists.',
      });
      return;
    }

    const user = users[0];
    if (!user.is_active) {
      res.status(403).json({
        success: false,
        error: 'Account Deactivated',
        message: 'This account has been deactivated by an administrator.',
      });
      return;
    }

    req.user = {
      id: user.id,
      uuid: user.uuid,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    };

    next();
  } catch (err: any) {
    res.status(401).json({
      success: false,
      error: 'Invalid or Expired Token',
      message: 'Session expired or token invalid. Please log in again.',
    });
  }
}

/**
 * Enforces role-based permissions on routes.
 */
export function requireRole(allowedRoles: ('patient' | 'doctor' | 'admin')[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication required before checking permissions.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      logAuditEvent({
        req,
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
        targetType: 'API_ENDPOINT',
        targetId: req.originalUrl,
        status: 'WARNING',
        details: `User with role [${req.user.role}] attempted to access route requiring [${allowedRoles.join(', ')}]`,
      });

      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: `Access denied. This action requires one of the following roles: ${allowedRoles.join(', ')}.`,
      });
      return;
    }

    next();
  };
}
