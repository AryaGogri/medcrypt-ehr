import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  FileText,
  ShieldCheck,
  Download,
  Clock,
  User,
  Heart,
  Droplet,
  ArrowRight,
  AlertCircle,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiService } from '../services/api.ts';
import { CryptographicProofModal } from '../components/CryptographicProofModal.tsx';
import { MedicalReport, VerificationResult } from '../types/index.ts';

export const DoctorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [inspectReport, setInspectReport] = useState<MedicalReport | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [verifyingId, setVerifyingId] = useState<number | null>(null);

  const loadDoctorData = async () => {
    try {
      setLoading(true);
      const res = await apiService.reports.getDoctorShared();
      setReports(res.reports || []);
    } catch (err) {
      console.error('Failed to load doctor dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctorData();
  }, []);

  const handleVerify = async (report: any) => {
    try {
      setVerifyingId(report.id);
      const res = await apiService.reports.verifyIntegrity(report.id);
      setVerificationResult(res);
      setInspectReport(report);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Verification failed.');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDownload = async (report: any) => {
    try {
      await apiService.reports.download(report.id, report.original_filename);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Download blocked: Cryptographic integrity failure.');
    }
  };

  const doctorProfile = (user?.profile as any) || {};
  const uniquePatients = new Set(reports.map((r) => r.patient_email)).size;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Doctor Clinical Profile Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-sm shrink-0">
            {user?.full_name?.charAt(0) || 'D'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{user?.full_name}</h1>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded">
                Verified Physician
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
              <span>{user?.email}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 font-medium">Specialization: {doctorProfile.specialization || 'Clinical Medicine'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 font-mono">License: {doctorProfile.license_number || 'MED-VERIFIED'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700">{doctorProfile.hospital_affiliation || 'Hospital Practice'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/doctor/shared"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>View All Shared Records</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Accessible Patient Records</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{reports.length}</p>
            <p className="text-[11px] text-teal-700 mt-0.5 font-medium">Authorized by Patients</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Distinct Patients Under Care</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{uniquePatients}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Active consent records</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Integrity Verification</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">Enforced</p>
            <p className="text-[11px] text-emerald-700 mt-0.5 font-medium">Pre-download GCM & Hash check</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Shared Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Patient Records Explicitly Shared With You</h2>
            <p className="text-xs text-slate-500">Access governed by patient permission and expiration limits</p>
          </div>
          <Link to="/doctor/shared" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading authorized patient records...</div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Stethoscope className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No patient records currently shared</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Under MedCrypt zero-trust healthcare privacy, doctors only access records explicitly delegated by registered patients.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Patient & Record Title</th>
                  <th className="py-3 px-4">Patient Profile</th>
                  <th className="py-3 px-4">Access Expiration</th>
                  <th className="py-3 px-4">SHA-256 Digest</th>
                  <th className="py-3 px-6 text-right">Verification & Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.slice(0, 6).map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900">{report.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="font-medium text-slate-800">{report.patient_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-indigo-700">{report.report_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{report.original_filename}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-[11px] text-slate-600 space-y-0.5">
                      <div className="flex items-center gap-1">
                        <Droplet className="w-3 h-3 text-rose-500" />
                        <span>Blood: {report.blood_group || 'N/A'}</span>
                      </div>
                      {report.allergies && (
                        <div className="text-slate-500 truncate max-w-[140px]" title={report.allergies}>
                          Allergies: {report.allergies}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-[11px]">
                      {report.expires_at ? (
                        <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded font-mono">
                          {new Date(report.expires_at).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-slate-500">Indefinite</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-800" title={report.sha256_hash}>
                        {report.sha256_hash.slice(0, 10)}...{report.sha256_hash.slice(-6)}
                      </span>
                    </td>

                    <td className="py-3.5 px-6 text-right space-x-2">
                      <button
                        onClick={() => handleVerify(report)}
                        disabled={verifyingId === report.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>{verifyingId === report.id ? 'Verifying...' : 'Verify'}</span>
                      </button>

                      <button
                        onClick={() => handleDownload(report)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {inspectReport && (
        <CryptographicProofModal
          report={inspectReport}
          verification={verificationResult}
          onClose={() => {
            setInspectReport(null);
            setVerificationResult(null);
          }}
        />
      )}
    </div>
  );
};
