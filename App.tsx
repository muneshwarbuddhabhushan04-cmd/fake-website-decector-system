/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import AccessoriesFootwearPage from './pages/AccessoriesFootwearPage';
import AiStylistChatPage from './pages/AiStylistChatPage';
import AnalysisPage from './pages/AnalysisPage';
import { ForgotPasswordPage, LoginPage, SignUpPage } from './pages/AuthPages';
import ClothingRecommendationsPage from './pages/ClothingRecommendationsPage';
import ColorPalettePage from './pages/ColorPalettePage';
import CompleteOutfitsPage from './pages/CompleteOutfitsPage';
import DashboardPage from './pages/DashboardPage';
import HairstylesPage from './pages/HairstylesPage';
import LandingPage from './pages/LandingPage';
import MakeupPage from './pages/MakeupPage';
import OnboardingWizardPage from './pages/OnboardingWizardPage';
import PhotoUploadPage from './pages/PhotoUploadPage';
import ProfilePage from './pages/ProfilePage';
import SavedOutfitsPage from './pages/SavedOutfitsPage';
import SettingsPrivacyPage from './pages/SettingsPrivacyPage';
import SpectaclesPage from './pages/SpectaclesPage';
import VirtualTryOnStudioPage from './pages/VirtualTryOnStudioPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Authenticated studio routes */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingWizardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/photos"
              element={
                <ProtectedRoute>
                  <PhotoUploadPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analysis"
              element={
                <ProtectedRoute>
                  <AnalysisPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/colors"
              element={
                <ProtectedRoute>
                  <ColorPalettePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recommendations"
              element={
                <ProtectedRoute>
                  <ClothingRecommendationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/outfits"
              element={
                <ProtectedRoute>
                  <CompleteOutfitsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/spectacles"
              element={
                <ProtectedRoute>
                  <SpectaclesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hairstyles"
              element={
                <ProtectedRoute>
                  <HairstylesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/makeup"
              element={
                <ProtectedRoute>
                  <MakeupPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accessories"
              element={
                <ProtectedRoute>
                  <AccessoriesFootwearPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/try-on"
              element={
                <ProtectedRoute>
                  <VirtualTryOnStudioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/stylist"
              element={
                <ProtectedRoute>
                  <AiStylistChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/saved"
              element={
                <ProtectedRoute>
                  <SavedOutfitsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPrivacyPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
