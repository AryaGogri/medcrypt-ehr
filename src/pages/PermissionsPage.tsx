import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Share2,
  Trash2,
  Clock,
  ShieldCheck,
  Stethoscope,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { ReportPermission, MedicalReport } from '../types/index.ts';

export const PermissionsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const justShared = searchParams.get('shared') === 'true';

  const [permissions, setPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionSuccess, setActionSuccess] = useState<string | null>(justShared ? 'Doctor access granted successfully.' : null);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      // Fetch patient reports and collect all their permissions
      const res = await apiService.reports.getPatientReports();
      const allReports: MedicalReport[] = res.reports || [];

      const permsList: any[] = [];
      for (const rep of allReports) {
        const details = await apiService.reports.getDetails(rep.id);
        if (details.sharedWith && details.sharedWith.length > 0) {
          details.sharedWith.forEach((p) => {
            permsList.push({
              ...p,
              reportTitle: rep.title,
              reportType: rep.report_type,
            });
          });
        }
      }
      setPermissions(permsList);
    } catch (err) {
      console.error('Failed to load permissions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
  }, []);

  const handleRevoke = async (permissionId: number | string) => {
    if (!confirm('Are you sure you want to revoke this physician access? All future requests will be immediately blocked.')) {
      return;
    }
    try {
      await apiService.sharing.revoke(permissionId);
      setActionSuccess('Access revoked successfully.');
      await loadPermissions();
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to revoke access.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Doctor Access Permissions</h1>
          <p className="text-xs text-slate-500 mt-1">
            Active and revoked access records for your encrypted electronic medical records
          </p>
        </div>
        <Link
          to="/patient/share"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm self-start sm:self-auto"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Grant New Permission</span>
        </Link>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Permissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading access authorizations...</div>
        ) : permissions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <UserCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No active or past permissions found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You haven't shared any medical reports with doctors yet. All your records remain strictly confidential.
            </p>
            <Link
              to="/patient/share"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors mt-2"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share a Record with Doctor</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Authorized Physician</th>
                  <th className="py-3 px-4">Shared Medical Report</th>
                  <th className="py-3 px-4">Authorization Timeline</th>
                  <th className="py-3 px-4">Permission State</th>
                  <th className="py-3 px-6 text-right">Access Governance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {permissions.map((perm) => {
                  const isExpired = perm.expires_at && new Date(perm.expires_at) < new Date();
                  const effectiveStatus = perm.status === 'revoked' ? 'Revoked' : isExpired ? 'Expired' : 'Active';

                  return (
                    <tr key={perm.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-slate-900">{perm.doctor_name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{perm.specialization}</span>
                          <span aria-hidden="true">·</span>
                          <span>{perm.hospital_affiliation}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{perm.reportTitle}</div>
                        <div className="text-[11px] text-teal-700">{perm.reportType}</div>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-slate-500 space-y-0.5">
                        <div>Granted: {new Date(perm.granted_at).toLocaleDateString()}</div>
                        {perm.expires_at ? (
                          <div className={isExpired ? 'text-rose-600 font-medium' : 'text-amber-700'}>
                            Expires: {new Date(perm.expires_at).toLocaleString()}
                          </div>
                        ) : (
                          <div className="text-slate-400">No expiration (Indefinite)</div>
                        )}
                        {perm.revoked_at && (
                          <div className="text-rose-600 font-medium">
                            Revoked: {new Date(perm.revoked_at).toLocaleDateString()}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                            effectiveStatus === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : effectiveStatus === 'Expired'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {effectiveStatus}
                        </span>
                      </td>

                      <td className="py-3.5 px-6 text-right">
                        {effectiveStatus === 'Active' ? (
                          <button
                            onClick={() => handleRevoke(perm.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Revoke Access</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No Action Needed</span>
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
