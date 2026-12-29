import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import AdminLayout from '@/components/layout/AdminLayout';
import LoginPage from '@/pages/LoginPage';
import PosRentalPage from '@/pages/PosRentalPage';
import BookingsPage from '@/pages/BookingsPage';
import GownsPage from '@/pages/GownsPage';
import DashboardPage from '@/pages/DashboardPage';
import ReportsPage from '@/pages/ReportsPage';
import UsersPage from '@/pages/UsersPage';
import InvoicesPage from '@/pages/InvoicesPage';
import { LoadingSpinner } from '@/components/common/LoadingState';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <LoadingSpinner text="Memuat aplikasi..." />
      </div>
    );
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function AdminOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user?.role === 'admin' ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '12px',
              fontSize: '13px',
              fontWeight: 500,
            },
          }}
        />
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<PosRentalPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route
              path="/baju-pengantin"
              element={
                <GownsPage key="baju_pengantin" itemType="baju_pengantin" pageTitle="Baju Pengantin" itemLabel="Baju Pengantin" />
              }
            />
            <Route
              path="/baju-ortu"
              element={<GownsPage key="baju_ortu" itemType="baju_ortu" pageTitle="Baju Ortu" itemLabel="Baju Ortu" />}
            />
            <Route
              path="/baju-pagar-ayu"
              element={
                <GownsPage
                  key="baju_pagar_ayu"
                  itemType="baju_pagar_ayu"
                  pageTitle="Baju Pagar Ayu"
                  itemLabel="Baju Pagar Ayu"
                />
              }
            />
            <Route
              path="/mahkota"
              element={<GownsPage key="mahkota" itemType="mahkota" pageTitle="Mahkota" itemLabel="Mahkota" />}
            />
            <Route path="/gowns" element={<Navigate to="/baju-pengantin" replace />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/categories" element={<Navigate to="/gowns" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route
              path="/reports"
              element={
                <AdminOnlyRoute>
                  <ReportsPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/users"
              element={
                <AdminOnlyRoute>
                  <UsersPage />
                </AdminOnlyRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
