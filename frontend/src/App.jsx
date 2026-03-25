import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import './styles/globals.css';

// Lazy-load heavy pages to keep initial bundle small (Leaflet ~155KB stays out of home bundle)
const DeliveryPartner = React.lazy(() => import('./pages/DeliveryPartner'));
const Sender = React.lazy(() => import('./pages/Sender'));
const CompletionScreen = React.lazy(() => import('./pages/CompletionScreen'));
const Rewards = React.lazy(() => import('./pages/Rewards'));
const Profile = React.lazy(() => import('./pages/Profile'));

const LoadingSpinner = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="loading-spinner"></div>
  </div>
);

const GetStarted = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="max-w-2xl mx-auto px-4 text-center">
      <h1 className="text-h1 font-bold mb-6">Welcome to Happy Delivery</h1>
      <p className="text-lg text-gray-700 mb-8">
        Join our platform to send deliveries or earn by becoming a delivery partner!
      </p>
      <div className="flex gap-4 justify-center">
        <a href="/signup" className="btn-primary px-8 py-3">Sign Up</a>
        <a href="/login" className="btn-secondary px-8 py-3">Login</a>
      </div>
    </div>
  </div>
);

// Inner component so hooks run inside Router + AuthProvider context
function AppRoutes() {
  // Active for the lifetime of the app — shows toasts on network change
  useOnlineStatus();

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/get-started" element={<GetStarted />} />

        {/* Home route */}
        <Route path="/" element={<Home />} />

        {/* Protected Routes — each wrapped in its own ErrorBoundary */}
        <Route
          path="/delivery-partner"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <DeliveryPartner />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/sender"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <Sender />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/rewards"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <Rewards />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <Profile />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/completion"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <CompletionScreen />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />

        {/* 404 — shows a proper page instead of silently redirecting */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        {/* ToastContainer renders outside Routes so it is always visible */}
        <ToastContainer />
      </AuthProvider>
    </Router>
  );
}

export default App;
