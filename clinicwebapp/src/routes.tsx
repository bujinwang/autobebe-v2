import React, { Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import PublicLayout from './components/PublicLayout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Appointments from './pages/Appointments';
import AppointmentDetail from './pages/AppointmentDetail';
import StaffList from './pages/StaffList';
import NewStaff from './pages/NewStaff';
import EditStaff from './pages/EditStaff';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import LandingPage from './pages/LandingPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { applySeo } from './seo/seo';

// Create new components for autobebesys pages with Suspense for code splitting
const BlogPage = React.lazy(() => import('./pages/autobebesys/Blog'));
const JoyTriagePage = React.lazy(() => import('./pages/autobebesys/JoyTriage'));
const AIBeautyLensPage = React.lazy(() => import('./pages/autobebesys/AIBeautyLens'));
const AboutPage = React.lazy(() => import('./pages/autobebesys/About'));
const ContactPage = React.lazy(() => import('./pages/autobebesys/Contact'));
const PlatformsPage = React.lazy(() => import('./pages/autobebesys/Platforms'));
const CareersPage = React.lazy(() => import('./pages/autobebesys/Careers'));
const PrivacyPage = React.lazy(() => import('./pages/autobebesys/Privacy'));
const SecurityWorkPage = React.lazy(() => import('./pages/autobebesys/SecurityWork'));
const CaseStudiesPage = React.lazy(() => import('./pages/autobebesys/CaseStudies'));
const PenTestingPage = React.lazy(() => import('./pages/autobebesys/PenTesting'));

// Loading component for Suspense fallback
const LoadingFallback = () => (
  <Box
    display="flex"
    justifyContent="center"
    alignItems="center"
    minHeight="100vh"
  >
    <CircularProgress size={48} />
  </Box>
);

const AppRoutes = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    applySeo(pathname);
  }, [pathname]);

  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Signup route that redirects to login */}
        <Route path="/joytriage/signup" element={<Navigate to="/platforms" replace />} />
        <Route path="/aibeautylens/signup" element={<Navigate to="/platforms" replace />} />

        <Route path="/blog" element={
          <PublicLayout>
            <BlogPage />
          </PublicLayout>
        } />
        <Route path="/joytriage" element={
          <PublicLayout>
            <JoyTriagePage />
          </PublicLayout>
        } />
        <Route path="/aibeautylens" element={
          <PublicLayout>
            <AIBeautyLensPage />
          </PublicLayout>
        } />
        <Route path="/about" element={
          <PublicLayout>
            <AboutPage />
          </PublicLayout>
        } />
        <Route path="/contact" element={
          <PublicLayout>
            <ContactPage />
          </PublicLayout>
        } />
        <Route path="/demo" element={<Navigate to="/contact?topic=demo" replace />} />
        <Route path="/platforms" element={
          <PublicLayout>
            <PlatformsPage />
          </PublicLayout>
        } />
        <Route path="/careers" element={
          <PublicLayout>
            <CareersPage />
          </PublicLayout>
        } />
        <Route path="/privacy" element={
          <PublicLayout>
            <PrivacyPage />
          </PublicLayout>
        } />
        <Route path="/security" element={
          <PublicLayout>
            <SecurityWorkPage />
          </PublicLayout>
        } />
        <Route path="/case-studies" element={
          <PublicLayout>
            <CaseStudiesPage />
          </PublicLayout>
        } />
        <Route path="/security/pen-testing" element={
          <PublicLayout>
            <PenTestingPage />
          </PublicLayout>
        } />

        {/* Protected Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/appointments" element={
          <ProtectedRoute>
            <Layout>
              <Appointments />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/appointments/:id" element={
          <ProtectedRoute>
            <Layout>
              <AppointmentDetail />
            </Layout>
          </ProtectedRoute>
        } />

        {/* Staff Management Routes */}
        <Route path="/staff" element={
          <ProtectedRoute>
            <Layout>
              <StaffList />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/staff/new" element={
          <ProtectedRoute>
            <Layout>
              <NewStaff />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/staff/:id" element={
          <ProtectedRoute>
            <Layout>
              <EditStaff />
            </Layout>
          </ProtectedRoute>
        } />

        {/* User Routes */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute>
            <Layout>
              <Settings />
            </Layout>
          </ProtectedRoute>
        } />

        {/* 404 Route */}
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
