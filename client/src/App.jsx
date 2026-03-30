import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';

// Core
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import PayoutHistoryPage from './pages/PayoutHistoryPage';
import PolicyViewPage from './pages/PolicyViewPage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import FraudQueuePage from './pages/admin/FraudQueuePage';
import ZoneManagerPage from './pages/admin/ZoneManagerPage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useSelector(state => state.auth);
  if (!isAuthenticated) return <Navigate to="/login" />;
  return children;
};

const OnboardingRoute = ({ children }) => {
  const hasTempToken = !!localStorage.getItem('tempToken');
  const { isAuthenticated } = useSelector(state => state.auth);
  
  if (isAuthenticated) return <Navigate to="/dashboard" />;
  if (!hasTempToken) return <Navigate to="/login" />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { isAuthenticated, user } = useSelector(state => state.auth);
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (user?.role !== 'admin') return <Navigate to="/dashboard" />;
  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Toaster position="top-center" reverseOrder={false} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          {/* Worker Protected Routes */}
          <Route path="/onboarding" element={<OnboardingRoute><OnboardingPage /></OnboardingRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/payouts" element={<ProtectedRoute><PayoutHistoryPage /></ProtectedRoute>} />
          <Route path="/policies/:id" element={<ProtectedRoute><PolicyViewPage /></ProtectedRoute>} />
          
          {/* Admin Protected Routes */}
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
          <Route path="/admin/fraud-queue" element={<AdminRoute><FraudQueuePage /></AdminRoute>} />
          <Route path="/admin/zones" element={<AdminRoute><ZoneManagerPage /></AdminRoute>} />

          {/* Redirect Root => Dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
