import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Upload,
  FileCheck,
  ShieldCheck,
  Lock,
  KeyRound,
  Hash,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  FileText,
  Share2,
} from 'lucide-react';
import { apiService } from '../services/api.ts';

export const UploadReportPage: React.FC = () => {
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [reportType, setReportType] = useState('Laboratory Diagnostics');
  const [description, setDescription] = useState('');

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReport, setSuccessReport] = useState<any | null>(null);
  const [pipelineStep, setPipelineStep] = useState<number>(0);

  // Helper to load sample medical document for quick academic demonstration
  const handleLoadSample = (sampleType: 'blood' | 'cardiac') => {
    if (sampleType === 'blood') {
      setTitle('Complete Blood Count (CBC) with Differential');
      setReportType('Blood Test');
      setDescription('Routine metabolic and complete blood count panel showing hemoglobin 14.2 g/dL and platelets 250,000/mcL.');
      const sampleBlob = new Blob(
        [
          `%PDF-1.4\n%MedCrypt Sample Medical Record\nPATIENT: Alice Vance (DOB: 1992-06-14)\nTEST: Complete Blood Count (CBC)\nHEMOGLOBIN: 14.2 g/dL (Normal: 12.0 - 15.5)\nWBC: 6.8 K/mcL (Normal: 4.5 - 11.0)\nPLATELETS: 250 K/mcL (Normal: 150 - 450)\nSTATUS: Normal\nLAB: St. Jude Health Diagnostics\nDATE: 2026-10-18\n%%EOF`,
        ],
        { type: 'application/pdf' }
      );
      const sampleFile = new File([sampleBlob], 'CBC_Blood_Panel_Alice_Vance.pdf', { type: 'application/pdf' });
      setFile(sampleFile);
    } else {
      setTitle('12-Lead Electrocardiogram (ECG) Analysis');
      setReportType('Cardiology & Imaging');
      setDescription('12-Lead ECG showing normal sinus rhythm at 72 bpm, normal axis, no ischemic ST changes.');
      const sampleBlob = new Blob(
        [
          `%PDF-1.4\n%MedCrypt Sample Medical Record\nPATIENT: Alice Vance\nTEST: 12-Lead Electrocardiogram\nHEART RATE: 72 BPM\nPR INTERVAL: 156 ms\nQRS DURATION: 88 ms\nQT/QTc: 382/418 ms\nINTERPRETATION: Normal Sinus Rhythm\nPHYSICIAN: Dr. Marcus Smith, MD, FACC\n%%EOF`,
        ],
        { type: 'application/pdf' }
      );
      const sampleFile = new File([sampleBlob], 'ECG_Analysis_Alice_Vance.pdf', { type: 'application/pdf' });
      setFile(sampleFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      if (!title) {
        setTitle(selected.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a medical report file to upload.');
      return;
    }

    setError(null);
    setUploading(true);
    setPipelineStep(1);

    try {
      // Simulate stepped feedback for cryptographic visualization
      await new Promise((r) => setTimeout(r, 200));
      setPipelineStep(2); // AES encryption
      await new Promise((r) => setTimeout(r, 200));
      setPipelineStep(3); // RSA wrapping
      await new Promise((r) => setTimeout(r, 200));
      setPipelineStep(4); // Storage & HMAC

      const formData = new FormData();
      formData.append('report_file', file);
      formData.append('title', title);
      formData.append('report_type', reportType);
      formData.append('description', description);

      const res = await apiService.reports.upload(formData);
      setSuccessReport(res.report);
      setPipelineStep(5); // Complete
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed. Check file type and size.');
      setPipelineStep(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upload Medical Report</h1>
        <p className="text-xs text-slate-500 mt-1">
          Files are encrypted on upload using AES-256-GCM. Plaintext is never stored on disk.
        </p>
      </div>

      {/* Quick Demo Pre-Fill Banner */}
      <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-teal-900">Academic Testing Presets:</span>
          <p className="text-[11px] text-teal-700 mt-0.5">
            Quickly load a compliant sample medical PDF to evaluate cryptographic processing without finding your own files.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLoadSample('blood')}
            className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-100 border border-teal-300 rounded-lg transition-colors shadow-2xs"
          >
            Load Sample Blood Test (PDF)
          </button>
          <button
            type="button"
            onClick={() => handleLoadSample('cardiac')}
            className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-100 border border-teal-300 rounded-lg transition-colors shadow-2xs"
          >
            Load Sample ECG (PDF)
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Success State */}
      {successReport ? (
        <div className="bg-white rounded-2xl p-8 border border-emerald-200 shadow-sm space-y-6 text-center animate-in fade-in duration-300">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">Medical Report Successfully Encrypted</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your record was authenticated with AES-256-GCM, its symmetric key wrapped with RSA-OAEP, and stored securely in the private repository.
            </p>
          </div>

          {/* Cryptographic Receipt */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-2 max-w-lg mx-auto text-xs font-mono">
            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>Report Title:</span>
              <span className="text-slate-800 font-sans font-semibold">{successReport.title}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>Original Filename:</span>
              <span className="text-slate-800">{successReport.original_filename}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>Encrypted Size:</span>
              <span className="text-slate-800">{(successReport.file_size_bytes / 1024).toFixed(1)} KB</span>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-slate-500 text-[10px] block">SHA-256 Plaintext Hash:</span>
              <span className="text-slate-900 break-all select-all">{successReport.sha256_hash}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/reports/${successReport.id}`}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Inspect Cryptographic Details</span>
            </Link>
            <Link
              to={`/patient/share?report_id=${successReport.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Share2 className="w-4 h-4 text-teal-600" />
              <span>Share With Doctor</span>
            </Link>
            <button
              onClick={() => {
                setSuccessReport(null);
                setFile(null);
                setTitle('');
                setDescription('');
              }}
              className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              Upload Another Report
            </button>
          </div>
        </div>
      ) : (
        /* Upload Form */
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          {/* File Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Medical Document File</label>
            <div className="border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl p-6 text-center bg-slate-50/50 hover:bg-teal-50/20 transition-colors cursor-pointer relative">
              <input
                type="file"
                required
                accept=".pdf,.png,.jpg,.jpeg,.csv,.txt"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                {file ? (
                  <div>
                    <p className="text-xs font-semibold text-teal-800">{file.name}</p>
                    <p className="text-[11px] text-slate-500">{(file.size / 1024).toFixed(1)} KB · Ready to Encrypt</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Click to select or drag and drop medical document</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Accepted: PDF, PNG, JPG scans, Lab CSV/Text (Magic bytes verified, Max 15MB)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Report Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Annual Echocardiogram Report"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Report Category</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
              >
                <option value="Blood Test">Blood Test & Pathology</option>
                <option value="Cardiology & Imaging">Cardiology & Imaging (ECG/MRI)</option>
                <option value="Laboratory Diagnostics">Laboratory Diagnostics</option>
                <option value="Prescription">Prescription Record</option>
                <option value="Discharge Summary">Discharge Summary</option>
                <option value="Radiology & Scan">Radiology Scan (X-Ray/CT)</option>
                <option value="Clinical Consultation">Clinical Consultation Note</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Description / Notes (Optional)</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Routine examination requested by Dr. Marcus Smith prior to medication adjustment."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
            />
          </div>

          {/* Cryptographic Execution Pipeline Visualizer */}
          {uploading && (
            <div className="p-4 bg-slate-900 text-slate-200 rounded-xl space-y-3 font-mono text-xs">
              <div className="text-teal-400 font-semibold text-[11px] uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 animate-spin" />
                <span>Executing Cryptographic Upload Pipeline...</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className={pipelineStep >= 1 ? 'text-emerald-400' : 'text-slate-500'}>
                  ✓ 1. Validating magic bytes file signature & anti-traversal paths
                </div>
                <div className={pipelineStep >= 2 ? 'text-emerald-400' : 'text-slate-500'}>
                  ✓ 2. Computing pre-encryption SHA-256 digest
                </div>
                <div className={pipelineStep >= 3 ? 'text-emerald-400' : 'text-slate-500'}>
                  ✓ 3. Encrypting with AES-256-GCM (fresh 256-bit key + 96-bit IV)
                </div>
                <div className={pipelineStep >= 4 ? 'text-emerald-400' : 'text-slate-500'}>
                  ✓ 4. Wrapping AES key via RSA-OAEP-2048 master key & generating HMAC
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <Link to="/patient/dashboard" className="text-xs text-slate-500 hover:text-slate-800">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={uploading || !file}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 rounded-lg transition-colors shadow-sm flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{uploading ? 'Encrypting & Storing...' : 'Encrypt & Upload Report'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
