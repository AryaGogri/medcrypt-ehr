import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  KeyRound,
  FileCheck,
  UserCheck,
  Activity,
  ArrowRight,
  Database,
  Eye,
  AlertTriangle,
  Stethoscope,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiService } from '../services/api.ts';

export const LandingPage: React.FC = () => {
  const { user, quickLoginDemo } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    reports: 0,
    shares: 0,
    verifiedChecks: 0,
    tamperingDetected: 0,
  });

  useEffect(() => {
    // Fetch live system statistics
    apiService.admin
      .getStats()
      .then((res) => {
        if (res && res.stats) {
          setStats({
            reports: res.stats.totalEncryptedReports,
            shares: res.stats.activeSharingPermissions,
            verifiedChecks: res.stats.successfulIntegrityChecks,
            tamperingDetected: res.stats.failedIntegrityChecks,
          });
        }
      })
      .catch(() => {
        // quiet fallback
      });
  }, []);

  const handleLaunchRole = async (role: 'patient' | 'doctor' | 'admin') => {
    await quickLoginDemo(role);
    if (role === 'patient') navigate('/patient/dashboard');
    if (role === 'doctor') navigate('/doctor/dashboard');
    if (role === 'admin') navigate('/admin/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Headline and Call-to-actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200/80 rounded-md text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Cryptography & Network Security Academic Prototype</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15]" style={{ textWrap: 'balance' }}>
                Secure Medical Report Sharing & Integrity Verification
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                A production-grade Electronic Health Record (EHR) security framework utilizing{' '}
                <strong className="text-slate-900 font-semibold">AES-256-GCM</strong> authenticated encryption,{' '}
                <strong className="text-slate-900 font-semibold">RSA-OAEP</strong> envelope key wrapping,{' '}
                <strong className="text-slate-900 font-semibold">SHA-256</strong> hashing, and{' '}
                <strong className="text-slate-900 font-semibold">HMAC-SHA-256</strong> metadata authentication with server-enforced role access.
              </p>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {user ? (
                  <Link
                    to={user.role === 'patient' ? '/patient/dashboard' : user.role === 'doctor' ? '/doctor/dashboard' : '/admin/dashboard'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-sm"
                  >
                    <span>Open My {user.role.toUpperCase()} Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={() => handleLaunchRole('patient')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Enter as Patient (Alice)</span>
                    </button>
                    <button
                      onClick={() => handleLaunchRole('doctor')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Stethoscope className="w-4 h-4 text-teal-600" />
                      <span>Enter as Doctor (Dr. Smith)</span>
                    </button>
                    <button
                      onClick={() => handleLaunchRole('admin')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      <span>Security Admin</span>
                    </button>
                  </>
                )}
                <Link
                  to="/tampering-lab"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Tampering Simulator</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-teal-600" /> Zero Plaintext on Disk
                </span>
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-teal-600" /> RSA-2048 Master Envelope
                </span>
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-teal-600" /> Parameterized MySQL / Dual-Mode
                </span>
                <span className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-teal-600" /> Real-time Audit Trail
                </span>
              </div>
            </div>

            {/* Right Column: Architectural Security Schema Card */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 shadow-xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> Cryptographic Pipeline
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">Node.js Crypto Engine</span>
                </div>

                <div className="space-y-3 font-mono text-xs">
                  <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[10px] uppercase font-semibold">1. Patient Upload & Hashing</div>
                    <div className="text-slate-200 font-semibold mt-0.5">SHA-256 Digest Computation</div>
                    <div className="text-slate-400 text-[11px] mt-1 truncate">
                      H = SHA256(PlaintextBuffer)
                    </div>
                  </div>

                  <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[10px] uppercase font-semibold">2. Symmetric AEAD Encryption</div>
                    <div className="text-teal-400 font-semibold mt-0.5">AES-256-GCM (96-bit IV + 128-bit Tag)</div>
                    <div className="text-slate-400 text-[11px] mt-1">
                      C, Tag = Encrypt_GCM(K_aes, IV, Plaintext)
                    </div>
                  </div>

                  <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[10px] uppercase font-semibold">3. Key Protection (Envelope)</div>
                    <div className="text-indigo-400 font-semibold mt-0.5">RSA-OAEP-2048 with SHA-256</div>
                    <div className="text-slate-400 text-[11px] mt-1">
                      Wrapped_Key = RSA_Encrypt(K_master_pub, K_aes)
                    </div>
                  </div>

                  <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[10px] uppercase font-semibold">4. Retrieval & Tamper Detection</div>
                    <div className="text-emerald-400 font-semibold mt-0.5">Timing-Safe Constant Time Verification</div>
                    <div className="text-slate-400 text-[11px] mt-1">
                      Verify(Tag) ∧ TimingSafeEqual(SHA256(P'), H)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column KPI strip below the hero split */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-8 border-t border-slate-200">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="text-xs font-medium text-slate-500">Stored Encrypted Reports</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats.reports}</div>
              <div className="text-[11px] text-teal-700 mt-0.5 font-medium">AES-256-GCM ciphertexts</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="text-xs font-medium text-slate-500">Active Doctor Shares</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats.shares}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Time-bounded permissions</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="text-xs font-medium text-slate-500">Verified Integrity Checks</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{stats.verifiedChecks}</div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">100% GCM + Hash match</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="text-xs font-medium text-slate-500">Tamper Alerts Prevented</div>
              <div className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{stats.tamperingDetected}</div>
              <div className="text-[11px] text-rose-700 mt-0.5 font-medium">Plaintext blocked</div>
            </div>
          </div>
        </div>
      </section>

      {/* Mechanism-to-Outcome Architecture Section */}
      <section id="cryptography" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-700">Cryptographic Engineering</h2>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Core Security Primitives & Threat Defenses
            </p>
            <p className="text-slate-600 mt-2 text-sm leading-relaxed">
              Every design decision in MedCrypt EHR solves a specific vulnerability in electronic healthcare sharing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-base">01. AES-256-GCM</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Guarantees confidentiality and ciphertext authenticity. Generates a unique 96-bit nonce and 128-bit authentication tag for every uploaded file.
              </p>
              <div className="pt-2 text-[11px] text-teal-700 font-medium">
                Defends against: Passive eavesdropping, ciphertext tampering
              </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                <KeyRound className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-base">02. RSA-OAEP Key Wrapping</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Enforces envelope encryption. Symmetric file keys are wrapped using a 2048-bit RSA master key with SHA-256 OAEP padding. Raw keys never leave server memory.
              </p>
              <div className="pt-2 text-[11px] text-indigo-700 font-medium">
                Defends against: Database credential leakage, key theft
              </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <FileCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-base">03. SHA-256 Verification</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Original file digest is computed prior to encryption and stored. During retrieval, the decrypted stream is hashed and compared using <code className="text-xs">crypto.timingSafeEqual</code>.
              </p>
              <div className="pt-2 text-[11px] text-emerald-700 font-medium">
                Defends against: Bit flips, silent disk corruption
              </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-base">04. HMAC-SHA-256</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Applies keyed hash signatures over critical report metadata (patient ID, filename, SHA-256 hash). Detects malicious modifications to database rows.
              </p>
              <div className="pt-2 text-[11px] text-amber-700 font-medium">
                Defends against: SQL injection tampering, forged records
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Workflows Section */}
      <section id="features" className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-700">Access Control Model</h2>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Three-Tier Role-Based Security
            </p>
            <p className="text-slate-600 mt-2 text-sm">
              Server-enforced access control prevents privilege escalation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded">
                  Patient Role
                </span>
                <UserCheck className="w-5 h-5 text-teal-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Patient Data Sovereignty</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Maintain personal profile and emergency contact</li>
                <li>• Upload and encrypt medical documents</li>
                <li>• Share specific records with selected registered doctors</li>
                <li>• Set access expiration date and time</li>
                <li>• Instantly revoke doctor permissions at any time</li>
                <li>• Inspect cryptographic integrity status before download</li>
              </ul>
              <button
                onClick={() => handleLaunchRole('patient')}
                className="w-full py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
              >
                Launch Patient Workspace
              </button>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded">
                  Doctor Role
                </span>
                <Stethoscope className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Physician Clinical Portal</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Access only records explicitly shared by patients</li>
                <li>• Access rejected automatically upon expiration or revocation</li>
                <li>• Never has unrestricted global access to all patients</li>
                <li>• Request access to specific reports with clinical reason</li>
                <li>• Verify cryptographic integrity before viewing medical files</li>
                <li>• View patient blood group and clinical allergies</li>
              </ul>
              <button
                onClick={() => handleLaunchRole('doctor')}
                className="w-full py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
              >
                Launch Doctor Workspace
              </button>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-2.5 py-1 rounded">
                  Admin Role
                </span>
                <ShieldCheck className="w-5 h-5 text-slate-700" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Security Governance</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Live aggregate security metrics from real database</li>
                <li>• User management and account suspension/reactivation</li>
                <li>• Comprehensive audit logs of logins, uploads, and checks</li>
                <li>• Detect brute-force login attempts and lockouts</li>
                <li>• Track tampering violations and blocked downloads</li>
                <li>• Cannot bypass report encryption without authorization</li>
              </ul>
              <button
                onClick={() => handleLaunchRole('admin')}
                className="w-full py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Launch Security Console
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-white border-t border-slate-200 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 MedCrypt EHR · Mini Project for Third-Year Cryptography & Network Security</p>
          <div className="flex items-center gap-6">
            <Link to="/tampering-lab" className="hover:text-slate-900 transition-colors">
              Tampering Simulation Lab
            </Link>
            <Link to="/login" className="hover:text-slate-900 transition-colors">
              Portal Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
