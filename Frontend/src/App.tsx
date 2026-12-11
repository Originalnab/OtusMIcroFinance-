import { LoanCalculator } from './pages/customer/LoanCalculator'
import { LoanAssignments } from './pages/manager/LoanAssignments'
import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { ToastContainer } from './components/common/ToastContainer'
import { AppShell } from './components/layout/AppShell'

// Public Pages
import { WelcomePage } from './pages/public/WelcomePage'
import { LoginPage } from './pages/public/LoginPage'
import { RegisterPage } from './pages/public/RegisterPage'
import { RecoveryPage } from './pages/public/RecoveryPage'

// Customer Pages
import { CustomerDashboard } from './pages/customer/CustomerDashboard'
import { CustomerKYC } from './pages/customer/CustomerKYC'
import { CustomerSavings } from './pages/customer/CustomerSavings'
import { CustomerLoans } from './pages/customer/CustomerLoans'
import { CustomerTransactions } from './pages/customer/CustomerTransactions'
import { CustomerProfile } from './pages/customer/CustomerProfile'

// Field Officer Pages
import { FieldDashboard } from './pages/field/FieldDashboard'
import { FieldCustomers } from './pages/field/FieldCustomers'
import { FieldSummary } from './pages/field/FieldDailySummary'

// Staff Pages
import { StaffDashboard } from './pages/staff/StaffPages'

// Manager Pages
import { ManagerDashboard } from './pages/manager/ManagerPages'

// Admin Pages
import { AdminPages } from './pages/admin/AdminPages'

// Super Admin Pages
import { SuperAdminPages } from './pages/superadmin/SuperAdminPages'

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ToastContainer />
        <BrowserRouter>
          <Routes>
          {/* Public Authentication & Welcome Routes */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/loan-calculator" element={<LoanCalculator />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account-recovery" element={<RecoveryPage />} />

          {/* Authenticated Workspace wrapped in AppShell */}
          <Route element={<AppShell />}>
            {/* Customer Routes */}
            <Route path="/customer/dashboard" element={<CustomerDashboard />} />
            <Route path="/customer/kyc" element={<CustomerKYC />} />
            <Route path="/customer/savings" element={<CustomerSavings />} />
            <Route path="/customer/loan-calculator" element={<LoanCalculator workspace />} />
            <Route path="/customer/loans" element={<CustomerLoans />} />
            <Route path="/customer/transactions" element={<CustomerTransactions />} />
            <Route path="/customer/profile" element={<CustomerProfile />} />

            {/* Field Officer Routes */}
            <Route path="/field/dashboard" element={<FieldDashboard />} />
            <Route path="/field/customers" element={<FieldCustomers />} />
            <Route path="/field/collections/new" element={<FieldDashboard />} />
            <Route path="/field/repayments/new" element={<FieldDashboard />} />
            <Route path="/field/daily-summary" element={<FieldSummary />} />

            {/* Staff / Teller Routes */}
            <Route path="/staff/dashboard" element={<StaffDashboard />} />
            <Route path="/staff/customers" element={<StaffDashboard />} />
            <Route path="/staff/savings" element={<StaffDashboard />} />
            <Route path="/staff/loans" element={<StaffDashboard />} />
            <Route path="/staff/transactions" element={<StaffDashboard />} />

            {/* Manager Routes */}
            <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            <Route path="/manager/assignments" element={<LoanAssignments />} />
            <Route path="/admin/assignments" element={<LoanAssignments />} />
            <Route path="/manager/products" element={<ManagerDashboard />} />
            <Route path="/manager/loans" element={<ManagerDashboard />} />
            <Route path="/manager/collections" element={<ManagerDashboard />} />
            <Route path="/manager/reports" element={<ManagerDashboard />} />

            {/* Admin Routes */}
            <Route path="/admin/customers" element={<AdminPages />} />
            <Route path="/admin/staff" element={<AdminPages />} />
            <Route path="/admin/products" element={<AdminPages />} />
            <Route path="/admin/reports" element={<AdminPages />} />

            {/* Super Admin Governance Routes */}
            <Route path="/super-admin/dashboard" element={<SuperAdminPages />} />
            <Route path="/super-admin/roles" element={<SuperAdminPages />} />
            <Route path="/super-admin/privileged-users" element={<SuperAdminPages />} />
            <Route path="/super-admin/settings" element={<SuperAdminPages />} />
            <Route path="/super-admin/audit" element={<SuperAdminPages />} />
          </Route>

          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  </AuthProvider>
)
}
