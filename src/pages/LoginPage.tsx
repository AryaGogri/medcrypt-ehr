import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, AlertCircle, ArrowRight, UserCheck, Stethoscope, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export const LoginPage: React.FC = () => {
  const { login, quickLoginDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login({ email, password });
      // Redirect based on role or home
      navigate('/');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Authentication failed. Please verify your email and password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: 'patient' | 'doctor' | 'admin') => {
    setError(null);
    setSubmitting(true);
    try {
      await quickLoginDemo(role);
      if (role === 'patient') navigate('/patient/dashboard');
      if (role === 'doctor') navigate('/doctor/dashboard');
      if (role === 'admin') navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-teal-600 rounded-xl flex items-center justify-center text-white mx-auto shadow-sm">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to MedCrypt EHR</h2>
          <p className="text-xs text-slate-500">
            Authenticated session with bcrypt password validation & JWT tokens
          </p>
        </div>

        {/* Quick Demo Login Preset Buttons */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">Quick Test Credentials (Pre-seeded Accounts):</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('patient')}
              disabled={submitting}
              className="flex flex-col items-center justify-center p-2 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-colors text-center text-xs font-medium"
            >
              <UserCheck className="w-4 h-4 mb-1 text-teal-600" />
              <span>Patient</span>
              <span className="text-[10px] text-teal-600 font-normal">Alice Vance</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo('doctor')}
              disabled={submitting}
              className="flex flex-col items-center justify-center p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors text-center text-xs font-medium"
            >
              <Stethoscope className="w-4 h-4 mb-1 text-indigo-600" />
              <span>Doctor</span>
              <span className="text-[10px] text-indigo-600 font-normal">Dr. Smith</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo('admin')}
              disabled={submitting}
              className="flex flex-col items-center justify-center p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors text-center text-xs font-medium"
            >
              <Shield className="w-4 h-4 mb-1 text-slate-700" />
              <span>Admin</span>
              <span className="text-[10px] text-slate-600 font-normal">Security Admin</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alice@patient.medcrypt.local"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white text-slate-900"
              />
            </div>
            <div className="mt-1 flex justify-between items-center text-[11px] text-slate-500">
              <span>Account locks for 15m after 5 failed attempts</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
            {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
          </button>

          <div className="pt-2 text-center text-xs text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="text-teal-600 hover:text-teal-700 font-semibold">
              Create an account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
