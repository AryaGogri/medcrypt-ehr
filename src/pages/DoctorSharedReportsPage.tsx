import React, { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  ShieldCheck,
  Download,
  Clock,
  User,
  Droplet,
  Send,
  CheckCircle2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { CryptographicProofModal } from '../components/CryptographicProofModal.tsx';
import { MedicalReport, VerificationResult } from '../types/index.ts';

export const DoctorSharedReportsPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Request Access Modal
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestReportId, setRequestReportId] = useState('');
  const [requestReason, setRequestReason] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);

  // Verification & Proof Modal
  const [inspectReport, setInspectReport] = useState<MedicalReport | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [verifyingId, setVerifyingId] = useState<number | null>(null);

  const loadSharedReports = async () => {
    try {
      setLoading(true);
      const res = await apiService.reports.getDoctorShared();
      setReports(res.reports || []);
    } catch (err) {
      console.error('Failed to load shared reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSharedReports();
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

  const handleSendAccessRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestReportId || !requestReason) {
      alert('Report ID and clinical justification are required.');
      return;
    }
    setRequestSubmitting(true);
    try {
      await apiService.sharing.requestAccess({
        report_id: requestReportId,
        reason: requestReason,
      });
      setRequestMessage('Access request submitted to patient. Patient must consent before records become accessible.');
      setRequestReportId('');
      setRequestReason('');
      setShowRequestModal(false);
      setTimeout(() => setRequestMessage(null), 5000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit access request.');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const filteredReports = reports.filter((r) => {
    const s = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(s) ||
      r.patient_name.toLowerCase().includes(s) ||
      r.report_type.toLowerCase().includes(s) ||
      r.original_filename.toLowerCase().includes(s)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shared Patient Medical Records</h1>
          <p className="text-xs text-slate-500 mt-1">
            Clinical documents explicitly delegated to your medical license by patients
          </p>
        </div>
        <button
          onClick={() => setShowRequestModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm self-start sm:self-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Request Record Access</span>
        </button>
      </div>

      {requestMessage && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{requestMessage}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, diagnostic report, or format..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading authorized patient records...</div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No matching patient records found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              If a patient has not yet shared their report, you can submit an access request using the button above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Patient & Record Title</th>
                  <th className="py-3 px-4">Clinical Profile</th>
                  <th className="py-3 px-4">Size & Format</th>
                  <th className="py-3 px-4">Expiration Window</th>
                  <th className="py-3 px-4">SHA-256 Digest</th>
                  <th className="py-3 px-6 text-right">Verification & Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900">{report.title}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="font-semibold text-slate-800">{report.patient_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-indigo-700 font-medium">{report.report_type}</span>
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

                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600">
                      <div>{(report.file_size_bytes / 1024).toFixed(1)} KB</div>
                      <div className="text-[11px] text-slate-400">{report.mime_type}</div>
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
                        <span>{verifyingId === report.id ? 'Checking...' : 'Verify'}</span>
                      </button>

                      <button
                        onClick={() => handleDownload(report)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors shadow-2xs"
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

      {/* Request Access Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Request Access to Medical Record</h3>
              <button onClick={() => setShowRequestModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSendAccessRequest} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Report ID or UUID</label>
                <input
                  type="text"
                  required
                  value={requestReportId}
                  onChange={(e) => setRequestReportId(e.target.value)}
                  placeholder="e.g. 1 or rep-550e8400-e29b-41d4-a716-446655440000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Justification / Reason</label>
                <textarea
                  rows={3}
                  required
                  value={requestReason}
                  onChange={(e) => setRequestReason(e.target.value)}
                  placeholder="e.g. Follow-up consultation on cardiology lab results."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestSubmitting}
                  className="px-4 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  {requestSubmitting ? 'Submitting...' : 'Send Access Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
