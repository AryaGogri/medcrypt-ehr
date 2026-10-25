import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  KeyRound,
  Hash,
  Download,
  Share2,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiService } from '../services/api.ts';
import { MedicalReport, VerificationResult, ReportPermission } from '../types/index.ts';
import { CryptographicProofModal } from '../components/CryptographicProofModal.tsx';

export const ReportDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [report, setReport] = useState<MedicalReport | null>(null);
  const [sharedWith, setSharedWith] = useState<ReportPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [showProofModal, setShowProofModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadReport = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await apiService.reports.getDetails(id);
      setReport(res.report);
      setSharedWith(res.sharedWith || []);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Access Denied or report not found.');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [id]);

  const handleRunVerification = async () => {
    if (!report) return;
    try {
      setVerifying(true);
      const result = await apiService.reports.verifyIntegrity(report.id);
      setVerificationResult(result);
      setShowProofModal(true);
    } catch (err: any) {
      alert('Verification request failed: ' + err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleDownload = async () => {
    if (!report) return;
    try {
      await apiService.reports.download(report.id, report.original_filename);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Download blocked: Cryptographic integrity failure.');
    }
  };

  const handleRevoke = async (permissionId: number | string) => {
    if (!confirm('Are you sure you want to revoke this doctor’s access? Future downloads will be immediately blocked.')) {
      return;
    }
    try {
      await apiService.sharing.revoke(permissionId);
      setStatusMessage('Doctor access successfully revoked.');
      await loadReport();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to revoke access.');
    }
  };

  if (loading || !report) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs text-slate-400">
        Inspecting encrypted medical record and cryptographic keys...
      </div>
    );
  }

  const isPatientOwner = user?.role === 'patient' && report.patient_id === user.id;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <div>
        <Link
          to={user?.role === 'patient' ? '/patient/reports' : '/doctor/shared'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Records</span>
        </Link>
      </div>

      {statusMessage && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main Report Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-1 rounded">
                {report.report_type}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">ID: {report.uuid}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{report.title}</h1>
            <p className="text-xs text-slate-500 mt-1">
              Patient: <strong className="text-slate-800">{report.patient_name}</strong> ({report.patient_email}) · Created{' '}
              {new Date(report.created_at).toLocaleDateString()}
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleRunVerification}
              disabled={verifying}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-lg transition-colors shadow-2xs"
            >
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>{verifying ? 'Verifying...' : 'Live Integrity Check'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download Plaintext</span>
            </button>

            {isPatientOwner && (
              <Link
                to={`/patient/share?report_id=${report.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm"
              >
                <Share2 className="w-4 h-4" />
                <span>Share with Doctor</span>
              </Link>
            )}

            <Link
              to={`/tampering-lab?report_id=${report.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
              title="Simulate active attacker tampering in sandbox"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>Simulate Tampering</span>
            </Link>
          </div>
        </div>

        {report.description && (
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-slate-700">Clinical Synopsis / Notes:</h4>
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
              {report.description}
            </p>
          </div>
        )}

        {/* Cryptographic Security Credentials Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Cryptographic Integrity Proofs
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Hash className="w-3.5 h-3.5 text-teal-600" />
                <span>SHA-256 Plaintext Hash</span>
              </div>
              <p className="text-[11px] text-slate-500">Calculated before encryption; verified before release</p>
              <p className="font-mono text-xs text-slate-900 bg-white p-2 rounded border border-slate-200 break-all select-all">
                {report.sha256_hash}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <KeyRound className="w-3.5 h-3.5 text-teal-600" />
                <span>HMAC-SHA-256 Metadata Authentication</span>
              </div>
              <p className="text-[11px] text-slate-500">Signatures over critical DB fields; compared timing-safe</p>
              <p className="font-mono text-xs text-slate-900 bg-white p-2 rounded border border-slate-200 break-all select-all">
                {report.metadata_hmac}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Lock className="w-3.5 h-3.5 text-teal-600" />
                <span>AES-256-GCM Storage Target</span>
              </div>
              <p className="text-[11px] text-slate-500">Stored outside public web root; contains only ciphertext</p>
              <p className="font-mono text-xs text-slate-700 bg-white p-2 rounded border border-slate-200 truncate">
                storage/encrypted-reports/{report.storage_filename}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>File Properties</span>
              </div>
              <p className="text-[11px] text-slate-500">Encrypted bytes and MIME format validated via magic bytes</p>
              <div className="bg-white p-2 rounded border border-slate-200 text-xs font-mono text-slate-800 flex justify-between">
                <span>{(report.file_size_bytes / 1024).toFixed(1)} KB</span>
                <span className="text-slate-500">{report.mime_type}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Doctor Permissions Section (Patient Owner view) */}
        {isPatientOwner && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Doctor Access Permissions ({sharedWith.length})
              </h3>
              <Link
                to={`/patient/share?report_id=${report.id}`}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700"
              >
                + Grant Doctor Access
              </Link>
            </div>

            {sharedWith.length === 0 ? (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-lg border border-slate-200 text-center">
                This medical report has not been shared with any doctor yet. It is completely confidential to your account.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40">
                {sharedWith.map((perm) => (
                  <div key={perm.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{perm.doctor_name}</span>
                        <span className="text-[11px] text-slate-500">({perm.specialization})</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                            perm.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {perm.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{perm.hospital_affiliation}</span>
                        <span aria-hidden="true">·</span>
                        <span>Granted: {new Date(perm.granted_at).toLocaleDateString()}</span>
                        {perm.expires_at && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700">Expires: {new Date(perm.expires_at).toLocaleString()}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {perm.status === 'active' && (
                      <button
                        onClick={() => handleRevoke(perm.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors self-start sm:self-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Revoke Access</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Proof Modal */}
      {showProofModal && (
        <CryptographicProofModal
          report={report}
          verification={verificationResult}
          onClose={() => setShowProofModal(false)}
        />
      )}
    </div>
  );
};
