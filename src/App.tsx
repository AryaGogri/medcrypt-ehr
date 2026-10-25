import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { DemoSwitcherBar } from './components/DemoSwitcherBar.tsx';

// Pages
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { PatientDashboard } from './pages/PatientDashboard.tsx';
import { ReportsListPage } from './pages/ReportsListPage.tsx';
import { UploadReportPage } from './pages/UploadReportPage.tsx';
import { ShareReportPage } from './pages/ShareReportPage.tsx';
import { PermissionsPage } from './pages/PermissionsPage.tsx';
import { PatientProfilePage } from './pages/PatientProfilePage.tsx';
import { ReportDetailsPage } from './pages/ReportDetailsPage.tsx';
import { DoctorDashboard } from './pages/DoctorDashboard.tsx';
import { DoctorSharedReportsPage } from './pages/DoctorSharedReportsPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { UserManagementPage } from './pages/UserManagementPage.tsx';
import { AuditLogsPage } from './pages/AuditLogsPage.tsx';
import { TamperingLabPage } from './pages/TamperingLabPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

// Protected Route Guard
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: ('patient' | 'doctor' | 'admin')[];
}> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-xs text-slate-400">
        Authenticating session credentials...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
          <DemoSwitcherBar />
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/tampering-lab" element={<TamperingLabPage />} />

              {/* Patient Workspace */}
              <Route
                path="/patient/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patient/reports"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <ReportsListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patient/upload"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <UploadReportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patient/share"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <ShareReportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patient/permissions"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PermissionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patient/profile"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Common Report Details (Shared among authorized patient, doctor, admin) */}
              <Route
                path="/reports/:id"
                element={
                  <ProtectedRoute>
                    <ReportDetailsPage />
                  </ProtectedRoute>
                }
              />

              {/* Doctor Workspace */}
              <Route
                path="/doctor/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor/shared"
                element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorSharedReportsPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Workspace */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />

              {/* 404 Route */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
