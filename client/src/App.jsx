import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ui/ProtectedRoute.jsx';
import AppLayout from './layouts/AppLayout.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import TransactionsPage from './pages/TransactionsPage.jsx';
import BudgetsPage from './pages/BudgetsPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import VehiclesPage from './pages/VehiclesPage.jsx';
import SavingsGoalsPage from './pages/SavingsGoalsPage.jsx';
import BillRemindersPage from './pages/BillRemindersPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import WorkspacesPage from './pages/WorkspacesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import StudentLoginPage from './pages/StudentLoginPage.jsx';
import StudentRegisterPage from './pages/StudentRegisterPage.jsx';
import StudyPlanPage from './pages/StudyPlanPage.jsx';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/student/login" element={<StudentLoginPage />} />
            <Route path="/student/register" element={<StudentRegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/income" element={<TransactionsPage fixedType="income" />} />
              <Route path="/expenses" element={<TransactionsPage fixedType="expense" />} />
              <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/savings" element={<SavingsGoalsPage />} />
              <Route path="/reminders" element={<BillRemindersPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/workspaces" element={<WorkspacesPage />} />
              <Route path="/study-plan" element={<StudyPlanPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

