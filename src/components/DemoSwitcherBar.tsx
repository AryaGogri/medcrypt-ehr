import React from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { Shield, Stethoscope, User, LockKeyhole } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const DemoSwitcherBar: React.FC = () => {
  const { user, quickLoginDemo } = useAuth();
  const navigate = useNavigate();

  const handleSwitch = async (role: 'patient' | 'doctor' | 'admin') => {
    await quickLoginDemo(role);
    if (role === 'patient') navigate('/patient/dashboard');
    if (role === 'doctor') navigate('/doctor/dashboard');
    if (role === 'admin') navigate('/admin/dashboard');
  };

  return (
    <div className="bg-slate-900 text-slate-300 text-xs py-2 px-4 border-b border-slate-800">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 font-semibold text-teal-400">
            <LockKeyhole className="w-3.5 h-3.5" />
            <span>Academic Demonstration Mode:</span>
          </span>
          <span className="text-slate-400 hidden sm:inline">
            Quickly switch active role to evaluate cryptographic access controls:
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleSwitch('patient')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              user?.role === 'patient'
                ? 'bg-teal-600 text-white font-semibold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <User className="w-3 h-3" />
            <span>Alice (Patient)</span>
          </button>

          <button
            onClick={() => handleSwitch('doctor')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              user?.role === 'doctor'
                ? 'bg-teal-600 text-white font-semibold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Stethoscope className="w-3 h-3" />
            <span>Dr. Marcus Smith</span>
          </button>

          <button
            onClick={() => handleSwitch('admin')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              user?.role === 'admin'
                ? 'bg-teal-600 text-white font-semibold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Shield className="w-3 h-3" />
            <span>Security Admin</span>
          </button>
        </div>
      </div>
    </div>
  );
};
