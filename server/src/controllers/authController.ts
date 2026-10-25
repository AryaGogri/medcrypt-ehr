import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { ENV } from '../config/env.js';
import { dbQuery } from '../config/database.js';
import { logAuditEvent } from '../services/auditService.js';

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, full_name, role, doctor_profile, patient_profile } = req.body;

    // 1. Input Validation
    if (!email || !password || !full_name) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Email, password, and full name are required.',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Invalid email address format.',
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Password must be at least 8 characters long.',
      });
      return;
    }

    // Role protection: prevent arbitrary self-assignment of admin role!
    let assignedRole: 'patient' | 'doctor' = 'patient';
    if (role === 'doctor') {
      assignedRole = 'doctor';
    } else if (role === 'admin') {
      res.status(403).json({
        success: false,
        error: 'Forbidden Role Assignment',
        message: 'Administrative accounts cannot be registered via public registration.',
      });
      return;
    }

    // Check if email already registered
    const [existing] = await dbQuery('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing && existing.length > 0) {
      res.status(409).json({
        success: false,
        error: 'Conflict',
        message: 'An account with this email address is already registered.',
      });
      return;
    }

    // 2. Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const userUuid = `usr-${crypto.randomUUID()}`;

    // 3. Insert user record
    const [insertResult] = await dbQuery(
      `INSERT INTO users (uuid, email, password_hash, full_name, role, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [userUuid, email.toLowerCase(), passwordHash, full_name, assignedRole]
    );

    const userId = insertResult.insertId;

    // 4. Create role profile
    if (assignedRole === 'patient') {
      await dbQuery(
        `INSERT INTO patient_profiles 
         (user_id, date_of_birth, gender, blood_group, emergency_contact, medical_history_summary, allergies)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          patient_profile?.date_of_birth || null,
          patient_profile?.gender || null,
          patient_profile?.blood_group || null,
          patient_profile?.emergency_contact || null,
          patient_profile?.medical_history_summary || null,
          patient_profile?.allergies || null,
        ]
      );
    } else if (assignedRole === 'doctor') {
      await dbQuery(
        `INSERT INTO doctor_profiles 
         (user_id, specialization, license_number, hospital_affiliation, contact_phone, consultation_hours)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          doctor_profile?.specialization || 'General Medicine',
          doctor_profile?.license_number || `MED-LIC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          doctor_profile?.hospital_affiliation || 'Independent Practice',
          doctor_profile?.contact_phone || null,
          doctor_profile?.consultation_hours || 'Mon-Fri 09:00-17:00',
        ]
      );
    }

    // 5. Generate JWT token
    const token = jwt.sign(
      {
        id: userId,
        uuid: userUuid,
        email: email.toLowerCase(),
        role: assignedRole,
      },
      ENV.JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Set cookie
    res.cookie('medcrypt_token', token, {
      httpOnly: true,
      secure: ENV.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 8 * 3600 * 1000,
    });

    await logAuditEvent({
      req,
      actorId: userId,
      actorEmail: email.toLowerCase(),
      actorRole: assignedRole,
      action: 'USER_REGISTERED',
      targetType: 'USER',
      targetId: userId,
      status: 'SUCCESS',
      details: `New ${assignedRole} account created: ${email.toLowerCase()}`,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: userId,
        uuid: userUuid,
        email: email.toLowerCase(),
        full_name,
        role: assignedRole,
      },
    });
  } catch (err: any) {
    console.error('[AuthController.register] Error:', err);
    res.status(500).json({
      success: false,
      error: 'Registration Failed',
      message: 'An unexpected internal error occurred during registration.',
    });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Both email and password are required.',
      });
      return;
    }

    // Lookup user
    const [rows] = await dbQuery(
      `SELECT id, uuid, email, password_hash, full_name, role, is_active, failed_login_attempts, locked_until 
       FROM users WHERE email = ?`,
      [email.toLowerCase()]
    );

    // Dummy hash for constant-time comparison when email not found (prevents timing oracle)
    const DUMMY_HASH = '$2b$10$abcdefghijklmnopqrstuvwxyzeDUMMYHASHFORSAFETY000000000000';

    if (!rows || rows.length === 0) {
      await bcrypt.compare(password, DUMMY_HASH);
      await logAuditEvent({
        req,
        action: 'FAILED_LOGIN_UNKNOWN_EMAIL',
        targetType: 'AUTH',
        targetId: email.toLowerCase(),
        status: 'WARNING',
        details: 'Attempted login with unregistered email address.',
      });

      res.status(401).json({
        success: false,
        error: 'Authentication Failed',
        message: 'Invalid email or password.',
      });
      return;
    }

    const user = rows[0];

    // Check account lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const waitMinutes = Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / (60 * 1000));
      await logAuditEvent({
        req,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'LOGIN_ATTEMPT_ON_LOCKED_ACCOUNT',
        targetType: 'AUTH',
        targetId: user.id,
        status: 'WARNING',
        details: `Login blocked. Account locked until ${user.locked_until}`,
      });

      res.status(423).json({
        success: false,
        error: 'Account Locked',
        message: `Account is temporarily locked due to repeated failed login attempts. Please try again in ${waitMinutes} minute(s).`,
      });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({
        success: false,
        error: 'Account Deactivated',
        message: 'This account has been deactivated. Please contact an administrator.',
      });
      return;
    }

    // Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      const newAttempts = (user.failed_login_attempts || 0) + 1;
      let lockUntil: string | null = null;

      if (newAttempts >= 5) {
        // Lock for 15 minutes
        lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        await dbQuery(
          'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
          [newAttempts, lockUntil, user.id]
        );

        await logAuditEvent({
          req,
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'ACCOUNT_LOCKED',
          targetType: 'AUTH',
          targetId: user.id,
          status: 'WARNING',
          details: `Account locked after 5 failed login attempts. Lock duration: 15 minutes.`,
        });
      } else {
        await dbQuery(
          'UPDATE users SET failed_login_attempts = ? WHERE id = ?',
          [newAttempts, user.id]
        );

        await logAuditEvent({
          req,
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'FAILED_LOGIN_BAD_PASSWORD',
          targetType: 'AUTH',
          targetId: user.id,
          status: 'WARNING',
          details: `Password mismatch. Attempt ${newAttempts}/5 before lockout.`,
        });
      }

      res.status(401).json({
        success: false,
        error: 'Authentication Failed',
        message: 'Invalid email or password.',
      });
      return;
    }

    // Reset failed login attempts on success
    await dbQuery(
      'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?',
      [user.id]
    );

    // Issue JWT
    const token = jwt.sign(
      {
        id: user.id,
        uuid: user.uuid,
        email: user.email,
        role: user.role,
      },
      ENV.JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Set cookie
    res.cookie('medcrypt_token', token, {
      httpOnly: true,
      secure: ENV.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 8 * 3600 * 1000,
    });

    await logAuditEvent({
      req,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'LOGIN_SUCCESS',
      targetType: 'AUTH',
      targetId: user.id,
      status: 'SUCCESS',
      details: `Successful authenticated login for role [${user.role}]`,
    });

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        uuid: user.uuid,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error('[AuthController.login] Error:', err);
    res.status(500).json({
      success: false,
      error: 'Login Error',
      message: 'Internal server error while processing login credentials.',
    });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await logAuditEvent({
      req,
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'LOGOUT',
      targetType: 'AUTH',
      targetId: req.user.id,
      status: 'SUCCESS',
      details: 'User logged out and session ended.',
    });
  }

  res.clearCookie('medcrypt_token');
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const [users] = await dbQuery(
      'SELECT id, uuid, email, full_name, role, is_active, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!users || users.length === 0) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = users[0];
    let profile: any = null;

    if (user.role === 'patient') {
      const [profiles] = await dbQuery(
        'SELECT date_of_birth, gender, blood_group, emergency_contact, medical_history_summary, allergies FROM patient_profiles WHERE user_id = ?',
        [user.id]
      );
      profile = profiles[0] || null;
    } else if (user.role === 'doctor') {
      const [profiles] = await dbQuery(
        'SELECT specialization, license_number, hospital_affiliation, contact_phone, consultation_hours FROM doctor_profiles WHERE user_id = ?',
        [user.id]
      );
      profile = profiles[0] || null;
    }

    res.json({
      success: true,
      user: {
        ...user,
        profile,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { full_name, profile } = req.body;

    if (full_name) {
      await dbQuery('UPDATE users SET full_name = ? WHERE id = ?', [full_name, req.user.id]);
    }

    if (req.user.role === 'patient' && profile) {
      await dbQuery(
        `UPDATE patient_profiles SET 
         date_of_birth = ?, gender = ?, blood_group = ?, emergency_contact = ?, medical_history_summary = ?, allergies = ?
         WHERE user_id = ?`,
        [
          profile.date_of_birth,
          profile.gender,
          profile.blood_group,
          profile.emergency_contact,
          profile.medical_history_summary,
          profile.allergies,
          req.user.id,
        ]
      );
    } else if (req.user.role === 'doctor' && profile) {
      await dbQuery(
        `UPDATE doctor_profiles SET 
         specialization = ?, hospital_affiliation = ?, contact_phone = ?, consultation_hours = ?
         WHERE user_id = ?`,
        [
          profile.specialization,
          profile.hospital_affiliation,
          profile.contact_phone,
          profile.consultation_hours,
          req.user.id,
        ]
      );
    }

    await logAuditEvent({
      req,
      action: 'PROFILE_UPDATED',
      targetType: 'USER_PROFILE',
      targetId: req.user.id,
      status: 'SUCCESS',
      details: 'Profile details updated.',
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}
