import React from 'react';
import { ShieldCheck, ShieldAlert, Key, Hash, Lock, CheckCircle2, XCircle, X } from 'lucide-react';
import { MedicalReport, VerificationResult } from '../types/index.ts';

interface Props {
  report: MedicalReport;
  verification: VerificationResult | null;
  onClose: () => void;
}

export const CryptographicProofModal: React.FC<Props> = ({ report, verification, onClose }) => {
  const isVerified = verification?.verified ?? false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}
            >
              {isVerified ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Cryptographic Integrity Verification</h3>
              <p className="text-xs text-slate-500">Mathematical proof of authenticity and confidentiality</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Status Banner */}
          <div
            className={`p-4 rounded-lg border ${
              isVerified
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-3">
              {isVerified ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold text-sm">
                  {isVerified ? 'Authenticity & Integrity Confirmed' : 'Security Alert: Integrity Verification Failed'}
                </p>
                <p className="text-xs mt-1 text-slate-700">
                  {isVerified
                    ? 'All cryptographic checks passed: AES-GCM authentication tag is valid, decrypted plaintext SHA-256 matches expected hash, and HMAC metadata is verified.'
                    : verification?.details?.failure_reason ||
                      verification?.error_message ||
                      'The ciphertext or cryptographic authentication metadata has been altered. Access to plaintext has been blocked by server policy.'}
                </p>
              </div>
            </div>
          </div>

          {/* Cryptographic breakdown */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Cryptographic Audit Details
            </h4>

            {/* SHA-256 Digest */}
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-teal-600" />
                  SHA-256 Plaintext Digest
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                    verification?.details?.sha256_match
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {verification?.details?.sha256_match ? 'MATCH VERIFIED' : 'MISMATCH DETECTED'}
                </span>
              </div>
              <p className="text-xs text-slate-500">Expected (Recorded at Upload):</p>
              <p className="font-mono text-xs text-slate-800 bg-white p-2 rounded border border-slate-200 break-all select-all">
                {report.sha256_hash}
              </p>
              {verification?.details?.computed_sha256 && (
                <>
                  <p className="text-xs text-slate-500">Computed on Decrypted Stream:</p>
                  <p className="font-mono text-xs text-slate-800 bg-white p-2 rounded border border-slate-200 break-all select-all">
                    {verification.details.computed_sha256}
                  </p>
                </>
              )}
            </div>

            {/* AES-256-GCM AEAD Tag */}
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-teal-600" />
                  AES-256-GCM Authenticated Encryption (AEAD)
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                    verification?.details?.gcm_auth_tag_valid
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {verification?.details?.gcm_auth_tag_valid ? 'TAG VALID' : 'TAG FORGERY DETECTED'}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                128-bit MAC tag generated by GCM mode. Any bit alteration in the encrypted ciphertext on disk will cause GCM authentication to fail instantaneously before releasing any plaintext.
              </p>
            </div>

            {/* HMAC-SHA-256 Metadata Authentication */}
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-teal-600" />
                  HMAC-SHA-256 Metadata Authentication
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded ${
                    verification?.details?.hmac_metadata_valid
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {verification?.details?.hmac_metadata_valid ? 'SIGNATURE VALID' : 'CORRUPTED SIGNATURE'}
                </span>
              </div>
              <p className="text-xs text-slate-500">Stored Metadata HMAC:</p>
              <p className="font-mono text-xs text-slate-800 bg-white p-2 rounded border border-slate-200 break-all select-all">
                {report.metadata_hmac}
              </p>
            </div>

            {/* RSA-OAEP Envelope Key Wrapping */}
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/70 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-medium text-slate-700 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                RSA-OAEP-2048 Key Protection
              </div>
              <p>
                The symmetric 256-bit AES file key is wrapped using the server Key Management System (KMS) master public key with Optimal Asymmetric Encryption Padding (OAEP) and SHA-256. Raw AES keys and private keys are never exposed to the client browser.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
