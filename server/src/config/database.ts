import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { ENV } from './env.js';

export interface QueryResult {
  insertId?: number;
  affectedRows?: number;
  [key: string]: any;
}

let mysqlPool: mysql.Pool | null = null;
let useEmbedded = false;

// Embedded store for environments without a running MySQL daemon
interface EmbeddedStore {
  users: any[];
  patient_profiles: any[];
  doctor_profiles: any[];
  medical_reports: any[];
  report_permissions: any[];
  audit_logs: any[];
  access_requests: any[];
  auto_ids: Record<string, number>;
}

const EMBEDDED_DB_FILE = path.resolve(process.cwd(), 'server/storage/embedded_db.json');

let embeddedStore: EmbeddedStore = {
  users: [],
  patient_profiles: [],
  doctor_profiles: [],
  medical_reports: [],
  report_permissions: [],
  audit_logs: [],
  access_requests: [],
  auto_ids: {
    users: 1,
    patient_profiles: 1,
    doctor_profiles: 1,
    medical_reports: 1,
    report_permissions: 1,
    audit_logs: 1,
    access_requests: 1,
  },
};

function saveEmbeddedStore() {
  try {
    const dir = path.dirname(EMBEDDED_DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(EMBEDDED_DB_FILE, JSON.stringify(embeddedStore, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Database] Failed to persist embedded store:', err);
  }
}

function loadEmbeddedStore() {
  if (fs.existsSync(EMBEDDED_DB_FILE)) {
    try {
      const data = fs.readFileSync(EMBEDDED_DB_FILE, 'utf-8');
      embeddedStore = JSON.parse(data);
      console.log('[Database] Loaded existing embedded database records from disk.');
      return;
    } catch {
      console.warn('[Database] Corrupt embedded database file, reinitializing...');
    }
  }
  // Initialize with seed data
  seedEmbeddedStore();
}

function seedEmbeddedStore() {
  // Pre-seed demo accounts with bcrypt hashes:
  // alice@patient.medcrypt.local -> Patient@1234
  // dr.smith@cardiology.medcrypt.local -> Doctor@1234
  // dr.patel@neurology.medcrypt.local -> Doctor@1234
  // admin@medcrypt.local -> Admin@1234
  embeddedStore.users = [
    {
      id: 1,
      uuid: 'usr-patient-alice-001',
      email: 'alice@patient.medcrypt.local',
      password_hash: '$2b$10$B3COLGopbDdbDtM8qDYBnebSmyUXpWWuXBMwdGzZpC1UvQgO8QGIa',
      full_name: 'Alice M. Vance',
      role: 'patient',
      is_active: 1,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date('2026-01-10T08:00:00Z').toISOString(),
      updated_at: new Date('2026-01-10T08:00:00Z').toISOString(),
    },
    {
      id: 2,
      uuid: 'usr-doctor-smith-002',
      email: 'dr.smith@cardiology.medcrypt.local',
      password_hash: '$2b$10$uMTP5SF1e41YwzrDlisg/esPkDrCbmeg9Uw5v2W3Fuvi6aqgwuwZO',
      full_name: 'Dr. Marcus Smith, MD, FACC',
      role: 'doctor',
      is_active: 1,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date('2026-01-11T09:00:00Z').toISOString(),
      updated_at: new Date('2026-01-11T09:00:00Z').toISOString(),
    },
    {
      id: 3,
      uuid: 'usr-doctor-patel-003',
      email: 'dr.patel@neurology.medcrypt.local',
      password_hash: '$2b$10$uMTP5SF1e41YwzrDlisg/esPkDrCbmeg9Uw5v2W3Fuvi6aqgwuwZO',
      full_name: 'Dr. Priya Patel, MD, PhD',
      role: 'doctor',
      is_active: 1,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date('2026-01-12T10:00:00Z').toISOString(),
      updated_at: new Date('2026-01-12T10:00:00Z').toISOString(),
    },
    {
      id: 4,
      uuid: 'usr-admin-sys-004',
      email: 'admin@medcrypt.local',
      password_hash: '$2b$10$GvXz1aOTt3ovbOrdaJbRMuDgXHv2eh.MUywQPem2cOVaD2Ah6QO1q',
      full_name: 'Security Administrator',
      role: 'admin',
      is_active: 1,
      failed_login_attempts: 0,
      locked_until: null,
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
      updated_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
  ];

  embeddedStore.patient_profiles = [
    {
      id: 1,
      user_id: 1,
      date_of_birth: '1992-06-14',
      gender: 'Female',
      blood_group: 'O-Positive',
      emergency_contact: 'David Vance (Spouse) +1-555-019-2831',
      medical_history_summary: 'Mild asthma diagnosed 2018, routine cardiac screening required annually.',
      allergies: 'Penicillin, Tree nuts',
      updated_at: new Date().toISOString(),
    },
  ];

  embeddedStore.doctor_profiles = [
    {
      id: 1,
      user_id: 2,
      specialization: 'Cardiology & Electrophysiology',
      license_number: 'MED-LIC-NY-84920',
      hospital_affiliation: 'Metropolitan Health Sciences Hospital',
      contact_phone: '+1-555-014-9921',
      consultation_hours: 'Mon-Thu 09:00 - 15:00 EST',
      updated_at: new Date().toISOString(),
    },
    {
      id: 2,
      user_id: 3,
      specialization: 'Clinical Neurology & Neuroimaging',
      license_number: 'MED-LIC-MA-49102',
      hospital_affiliation: 'St. Jude University Medical Center',
      contact_phone: '+1-555-014-8832',
      consultation_hours: 'Tue-Fri 10:00 - 16:30 EST',
      updated_at: new Date().toISOString(),
    },
  ];

  embeddedStore.audit_logs = [
    {
      id: 1,
      actor_id: 4,
      actor_email: 'admin@medcrypt.local',
      actor_role: 'admin',
      action: 'SYSTEM_INITIALIZED',
      target_type: 'SYSTEM',
      target_id: 'BOOTSTRAP',
      ip_address: '127.0.0.1',
      user_agent: 'MedCrypt-Bootstrap/1.0',
      status: 'SUCCESS',
      details: 'Initial database schema and secure cryptographic services initialized.',
      timestamp: new Date().toISOString(),
    },
  ];

  embeddedStore.auto_ids = {
    users: 5,
    patient_profiles: 2,
    doctor_profiles: 3,
    medical_reports: 1,
    report_permissions: 1,
    audit_logs: 2,
    access_requests: 1,
  };

  saveEmbeddedStore();
  console.log('[Database] Seeded embedded database with default accounts (Alice, Dr. Smith, Dr. Patel, Admin).');
}

export async function initDatabase(): Promise<void> {
  try {
    console.log(`[Database] Attempting connection to MySQL at ${ENV.DB_HOST}:${ENV.DB_PORT}/${ENV.DB_NAME}...`);
    const pool = mysql.createPool({
      host: ENV.DB_HOST,
      port: ENV.DB_PORT,
      user: ENV.DB_USER,
      password: ENV.DB_PASSWORD,
      database: ENV.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 2000,
    });

    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();

    mysqlPool = pool;
    useEmbedded = false;
    console.log('[Database] Successfully connected to live MySQL instance.');
  } catch (err: any) {
    console.warn(`[Database] MySQL not reachable on ${ENV.DB_HOST}:${ENV.DB_PORT} (${err.code || err.message}).`);
    console.log('[Database] Activating high-performance Embedded Relational Engine (Dual-Mode active).');
    useEmbedded = true;
    loadEmbeddedStore();
  }
}

export async function dbQuery<T = any>(sql: string, params: any[] = []): Promise<[T, any]> {
  if (!useEmbedded && mysqlPool) {
    return (await mysqlPool.query(sql, params)) as [T, any];
  }

  // Embedded SQL simulator supporting standard CRUD
  const cleanSql = sql.trim();
  const lower = cleanSql.toLowerCase();

  // 1. SELECT queries
  if (lower.startsWith('select')) {
    const rows = executeEmbeddedSelect(cleanSql, params);
    return [rows as unknown as T, null];
  }

  // 2. INSERT queries
  if (lower.startsWith('insert')) {
    const result = executeEmbeddedInsert(cleanSql, params);
    saveEmbeddedStore();
    return [result as unknown as T, null];
  }

  // 3. UPDATE queries
  if (lower.startsWith('update')) {
    const result = executeEmbeddedUpdate(cleanSql, params);
    saveEmbeddedStore();
    return [result as unknown as T, null];
  }

  // 4. DELETE queries
  if (lower.startsWith('delete')) {
    const result = executeEmbeddedDelete(cleanSql, params);
    saveEmbeddedStore();
    return [result as unknown as T, null];
  }

  return [[] as unknown as T, null];
}

function getTable(name: string): any[] {
  const n = name.trim().toLowerCase();
  if (n in embeddedStore) {
    return (embeddedStore as any)[n];
  }
  return [];
}

function executeEmbeddedSelect(sql: string, params: any[]): any[] {
  // Normalize SQL
  const norm = sql.replace(/\s+/g, ' ');

  // Identify primary table
  const fromMatch = norm.match(/from\s+([a-zA-Z0-9_]+)(?:\s+as\s+([a-zA-Z0-9_]+)|\s+([a-zA-Z0-9_]+))?/i);
  if (!fromMatch) return [];

  const mainTableName = fromMatch[1].toLowerCase();
  let records = [...getTable(mainTableName)];

  // Relational JOIN support for reports, patients, doctors, and permissions
  if (mainTableName === 'report_permissions') {
    records = records.map((rec) => {
      const joined: any = { ...rec };

      joined.permission_id = rec.id;
      joined.permission_uuid = rec.uuid;
      joined.permission_status = rec.status;
      joined.granted_at = rec.granted_at || rec.created_at;

      const rep = embeddedStore.medical_reports.find((r) => r.id === rec.report_id);
      if (rep) {
        joined.report_id = rep.id;
        joined.report_uuid = rep.uuid;
        joined.title = rep.title;
        joined.report_title = rep.title;
        joined.report_type = rep.report_type;
        joined.description = rep.description;
        joined.file_size_bytes = rep.file_size_bytes;
        joined.sha256_hash = rep.sha256_hash;
        joined.mime_type = rep.mime_type;
        joined.original_filename = rep.original_filename;
        joined.storage_filename = rep.storage_filename;
        joined.enc_auth_tag = rep.enc_auth_tag;
        joined.enc_iv = rep.enc_iv;
        joined.enc_wrapped_key = rep.enc_wrapped_key;
        joined.metadata_hmac = rep.metadata_hmac;
        // In doctor shared reports: r.id is requested as the report id
        joined.id = rep.id;
        joined.uuid = rep.uuid;
      }

      const patientId = rec.patient_id || rep?.patient_id;
      if (patientId) {
        const patient = embeddedStore.users.find((u) => u.id === patientId);
        if (patient) {
          joined.patient_name = patient.full_name;
          joined.patient_email = patient.email;
        }
        const patientProf = embeddedStore.patient_profiles.find((p) => p.user_id === patientId);
        if (patientProf) {
          joined.blood_group = patientProf.blood_group;
          joined.gender = patientProf.gender;
          joined.allergies = patientProf.allergies;
        }
      }

      if (rec.doctor_id) {
        const doc = embeddedStore.users.find((u) => u.id === rec.doctor_id);
        if (doc) {
          joined.doctor_name = doc.full_name;
          joined.doctor_email = doc.email;
        }
        const docProf = embeddedStore.doctor_profiles.find((p) => p.user_id === rec.doctor_id);
        if (docProf) {
          joined.specialization = docProf.specialization;
          joined.hospital_affiliation = docProf.hospital_affiliation;
          joined.license_number = docProf.license_number;
          joined.consultation_hours = docProf.consultation_hours;
        }
      }
      return joined;
    });
  } else if (mainTableName === 'users') {
    records = records.map((rec) => {
      const joined: any = { ...rec };
      if (rec.role === 'doctor') {
        const docProf = embeddedStore.doctor_profiles.find((p) => p.user_id === rec.id);
        if (docProf) {
          joined.specialization = docProf.specialization;
          joined.hospital_affiliation = docProf.hospital_affiliation;
          joined.license_number = docProf.license_number;
          joined.consultation_hours = docProf.consultation_hours;
        }
      } else if (rec.role === 'patient') {
        const patProf = embeddedStore.patient_profiles.find((p) => p.user_id === rec.id);
        if (patProf) {
          joined.date_of_birth = patProf.date_of_birth;
          joined.gender = patProf.gender;
          joined.blood_group = patProf.blood_group;
          joined.emergency_contact = patProf.emergency_contact;
          joined.medical_history_summary = patProf.medical_history_summary;
          joined.allergies = patProf.allergies;
        }
      }
      return joined;
    });
  } else if (mainTableName === 'medical_reports') {
    records = records.map((rec) => {
      const joined: any = { ...rec };
      if (rec.patient_id) {
        const patient = embeddedStore.users.find((u) => u.id === rec.patient_id);
        if (patient) {
          joined.patient_name = patient.full_name;
          joined.patient_email = patient.email;
        }
        const patientProf = embeddedStore.patient_profiles.find((p) => p.user_id === rec.patient_id);
        if (patientProf) {
          joined.blood_group = patientProf.blood_group;
          joined.gender = patientProf.gender;
          joined.allergies = patientProf.allergies;
        }
      }
      return joined;
    });
  } else if (mainTableName === 'access_requests') {
    records = records.map((rec) => {
      const joined: any = { ...rec };
      const rep = embeddedStore.medical_reports.find((r) => r.id === rec.report_id);
      if (rep) {
        joined.report_title = rep.title;
        joined.report_type = rep.report_type;
        joined.original_filename = rep.original_filename;
        joined.sha256_hash = rep.sha256_hash;
      }
      const doc = embeddedStore.users.find((u) => u.id === rec.doctor_id);
      if (doc) {
        joined.doctor_name = doc.full_name;
        joined.doctor_email = doc.email;
      }
      const pat = embeddedStore.users.find((u) => u.id === rec.patient_id);
      if (pat) {
        joined.patient_name = pat.full_name;
        joined.patient_email = pat.email;
      }
      return joined;
    });
  }

  // Filter where clause
  if (/where/i.test(norm)) {
    records = applyWhere(records, norm, params);
  }

  // COUNT queries (support GROUP BY)
  if (/count\(\*\)/i.test(norm)) {
    if (/group\s+by\s+report_id/i.test(norm)) {
      const counts: Record<number, number> = {};
      records.forEach((r) => {
        const rid = r.report_id || r.id;
        counts[rid] = (counts[rid] || 0) + 1;
      });
      return Object.entries(counts).map(([rid, count]) => ({
        report_id: Number(rid),
        active_shares: count,
        count,
      }));
    }
    return [{ count: records.length, 'count(*)': records.length, total: records.length }];
  }

  // Sorting
  if (/order\s+by/i.test(norm)) {
    const orderMatch = norm.match(/order\s+by\s+([a-zA-Z0-9_.]+)(?:\s+(asc|desc))?/i);
    if (orderMatch) {
      const field = orderMatch[1].split('.').pop() || 'id';
      const isDesc = (orderMatch[2] || 'asc').toLowerCase() === 'desc';
      records.sort((a, b) => {
        const va = a[field] ?? '';
        const vb = b[field] ?? '';
        if (va < vb) return isDesc ? 1 : -1;
        if (va > vb) return isDesc ? -1 : 1;
        return 0;
      });
    }
  }

  // Limit / Offset
  const limitMatch = norm.match(/limit\s+(\d+)(?:\s+offset\s+(\d+))?/i);
  if (limitMatch) {
    const limit = parseInt(limitMatch[1], 10);
    const offset = limitMatch[2] ? parseInt(limitMatch[2], 10) : 0;
    records = records.slice(offset, offset + limit);
  }

  return records;
}

function applyWhere(records: any[], sql: string, params: any[]): any[] {
  return records.filter((row) => {
    // Combined OR match for id or uuid (e.g. SELECT ... WHERE id = ? OR uuid = ?)
    if (/id\s*=\s*\?\s*or\s*(?:[a-zA-Z0-9_]+\.)?uuid\s*=\s*\?/i.test(sql)) {
      const targetVal = params[0];
      const match =
        row.id === Number(targetVal) ||
        row.uuid === String(targetVal) ||
        row.report_id === Number(targetVal) ||
        row.report_uuid === String(targetVal);
      if (!match) return false;
    }

    if (/\bemail\s*=\s*\?/i.test(sql)) {
      const email = params.find((p) => typeof p === 'string' && p.includes('@'));
      if (email && row.email?.toLowerCase() !== email.toLowerCase()) return false;
    }

    if (/\buser_id\s*=\s*\?/i.test(sql)) {
      const uid = params[0];
      if (row.user_id !== undefined && row.user_id !== Number(uid)) return false;
      if (row.user_id === undefined && row.id !== Number(uid)) return false;
    }

    if (/(?:^|\s|[a-zA-Z0-9_]+\.)patient_id\s*=\s*\?/i.test(sql)) {
      const pid = params[0];
      if (row.patient_id !== Number(pid)) return false;
    }

    if (/(?:^|\s|[a-zA-Z0-9_]+\.)doctor_id\s*=\s*\?/i.test(sql)) {
      const hasReportId = /(?:^|\s|[a-zA-Z0-9_]+\.)report_id\s*=\s*\?/i.test(sql);
      const hasPatientId = /(?:^|\s|[a-zA-Z0-9_]+\.)patient_id\s*=\s*\?/i.test(sql);
      let did = params[0];
      if (hasReportId || hasPatientId) {
        did = params[1];
      }
      if (row.doctor_id !== Number(did)) return false;
    }

    if (/(?:^|\s|[a-zA-Z0-9_]+\.)report_id\s*=\s*\?/i.test(sql)) {
      const rid = params[0];
      const actualRid = row.report_id !== undefined ? row.report_id : row.id;
      if (actualRid !== Number(rid)) return false;
    }

    if (!/id\s*=\s*\?\s*or/i.test(sql) && /(?:^|\s|[a-zA-Z0-9_]+\.)id\s*=\s*\?/i.test(sql)) {
      const idVal = params[0];
      if (row.id !== Number(idVal) && row.uuid !== idVal && row.permission_id !== Number(idVal)) return false;
    }

    if (!/id\s*=\s*\?\s*or/i.test(sql) && /(?:^|\s|[a-zA-Z0-9_]+\.)uuid\s*=\s*\?/i.test(sql)) {
      const uuidVal = params[0];
      if (row.uuid !== uuidVal && row.permission_uuid !== uuidVal) return false;
    }

    // Role filter (both literal and parameterized)
    if (/role\s*=\s*['"]doctor['"]/i.test(sql)) {
      if (row.role !== 'doctor') return false;
    } else if (/role\s*=\s*['"]patient['"]/i.test(sql)) {
      if (row.role !== 'patient') return false;
    } else if (/role\s*=\s*['"]admin['"]/i.test(sql)) {
      if (row.role !== 'admin') return false;
    } else if (sql.includes("role != 'admin'")) {
      if (row.role === 'admin') return false;
    } else if (/role\s*=\s*\?/i.test(sql)) {
      const roleVal = params.find((p) => ['doctor', 'patient', 'admin'].includes(p));
      if (roleVal && row.role !== roleVal) return false;
    }

    // Active status filter (both literal and parameterized)
    if (/is_active\s*=\s*1/i.test(sql)) {
      if (row.is_active !== 1 && row.is_active !== true) return false;
    } else if (/is_active\s*=\s*0/i.test(sql)) {
      if (row.is_active !== 0 && row.is_active !== false) return false;
    } else if (/is_active\s*=\s*\?/i.test(sql)) {
      const activeVal = params[params.length - 1];
      if (row.is_active !== Number(activeVal) && row.is_active !== Boolean(activeVal)) return false;
    }

    // Status filter (both literal and parameterized)
    if (/status\s*=\s*['"]active['"]/i.test(sql)) {
      const stat = row.permission_status || row.status;
      if (stat !== 'active') return false;
    } else if (/status\s*=\s*\?/i.test(sql)) {
      const sVal = params[params.length - 1];
      const stat = row.permission_status || row.status;
      if (stat !== sVal) return false;
    }

    // Expiration check: expires_at > NOW() or (expires_at IS NULL OR expires_at > NOW())
    if (/expires_at\s*>\s*now\(\)/i.test(sql)) {
      if (row.expires_at) {
        const expTime = new Date(row.expires_at).getTime();
        if (expTime <= Date.now()) return false;
      }
    }

    if (/action\s*=\s*\?/i.test(sql)) {
      const actionVal = params.find((p) => typeof p === 'string' && /^[A-Z_]+$/.test(p));
      if (actionVal && row.action !== actionVal) return false;
    }

    return true;
  });
}

function executeEmbeddedInsert(sql: string, params: any[]): QueryResult {
  const norm = sql.replace(/\s+/g, ' ');
  const match = norm.match(/insert\s+into\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*values\s*\(([^)]+)\)/i);
  if (!match) return { affectedRows: 0 };

  const table = match[1].toLowerCase();
  const cols = match[2].split(',').map((c) => c.trim().replace(/[`"']/g, ''));
  const valsClause = match[3];

  // Parse comma-separated value expressions respecting quoted strings
  const valTokens: string[] = [];
  let currentToken = '';
  let inQuote = false;
  let quoteChar = '';
  for (let i = 0; i < valsClause.length; i++) {
    const ch = valsClause[i];
    if ((ch === "'" || ch === '"') && (i === 0 || valsClause[i - 1] !== '\\')) {
      if (inQuote && ch === quoteChar) {
        inQuote = false;
      } else if (!inQuote) {
        inQuote = true;
        quoteChar = ch;
      }
      currentToken += ch;
    } else if (ch === ',' && !inQuote) {
      valTokens.push(currentToken.trim());
      currentToken = '';
    } else {
      currentToken += ch;
    }
  }
  if (currentToken.trim()) {
    valTokens.push(currentToken.trim());
  }

  const tableData = (embeddedStore as any)[table] || [];
  const autoId = embeddedStore.auto_ids[table] || tableData.length + 1;
  embeddedStore.auto_ids[table] = autoId + 1;

  const newRow: any = {
    id: autoId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  let paramIndex = 0;
  cols.forEach((col, i) => {
    const token = valTokens[i] || '?';
    if (token === '?') {
      newRow[col] = params[paramIndex] !== undefined ? params[paramIndex] : null;
      paramIndex++;
    } else if (/^['"].*['"]$/.test(token)) {
      newRow[col] = token.slice(1, -1);
    } else if (token.toLowerCase() === 'null') {
      newRow[col] = null;
    } else if (token.toLowerCase() === 'now()') {
      newRow[col] = new Date().toISOString();
    } else if (/^\d+$/.test(token)) {
      newRow[col] = parseInt(token, 10);
    } else {
      newRow[col] = token;
    }
  });

  tableData.push(newRow);
  (embeddedStore as any)[table] = tableData;

  return { insertId: autoId, affectedRows: 1 };
}

function executeEmbeddedUpdate(sql: string, params: any[]): QueryResult {
  const norm = sql.replace(/\s+/g, ' ');
  const match = norm.match(/update\s+([a-zA-Z0-9_]+)\s+set\s+(.+?)\s+where\s+(.+)/i);
  if (!match) return { affectedRows: 0 };

  const table = match[1].toLowerCase();
  const setClause = match[2];
  const whereClause = match[3];

  const tableData = (embeddedStore as any)[table] || [];
  let affected = 0;

  // Simple parameter-mapped updates
  const setPairs = setClause.split(',').map((p) => p.trim());
  const numSetParams = setPairs.filter((p) => p.includes('?')).length;
  const setParams = params.slice(0, numSetParams);
  const whereParams = params.slice(numSetParams);

  tableData.forEach((row: any) => {
    let matchWhere = true;
    if (whereClause.includes('id = ?')) {
      matchWhere = row.id === Number(whereParams[0]) || row.uuid === whereParams[0];
    } else if (whereClause.includes('uuid = ?')) {
      matchWhere = row.uuid === whereParams[0];
    } else if (whereClause.includes('email = ?')) {
      matchWhere = row.email?.toLowerCase() === String(whereParams[0]).toLowerCase();
    } else if (whereClause.includes('user_id = ?')) {
      matchWhere = row.user_id === Number(whereParams[0]);
    } else if (whereClause.includes('report_id = ?')) {
      matchWhere = row.report_id === Number(whereParams[0]);
    }

    if (matchWhere) {
      let pIdx = 0;
      setPairs.forEach((pair) => {
        const [col, valExpr] = pair.split('=').map((s) => s.trim());
        if (valExpr === '?') {
          row[col] = setParams[pIdx++];
        } else if (valExpr.toLowerCase() === 'now()') {
          row[col] = new Date().toISOString();
        } else if (valExpr.toLowerCase() === 'null') {
          row[col] = null;
        } else if (/^\d+$/.test(valExpr)) {
          row[col] = parseInt(valExpr, 10);
        } else {
          row[col] = valExpr.replace(/['"]/g, '');
        }
      });
      row.updated_at = new Date().toISOString();
      affected++;
    }
  });

  return { affectedRows: affected };
}

function executeEmbeddedDelete(sql: string, params: any[]): QueryResult {
  const norm = sql.replace(/\s+/g, ' ');
  const match = norm.match(/delete\s+from\s+([a-zA-Z0-9_]+)\s+where\s+(.+)/i);
  if (!match) return { affectedRows: 0 };

  const table = match[1].toLowerCase();
  const whereClause = match[2];
  let tableData = (embeddedStore as any)[table] || [];
  const initialLen = tableData.length;

  if (whereClause.includes('id = ?')) {
    tableData = tableData.filter((r: any) => r.id !== Number(params[0]) && r.uuid !== params[0]);
  } else if (whereClause.includes('uuid = ?')) {
    tableData = tableData.filter((r: any) => r.uuid !== params[0]);
  }

  (embeddedStore as any)[table] = tableData;
  return { affectedRows: initialLen - tableData.length };
}

export function isUsingMySQL(): boolean {
  return !useEmbedded && mysqlPool !== null;
}
