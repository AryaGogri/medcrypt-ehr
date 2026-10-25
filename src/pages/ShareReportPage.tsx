import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Share2, Clock, ShieldCheck, Stethoscope, FileText, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { apiService } from '../services/api.ts';
import { MedicalReport } from '../types/index.ts';

export const ShareReportPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialReportId = searchParams.get('report_id') || '';

  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedReportId, setSelectedReportId] = useState(initialReportId);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [expirationPreset, setExpirationPreset] = useState('7d');
  const [customExpiration, setCustomExpiration] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([apiService.reports.getPatientReports(), apiService.sharing.getDoctors()])
      .then(([repRes, docRes]) => {
        setReports(repRes.reports || []);
        setDoctors(docRes.doctors || []);
        if (!selectedReportId && repRes.reports?.length > 0) {
          setSelectedReportId(String(repRes.reports[0].id));
        }
        if (docRes.doctors?.length > 0) {
          setSelectedDoctorId(String(docRes.doctors[0].id));
        }
      })
      .catch((err) => {
        setError('Failed to load patient records or doctor directory.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReportId || !selectedDoctorId) {
      setError('Please select both a medical report and a registered doctor.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      let expiresAt: string | undefined = undefined;

      if (expirationPreset === '24h') {
        expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      } else if (expirationPreset === '7d') {
        expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      } else if (expirationPreset === '30d') {
        expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
      } else if (expirationPreset === 'custom' && customExpiration) {
        expiresAt = new Date(customExpiration).toISOString();
      }

      await apiService.sharing.grant({
        report_id: selectedReportId,
        doctor_id: Number(selectedDoctorId),
        expires_at: expiresAt,
        notes,
      });

      navigate('/patient/permissions?shared=true');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to grant sharing permission.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-16 text-center text-xs text-slate-400">Loading sharing console...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/patient/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Dashboard</span>
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Grant Doctor Access</h1>
        <p className="text-xs text-slate-500 mt-1">
          Delegate time-bounded, revocable cryptographic access to an authorized medical practitioner.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        {/* Step 1: Select Report */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            1. Select Medical Report to Share
          </label>
          {reports.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
              You haven't uploaded any medical reports yet.{' '}
              <Link to="/patient/upload" className="text-teal-600 font-semibold underline">
                Upload one first
              </Link>
              .
            </div>
          ) : (
            <select
              value={selectedReportId}
              onChange={(e) => setSelectedReportId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.report_type}) · {(r.file_size_bytes / 1024).toFixed(1)} KB
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Step 2: Select Doctor */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            2. Select Registered Physician
          </label>
          <div className="space-y-2">
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name} · {d.specialization} ({d.hospital_affiliation})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 3: Access Duration & Expiration */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            3. Access Expiration & Time-Bounding
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            {[
              { id: '24h', label: '24 Hours' },
              { id: '7d', label: '7 Days (Recommended)' },
              { id: '30d', label: '30 Days' },
              { id: 'custom', label: 'Custom Date' },
            ].map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setExpirationPreset(p.id)}
                className={`p-2 rounded-lg text-xs font-medium border text-center transition-colors ${
                  expirationPreset === p.id
                    ? 'bg-teal-50 border-teal-500 text-teal-800 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {expirationPreset === 'custom' && (
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Custom Expiration Date & Time:</label>
              <input
                type="datetime-local"
                required
                value={customExpiration}
                onChange={(e) => setCustomExpiration(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          )}

          <p className="text-[11px] text-slate-400 mt-1">
            Server strictly enforces expiration: subsequent download requests are rejected with HTTP 403 Forbidden.
          </p>
        </div>

        {/* Step 4: Clinical Consultation Note */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            4. Clinical Consultation Note (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Please review ECG rhythm changes ahead of Friday consult."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {/* Notice on Revocation Limitations (From Prompt Sec 7) */}
        <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            Security Notice & Cryptographic Revocation Guarantee:
          </p>
          <p>
            You may revoke access at any time from your Access Management console. Revocation immediately blocks all future access and downloads through this application. (Note: as with all secure document systems, revocation cannot delete copies a physician may have already downloaded locally).
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <Link to="/patient/dashboard" className="text-xs text-slate-500 hover:text-slate-800">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || reports.length === 0}
            className="px-6 py-2.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 rounded-lg transition-colors shadow-sm flex items-center gap-2"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{submitting ? 'Granting Access...' : 'Authorize Doctor Access'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
