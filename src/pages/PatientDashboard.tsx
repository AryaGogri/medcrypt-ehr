import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Upload,
  Share2,
  ShieldCheck,
  Clock,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  Heart,
  Droplet,
  Phone,
  FileCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiService } from '../services/api.ts';
import { MedicalReport, AccessRequest } from '../types/index.ts';

export const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportsData, requestsData] = await Promise.all([
        apiService.reports.getPatientReports(),
        apiService.sharing.getRequests(),
      ]);
      setReports(reportsData.reports || []);
      setRequests(requestsData.requests || []);
    } catch (err) {
      console.error('Failed to load patient dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRespondRequest = async (requestId: number | string, decision: 'approved' | 'rejected') => {
    try {
      await apiService.sharing.respondRequest({ request_id: requestId, decision });
      setActionMessage(`Access request successfully ${decision}.`);
      await loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Action failed.');
    }
  };

  const activeSharesCount = reports.reduce((acc, r) => acc + (r.active_shares || 0), 0);
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const patientProfile = (user?.profile as any) || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Patient Welcome Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-xl shadow-sm shrink-0">
            {user?.full_name?.charAt(0) || 'P'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{user?.full_name}</h1>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
                Patient EHR
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
              <span>{user?.email}</span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1 text-slate-700">
                <Droplet className="w-3.5 h-3.5 text-rose-500" /> Blood Group: {patientProfile.blood_group || 'Not specified'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-teal-600" /> Emergency: {patientProfile.emergency_contact || 'None registered'}
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/patient/upload"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload New Report</span>
          </Link>
          <Link
            to="/patient/permissions"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-teal-600" />
            <span>Manage Access</span>
          </Link>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Encrypted Reports Stored</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{reports.length}</p>
            <p className="text-[11px] text-teal-700 mt-0.5">AES-256-GCM Protected</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Doctor Permissions</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{activeSharesCount}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Time-bounded access</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Share2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Doctor Requests</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{pendingRequests.length}</p>
            <p className="text-[11px] text-amber-600 mt-0.5 font-medium">Awaiting patient consent</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Pending Access Requests from Doctors */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>Doctor Access Requests Requiring Patient Consent ({pendingRequests.length})</span>
          </div>

          <div className="space-y-3">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white p-4 rounded-lg border border-amber-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-900">{req.doctor_name || 'Physician'}</span>
                    <span className="text-[11px] text-slate-500">({req.specialization || 'Clinical Doctor'})</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Requested Report: <strong className="text-slate-800">{req.report_title}</strong>
                  </p>
                  <p className="text-xs text-slate-500 italic mt-1">Reason: "{req.reason}"</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRespondRequest(req.id, 'approved')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors"
                  >
                    Grant Access
                  </button>
                  <button
                    onClick={() => handleRespondRequest(req.id, 'rejected')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Medical Reports Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">My Medical Records</h2>
            <p className="text-xs text-slate-500">Encrypted with unique AES-256 keys; verified via SHA-256 and HMAC</p>
          </div>
          <Link
            to="/patient/reports"
            className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
          >
            <span>View All ({reports.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading encrypted medical records...</div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No medical reports uploaded yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Securely upload your first diagnostic report, blood test, prescription, or scan to protect it with AES-256-GCM.
            </p>
            <Link
              to="/patient/upload"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors mt-2"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Medical Report</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Report Title & Type</th>
                  <th className="py-3 px-4">Size & Format</th>
                  <th className="py-3 px-4">SHA-256 Digest</th>
                  <th className="py-3 px-4">Doctor Shares</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.slice(0, 5).map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900">{report.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="text-teal-700 font-medium">{report.report_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(report.created_at).toLocaleDateString()}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600">
                      <div>{(report.file_size_bytes / 1024).toFixed(1)} KB</div>
                      <div className="text-[11px] text-slate-400">{report.mime_type}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                      <span className="bg-slate-100 px-2 py-1 rounded text-slate-800" title={report.sha256_hash}>
                        {report.sha256_hash.slice(0, 12)}...{report.sha256_hash.slice(-6)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {report.active_shares && report.active_shares > 0 ? (
                        <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                          {report.active_shares} Doctor(s) Active
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Private</span>
                      )}
                    </td>

                    <td className="py-3.5 px-6 text-right space-x-2">
                      <Link
                        to={`/reports/${report.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>Inspect & Verify</span>
                      </Link>
                      <Link
                        to={`/patient/share?report_id=${report.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </Link>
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
