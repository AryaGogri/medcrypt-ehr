import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  FileText,
  Share2,
  Lock,
  Activity,
  ArrowRight,
  AlertTriangle,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { DashboardStats, AuditLog } from '../types/index.ts';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await apiService.admin.getStats();
      setStats(res.stats);
      setRecentLogs(res.recentLogs || []);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
              Security Operations Center
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-mono">Role: Administrative Auditor</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            System Security & Cryptographic Audit Console
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg shadow-2xs hover:bg-slate-50 transition-colors"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/tampering-lab"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Launch Tampering Lab</span>
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Manage Users</span>
          </Link>
        </div>
      </div>

      {/* 6-Card Security Metric Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Registered Users</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats?.totalUsers ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {stats?.patientCount ?? 0} Patients · {stats?.doctorCount ?? 0} Docs
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Encrypted Reports</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats?.totalEncryptedReports ?? 0}
          </div>
          <div className="text-[11px] text-teal-700 mt-0.5 font-medium">AES-256-GCM + RSA</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Active Permissions</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats?.activeSharingPermissions ?? 0}
          </div>
          <div className="text-[11px] text-indigo-700 mt-0.5 font-medium">Time-bounded tokens</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Verified Checks</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {stats?.successfulIntegrityChecks ?? 0}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">100% SHA-256 Valid</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Tamper Violations</div>
          <div className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">
            {stats?.failedIntegrityChecks ?? 0}
          </div>
          <div className="text-[11px] text-rose-700 mt-0.5 font-medium">Access blocked</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Failed Logins</div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {stats?.failedLoginAttempts ?? 0}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5 font-medium">Lockouts active</div>
        </div>
      </div>

      {/* Security Architecture Notice (Prompt Sec 3.C) */}
      <div className="p-4 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 text-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-white">Cryptographic Role Separation Guarantee</p>
            <p className="text-slate-400 text-[11px] mt-0.5">
              In MedCrypt EHR, administrators govern user access and review security audits, but <strong className="text-slate-200">cannot bypass file encryption</strong> or download patient records without explicit patient consent.
            </p>
          </div>
        </div>
        <Link
          to="/admin/audit-logs"
          className="text-xs font-semibold text-teal-400 hover:text-teal-300 whitespace-nowrap shrink-0 flex items-center gap-1"
        >
          <span>Open Full Audit Trail</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Recent Security Audit Events */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Security Audit Trail</h2>
            <p className="text-xs text-slate-500">Chronological ledger of logins, key actions, integrity checks, and alarms</p>
          </div>
          <Link to="/admin/audit-logs" className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1">
            <span>View All Logs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No recent audit logs available.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Timestamp</th>
                  <th className="py-3 px-4">Action Event</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-6 text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>

                    <td className="py-3 px-4 text-xs font-semibold font-sans text-slate-900 whitespace-nowrap">
                      {log.action}
                    </td>

                    <td className="py-3 px-4 text-[11px] text-slate-600">
                      <div>{log.actor_email || 'anonymous'}</div>
                      <div className="text-[10px] text-slate-400 font-sans uppercase font-medium">{log.actor_role}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold uppercase font-sans rounded ${
                          log.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.status === 'WARNING'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>

                    <td className="py-3 px-6 text-[11px] text-slate-600 font-sans max-w-md truncate" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
