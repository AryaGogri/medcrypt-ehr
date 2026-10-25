import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Lock,
  Hash,
  KeyRound,
  FileText,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Info,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { MedicalReport, VerificationResult } from '../types/index.ts';
import { CryptographicProofModal } from '../components/CryptographicProofModal.tsx';

export const TamperingLabPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialReportId = searchParams.get('report_id') || '';

  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState(initialReportId);
  const [tamperType, setTamperType] = useState<'ciphertext' | 'auth_tag' | 'sha256_hash' | 'metadata_hmac'>('ciphertext');

  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [tamperingStatus, setTamperingStatus] = useState<any>({ is_tampered: false });
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [showProofModal, setShowProofModal] = useState(false);

  const loadReportsAndStatus = async () => {
    try {
      setLoading(true);
      const res = await apiService.reports.getPatientReports();
      const reps = res.reports || [];
      setReports(reps);

      const activeId = selectedReportId || (reps.length > 0 ? String(reps[0].id) : '');
      if (activeId) {
        setSelectedReportId(activeId);
        const statusRes = await apiService.tampering.getStatus(activeId);
        setTamperingStatus(statusRes);
      }
    } catch (err) {
      console.error('Failed to load lab data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportsAndStatus();
  }, []);

  const handleSelectReport = async (reportId: string) => {
    setSelectedReportId(reportId);
    setVerificationResult(null);
    setExplanation(null);
    try {
      const statusRes = await apiService.tampering.getStatus(reportId);
      setTamperingStatus(statusRes);
    } catch {
      // quiet fallback
    }
  };

  const handleSimulateAttack = async () => {
    if (!selectedReportId) return;
    setSimulating(true);
    setVerificationResult(null);
    try {
      const res = await apiService.tampering.simulate({
        report_id: selectedReportId,
        tamper_type: tamperType,
      });
      setExplanation(res.explanation);
      setTamperingStatus({ is_tampered: true, tamper_type: tamperType });
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to simulate tampering.');
    } finally {
      setSimulating(false);
    }
  };

  const handleRunIntegrityCheck = async () => {
    if (!selectedReportId) return;
    setVerifying(true);
    try {
      const res = await apiService.reports.verifyIntegrity(selectedReportId);
      setVerificationResult(res);
      setShowProofModal(true);
    } catch (err: any) {
      alert('Verification request failed: ' + err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleTestDownload = async () => {
    if (!selectedReportId) return;
    const current = reports.find((r) => String(r.id) === String(selectedReportId));
    const filename = current?.original_filename || 'medical_report.pdf';
    try {
      await apiService.reports.download(selectedReportId, filename);
      alert('Report downloaded successfully.');
    } catch (err: any) {
      alert(
        err.response?.data?.message ||
          'ATTACK BLOCKED: Decryption or integrity verification failed! Server suppressed release of tampered plaintext.'
      );
    }
  };

  const handleRestore = async () => {
    if (!selectedReportId) return;
    setRestoring(true);
    try {
      await apiService.tampering.restore(selectedReportId);
      setTamperingStatus({ is_tampered: false });
      setVerificationResult(null);
      setExplanation('Report restored to original authentic cryptographic state. Backup reloaded.');
    } catch (err: any) {
      alert('Restore failed: ' + err.message);
    } finally {
      setRestoring(false);
    }
  };

  const currentReport = reports.find((r) => String(r.id) === String(selectedReportId));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-md text-xs font-semibold">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
          <span>Interactive Cryptographic Defense Demonstration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Adversary Tampering & Verification Sandbox
        </h1>
        <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
          Simulate real-world adversary attacks on stored AES-256-GCM ciphertexts, authentication tags, and SHA-256 database hashes.
          Observe how the cryptographic pipeline detects forgery and suppresses plaintext release.
        </p>
      </div>

      {/* Main Grid: Control Panel (Left) & Cryptographic Inspection (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Attack Simulation Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
              <span>1. Select Target Record</span>
              {tamperingStatus.is_tampered ? (
                <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  Status: Tampered
                </span>
              ) : (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Status: Authentic
                </span>
              )}
            </h2>

            {reports.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-lg text-xs text-slate-500">
                No reports found in database.{' '}
                <Link to="/patient/upload" className="text-teal-600 font-semibold underline">
                  Upload a sample report
                </Link>{' '}
                to simulate attacks.
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Encrypted Report:</label>
                <select
                  value={selectedReportId}
                  onChange={(e) => handleSelectReport(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.report_type}) · {(r.file_size_bytes / 1024).toFixed(1)} KB
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Attack Vector Selector */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">2. Select Adversary Attack Vector:</label>

              <div className="space-y-2.5">
                {[
                  {
                    id: 'ciphertext',
                    name: 'Bit-Flipping on Ciphertext on Disk',
                    desc: 'Modifies 8 bytes in stored AES-256-GCM ciphertext file. Demonstrates GCM AEAD authentication tag failure.',
                    icon: Lock,
                  },
                  {
                    id: 'auth_tag',
                    name: 'GCM Authentication Tag Forgery',
                    desc: 'Corrupts the 128-bit MAC tag in MySQL. Decryption immediately detects MAC mismatch before plaintext release.',
                    icon: KeyRound,
                  },
                  {
                    id: 'sha256_hash',
                    name: 'Database Hash Modification',
                    desc: 'Alters expected SHA-256 digest in database record. Verification catches mismatch between decrypted data and digest.',
                    icon: Hash,
                  },
                  {
                    id: 'metadata_hmac',
                    name: 'HMAC-SHA-256 Metadata Corruption',
                    desc: 'Modifies HMAC signature over report record. Constant-time check alerts tampering with record metadata.',
                    icon: ShieldAlert,
                  },
                ].map((att) => {
                  const Icon = att.icon;
                  const isSelected = tamperType === att.id;
                  return (
                    <div
                      key={att.id}
                      onClick={() => setTamperType(att.id as any)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-rose-50/60 border-rose-300 shadow-2xs'
                          : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-rose-600' : 'text-slate-500'}`} />
                        <span className={`text-xs font-bold ${isSelected ? 'text-rose-900' : 'text-slate-800'}`}>
                          {att.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed pl-6">{att.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attack Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSimulateAttack}
                disabled={simulating || !selectedReportId}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{simulating ? 'Injecting Attack...' : 'Simulate Tampering'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestore}
                disabled={restoring || !selectedReportId || !tamperingStatus.is_tampered}
                className="py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Authentic State</span>
              </button>
            </div>
          </div>

          {/* Explanation Banner */}
          {explanation && (
            <div className="p-4 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="text-teal-400 font-semibold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                <span>Adversary Simulation Result</span>
              </div>
              <p className="text-slate-300 leading-relaxed font-sans">{explanation}</p>
            </div>
          )}
        </div>

        {/* Right: Verification & Proof Execution */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
              3. Evaluate Cryptographic Verification Defense
            </h2>

            <p className="text-xs text-slate-600 leading-relaxed">
              When a doctor or patient attempts to access or download the medical document, the backend initiates
              controlled decryption and verifies the GCM authentication tag, SHA-256 hash, and metadata HMAC.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleRunIntegrityCheck}
                disabled={verifying || !selectedReportId}
                className="py-3 px-4 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-xl transition-colors shadow-2xs flex flex-col items-center justify-center gap-1"
              >
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <span>Run Cryptographic Verification</span>
                <span className="text-[10px] text-teal-700 font-normal">Executes backend check</span>
              </button>

              <button
                type="button"
                onClick={handleTestDownload}
                disabled={!selectedReportId}
                className="py-3 px-4 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors flex flex-col items-center justify-center gap-1"
              >
                <Lock className="w-5 h-5 text-slate-700" />
                <span>Attempt Document Download</span>
                <span className="text-[10px] text-slate-500 font-normal">Releases plaintext only if valid</span>
              </button>
            </div>

            {/* Live Verification Result Box */}
            {verificationResult && (
              <div
                className={`p-5 rounded-xl border space-y-3 ${
                  verificationResult.verified
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  {verificationResult.verified ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      {verificationResult.verified
                        ? 'AUTHENTIC & UNMODIFIED'
                        : 'SECURITY ALERT: TAMPERING DETECTED!'}
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {verificationResult.verified
                        ? 'Integrity check succeeded: AES-GCM tag is mathematically authentic and plaintext SHA-256 matches expected digest.'
                        : verificationResult.details?.failure_reason ||
                          verificationResult.error_message ||
                          'Decryption or verification failed. Plaintext release blocked to preserve EHR integrity.'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono text-[11px]">
                    Verified: {new Date(verificationResult.details?.verified_at || '').toLocaleTimeString()}
                  </span>
                  <button
                    onClick={() => setShowProofModal(true)}
                    className="font-semibold text-xs underline hover:text-slate-900"
                  >
                    View Mathematical Proof Details →
                  </button>
                </div>
              </div>
            )}

            {/* Security Theory Note (Prompt Sec 5.C & 5.D) */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 space-y-2">
              <p className="font-semibold text-slate-800">Why Plain Hashes Are Not Sufficient:</p>
              <p className="leading-relaxed">
                A plain SHA-256 digest stored alongside modifiable data is vulnerable if an attacker can alter both the file and the hash. MedCrypt defends against this through:
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li><strong>AES-256-GCM AEAD:</strong> Authenticates ciphertext using a 128-bit MAC tag tied to the symmetric key.</li>
                <li><strong>HMAC-SHA-256:</strong> Cryptographically signs metadata with an isolated server master secret.</li>
                <li><strong>Envelope Key Wrapping:</strong> Ephemeral AES keys are wrapped via RSA-OAEP and never exposed to the client.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Proof Modal */}
      {showProofModal && currentReport && (
        <CryptographicProofModal
          report={currentReport}
          verification={verificationResult}
          onClose={() => setShowProofModal(false)}
        />
      )}
    </div>
  );
};
