import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard,
  PiggyBank,
  Banknote,
  ReceiptText,
  User,
  ShieldCheck,
  CheckSquare,
  Users,
  Settings,
  ClipboardList,
  FileSpreadsheet,
  Briefcase,
  LogOut,
  FolderLock,
  Building2,
  Layers,
} from 'lucide-react'

export const Sidebar: React.FC = () => {
  const { currentRole, currentUser, logout } = useAuth()
  const navigate = useNavigate()

  const getNavItems = () => {
    switch (currentRole) {
      case 'customer':
        return [
          { to: '/customer/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/customer/savings', label: 'Savings', icon: <PiggyBank className="w-4 h-4" /> },
          { to: '/customer/loans', label: 'Loans', icon: <Banknote className="w-4 h-4" /> },
          { to: '/customer/transactions', label: 'Transactions', icon: <ReceiptText className="w-4 h-4" /> },
          { to: '/customer/profile', label: 'Profile & KYC', icon: <User className="w-4 h-4" /> },
        ]

      case 'field_officer':
        return [
          { to: '/field/dashboard', label: 'Daily Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/field/customers', label: 'My customers', icon: <Users className="w-4 h-4" /> },
          { to: '/field/collections/new', label: 'New Susu Collection', icon: <PiggyBank className="w-4 h-4" /> },
          { to: '/field/repayments/new', label: 'Record Repayment', icon: <Banknote className="w-4 h-4" /> },
          { to: '/field/daily-summary', label: 'Daily Handover', icon: <ClipboardList className="w-4 h-4" /> },
        ]

      case 'staff':
        return [
          { to: '/staff/dashboard', label: 'Branch Work Queue', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/staff/customers', label: 'Customer Directory', icon: <Users className="w-4 h-4" /> },
          { to: '/staff/savings', label: 'Savings Counter', icon: <PiggyBank className="w-4 h-4" /> },
          { to: '/staff/loans', label: 'Loan Applications', icon: <Banknote className="w-4 h-4" /> },
          { to: '/staff/transactions', label: 'Cash Transactions', icon: <ReceiptText className="w-4 h-4" /> },
        ]

      case 'manager':
        return [
          { to: '/manager/dashboard', label: 'Branch Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/manager/products', label: 'Product Catalog', icon: <Layers className="w-4 h-4" /> },
          { to: '/manager/assignments', label: 'Loan Assignments', icon: <Layers className="w-4 h-4" /> },
          { to: '/manager/loans', label: 'Loan Approvals', icon: <CheckSquare className="w-4 h-4" /> },
          { to: '/manager/collections', label: 'Collections Audit', icon: <ReceiptText className="w-4 h-4" /> },
          { to: '/manager/reports', label: 'Daily Reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
        ]

      case 'admin':
        return [
          { to: '/admin/customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
          { to: '/admin/staff', label: 'Staff Management', icon: <Briefcase className="w-4 h-4" /> },
          { to: '/admin/products', label: 'Product Settings', icon: <Settings className="w-4 h-4" /> },
          { to: '/admin/assignments', label: 'Loan Assignments', icon: <Settings className="w-4 h-4" /> },
          { to: '/admin/reports', label: 'Reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
        ]

      case 'super_admin':
        return [
          { to: '/super-admin/dashboard', label: 'System Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
          { to: '/super-admin/roles', label: 'Roles & Permissions', icon: <FolderLock className="w-4 h-4" /> },
          { to: '/super-admin/privileged-users', label: 'Privileged Accounts', icon: <Users className="w-4 h-4" /> },
          { to: '/super-admin/settings', label: 'Institution Settings', icon: <Settings className="w-4 h-4" /> },
          { to: '/super-admin/audit', label: 'Immutable Audit Logs', icon: <ShieldCheck className="w-4 h-4" /> },
        ]

      default:
        return [
          { to: '/login', label: 'Sign In', icon: <User className="w-4 h-4" /> },
          { to: '/register', label: 'Create Account', icon: <ShieldCheck className="w-4 h-4" /> },
        ]
    }
  }

  const navItems = getNavItems()

  return (
    <aside className="w-60 bg-gradient-to-b from-[#042B1D] via-[#053524] to-[#032418] text-white flex flex-col shrink-0 min-h-screen relative overflow-hidden select-none">
      {/* Luminous flowing green wave effect matching reference sidebar */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Top-right subtle radial emerald glow */}
        <div
          className="absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-25 blur-2xl"
          style={{ background: 'radial-gradient(circle, #2BB84B 0%, transparent 70%)' }}
        />
        {/* Lower sweeping glowing wave ribbons */}
        <svg
          viewBox="0 0 240 320"
          className="absolute bottom-0 left-0 right-0 w-full h-72"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sbWave1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2BB84B" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#169C58" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#053524" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sbWave2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#73C91B" stopOpacity="0.32" />
              <stop offset="60%" stopColor="#169C58" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#053524" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-20,170 C50,115 130,225 260,150 L260,320 L-20,320 Z"
            fill="url(#sbWave1)"
          />
          <path
            d="M-20,220 C70,165 155,260 260,195 L260,320 L-20,320 Z"
            fill="url(#sbWave2)"
          />
          <path
            d="M-10,195 C65,145 145,235 250,175"
            stroke="#73C91B"
            strokeWidth="1.5"
            strokeOpacity="0.35"
            fill="none"
          />
        </svg>
      </div>

      {/* Single Brand Logo at top of Sidebar (transparent, no white box) */}
      <div className="px-5 pt-6 pb-5 relative z-10">
        <img
          src="/assets/brand/otus_white_sidebar_logo.svg"
          alt="OTUS Micro Finance Logo"
          className="h-12 w-auto object-contain"
        />
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-2 space-y-1 relative z-10">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#169C58] to-[#2BB84B] text-white shadow-md shadow-black/15'
                  : 'text-[#C8DFD1] hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Branch Card + User Profile */}
      <div className="p-3 space-y-2.5 relative z-10">
        <div className="px-3 py-2 rounded-xl bg-white/8 border border-white/10 flex items-center gap-2.5">
          <Building2 className="w-4 h-4 text-[#73C91B] shrink-0" />
          <div className="min-w-0">
            <p className="text-[10px] text-[#9BC1AA] leading-none">Active Branch</p>
            <p className="text-xs font-bold text-white truncate mt-0.5">Accra Central Branch</p>
          </div>
        </div>

        {currentUser && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/20 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#169C58] text-white font-bold flex items-center justify-center shrink-0 text-xs border border-white/20">
                {currentUser.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{currentUser.fullName}</p>
                <p className="text-[10px] text-[#9BC1AA] truncate capitalize">
                  {currentUser.role.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                logout()
                navigate('/login')
              }}
              title="Sign Out"
              className="text-[#9BC1AA] hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
