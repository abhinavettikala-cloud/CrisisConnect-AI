import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import LoadingScreen from './components/common/LoadingScreen';
import AppLayout from './components/layout/AppLayout';

// Lazy-load every route (Section 4 & 11)
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const LiveMap = lazy(() => import('./pages/LiveMap'));
const Emergencies = lazy(() => import('./pages/Emergencies'));
const Supplies = lazy(() => import('./pages/Supplies'));
const Warehouses = lazy(() => import('./pages/Warehouses'));
const Fleet = lazy(() => import('./pages/Fleet'));
const AgentCommandCenter = lazy(() => import('./pages/AgentCommandCenter'));
const Deliveries = lazy(() => import('./pages/Deliveries'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

function ProtectedRoute({ children }) {
  const { isAuthenticated, mockMode, startDemoSession } = useAuth();

  useEffect(() => {
    if (!isAuthenticated && mockMode) {
      startDemoSession();
    }
  }, [isAuthenticated, mockMode, startDemoSession]);

  if (!isAuthenticated) {
    if (mockMode) {
      return <LoadingScreen message="Starting demo Command Center session..." />;
    }
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />

              {/* Authenticated Command Center Routes */}
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="map" element={<LiveMap />} />
                <Route path="emergencies" element={<Emergencies />} />
                <Route path="supplies" element={<Supplies />} />
                <Route path="warehouses" element={<Warehouses />} />
                <Route path="fleet" element={<Fleet />} />
                <Route path="agents" element={<AgentCommandCenter />} />
                <Route path="deliveries" element={<Deliveries />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
