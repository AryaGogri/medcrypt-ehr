import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Search,
  Filter,
  ShieldCheck,
  Share2,
  Download,
  AlertTriangle,
  Upload,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { apiService } from '../services/api.ts';
import { MedicalReport, VerificationResult } from '../types/index.ts';
import { CryptographicProofModal } from '../components/CryptographicProofModal.tsx';

export const ReportsListPage: React.FC = () => {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [inspectReport, setInspectReport] = useState<MedicalReport | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [verifyingId, setVerifyingId] = useState<number | null>(null);

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await apiService.reports.getPatientReports();
      setReports(res.reports || []);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleVerify = async (report: MedicalReport) => {
    try {
      setVerifyingId(report.id);
      const result = await apiService.reports.verifyIntegrity(report.id);
      setVerificationResult(result);
      setInspectReport(report);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Verification check failed.');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDownload = async (report: MedicalReport) => {
    try {
      await apiService.reports.download(report.id, report.original_filename);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Download blocked: File integrity failure.');
    }
  };

  // Filtering
  const filteredReports = reports.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.report_type.toLowerCase().includes(search.toLowerCase()) ||
      r.original_filename.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === 'all' ||
      r.report_type.toLowerCase().includes(categoryFilter.toLowerCase());

    return matchesSearch && matchesCategory;
  });

  const categories = ['all', 'Blood Test', 'Cardiology', 'Laboratory', 'Prescription'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medical Reports & Health Records</h1>
          <p className="text-xs text-slate-500 mt-1">
            Individually encrypted records stored in private local repository
          </p>
        </div>
        <Link
          to="/patient/upload"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm self-start sm:self-auto"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Record</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, test type, or filename..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
          />
        </div>

        {/* Category Filter segmented tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'All Records' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading encrypted reports...</div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No medical reports found</p>
            <p className="text-xs text-slate-500">
              {search || categoryFilter !== 'all' ? 'Try adjusting your search filters.' : 'Upload your first medical report to begin.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-6">Record Details</th>
                  <th className="py-3 px-4">Size & Format</th>
                  <th className="py-3 px-4">SHA-256 Digest</th>
                  <th className="py-3 px-4">Doctor Shares</th>
                  <th className="py-3 px-6 text-right">Cryptographic Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <Link to={`/reports/${report.id}`} className="font-semibold text-slate-900 hover:text-teal-700">
                        {report.title}
                      </Link>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span className="text-teal-700 font-medium">{report.report_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{report.original_filename}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(report.created_at).toLocaleDateString()}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600">
                      <div>{(report.file_size_bytes / 1024).toFixed(1)} KB</div>
                      <div className="text-[11px] text-slate-400">{report.mime_type}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-800" title={report.sha256_hash}>
                        {report.sha256_hash.slice(0, 10)}...{report.sha256_hash.slice(-6)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {report.active_shares && report.active_shares > 0 ? (
                        <Link
                          to="/patient/permissions"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded hover:bg-indigo-100 transition-colors"
                        >
                          <span>{report.active_shares} Doctor(s)</span>
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">Private Only</span>
                      )}
                    </td>

                    <td className="py-3.5 px-6 text-right space-x-2">
                      <button
                        onClick={() => handleVerify(report)}
                        disabled={verifyingId === report.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors"
                        title="Run live cryptographic integrity check"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>{verifyingId === report.id ? 'Checking...' : 'Verify'}</span>
                      </button>

                      <button
                        onClick={() => handleDownload(report)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        title="Download decrypted report (after server verification)"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>

                      <Link
                        to={`/patient/share?report_id=${report.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors"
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

      {/* Proof Modal */}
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
