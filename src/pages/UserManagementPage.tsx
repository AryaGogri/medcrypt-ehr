import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  UserCheck,
  UserX,
  Shield,
  Stethoscope,
  Heart,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { User } from '../types/index.ts';

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await apiService.admin.getUsers();
      setUsers(res.users || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleActive = async (userId: number, currentActive: number) => {
    try {
      const newStatus = currentActive === 1 ? false : true;
      await apiService.admin.toggleUser(userId, newStatus);
      setStatusMessage(`User account status updated to ${newStatus ? 'Active' : 'Deactivated'}.`);
      await loadUsers();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update user status.');
    }
  };

  const filteredUsers = users.filter((u) => {
    const s = search.toLowerCase();
    return u.full_name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || u.role.toLowerCase().includes(s);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Security Console</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">User Identity & Access Governance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Administer patient, doctor, and operator accounts; monitor authentication locks
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name, email, or role..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Total Registered: <span className="text-slate-900 font-bold tabular-nums">{users.length}</span>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading user registry...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">User & Email</th>
                  <th className="py-3 px-4">Role & Credentials</th>
                  <th className="py-3 px-4">Failed Logins / Lock Status</th>
                  <th className="py-3 px-4">Account State</th>
                  <th className="py-3 px-6 text-right">Administrative Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isLocked = u.locked_until && new Date(u.locked_until) > new Date();

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-slate-900">{u.full_name}</div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">{u.email}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold uppercase rounded ${
                            u.role === 'admin'
                              ? 'bg-slate-900 text-white'
                              : u.role === 'doctor'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-teal-50 text-teal-700'
                          }`}
                        >
                          {u.role === 'admin' && <Shield className="w-3 h-3" />}
                          {u.role === 'doctor' && <Stethoscope className="w-3 h-3" />}
                          {u.role === 'patient' && <Heart className="w-3 h-3" />}
                          <span>{u.role}</span>
                        </span>
                        {u.role === 'doctor' && (u as any).specialization && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{(u as any).specialization}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        {isLocked ? (
                          <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                            LOCKED (until {new Date(u.locked_until!).toLocaleTimeString()})
                          </span>
                        ) : (
                          <div className="text-slate-600 text-[11px]">
                            <span>{u.failed_login_attempts ?? 0} failed / 5 max</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                            u.is_active === 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.is_active === 1 ? 'Active' : 'Deactivated'}
                        </span>
                      </td>

                      <td className="py-3.5 px-6 text-right">
                        {u.role === 'admin' ? (
                          <span className="text-[11px] text-slate-400 italic">Protected Admin</span>
                        ) : (
                          <button
                            onClick={() => handleToggleActive(u.id, u.is_active)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                              u.is_active === 1
                                ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200'
                                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                          >
                            {u.is_active === 1 ? 'Deactivate' : 'Activate Account'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
