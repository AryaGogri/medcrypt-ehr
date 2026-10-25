import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, LogOut, User as UserIcon, Lock, KeyRound, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export const Navbar: React.FC = () => {
  const { user, logout, quickLoginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Single text element wordmark */}
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span>MedCrypt<span className="text-teal-600 font-semibold ml-1">EHR</span></span>
          </Link>

          {/* Zone 2: 4-5 clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {user ? (
              <>
                {user.role === 'patient' && (
                  <>
                    <Link
                      to="/patient/dashboard"
                      className={`whitespace-nowrap transition-colors ${isActive('/patient/dashboard') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/patient/reports"
                      className={`whitespace-nowrap transition-colors ${isActive('/patient/reports') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      My Reports
                    </Link>
                    <Link
                      to="/patient/upload"
                      className={`whitespace-nowrap transition-colors ${isActive('/patient/upload') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Upload Record
                    </Link>
                    <Link
                      to="/patient/permissions"
                      className={`whitespace-nowrap transition-colors ${isActive('/patient/permissions') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Doctor Access
                    </Link>
                    <Link
                      to="/tampering-lab"
                      className={`whitespace-nowrap transition-colors ${isActive('/tampering-lab') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Tampering Lab
                    </Link>
                  </>
                )}

                {user.role === 'doctor' && (
                  <>
                    <Link
                      to="/doctor/dashboard"
                      className={`whitespace-nowrap transition-colors ${isActive('/doctor/dashboard') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Doctor Console
                    </Link>
                    <Link
                      to="/doctor/shared"
                      className={`whitespace-nowrap transition-colors ${isActive('/doctor/shared') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Shared Patient Records
                    </Link>
                    <Link
                      to="/tampering-lab"
                      className={`whitespace-nowrap transition-colors ${isActive('/tampering-lab') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Tampering Lab
                    </Link>
                  </>
                )}

                {user.role === 'admin' && (
                  <>
                    <Link
                      to="/admin/dashboard"
                      className={`whitespace-nowrap transition-colors ${isActive('/admin/dashboard') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Security Console
                    </Link>
                    <Link
                      to="/admin/users"
                      className={`whitespace-nowrap transition-colors ${isActive('/admin/users') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      User Governance
                    </Link>
                    <Link
                      to="/admin/audit-logs"
                      className={`whitespace-nowrap transition-colors ${isActive('/admin/audit-logs') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Audit Trail
                    </Link>
                    <Link
                      to="/tampering-lab"
                      className={`whitespace-nowrap transition-colors ${isActive('/tampering-lab') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}
                    >
                      Tampering Lab
                    </Link>
                  </>
                )}
              </>
            ) : (
              <>
                <Link to="/" className={`whitespace-nowrap transition-colors ${isActive('/') ? 'text-teal-700 font-semibold' : 'hover:text-slate-900'}`}>
                  Overview
                </Link>
                <a href="#cryptography" className="whitespace-nowrap hover:text-slate-900 transition-colors">
                  Cryptographic Architecture
                </a>
                <a href="#features" className="whitespace-nowrap hover:text-slate-900 transition-colors">
                  Security Controls
                </a>
                <Link to="/tampering-lab" className="whitespace-nowrap hover:text-slate-900 transition-colors">
                  Integrity Demo
                </Link>
              </>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  to={user.role === 'patient' ? '/patient/profile' : user.role === 'doctor' ? '/doctor/dashboard' : '/admin/dashboard'}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span className="truncate max-w-[120px]">{user.full_name}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                    {user.role}
                  </span>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
