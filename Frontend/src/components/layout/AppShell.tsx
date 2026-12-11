import React, { useState, useRef, useEffect } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { BrandLogo } from '../common/BrandLogo'
import { useAuth } from '../../context/AuthContext'
import { Role } from '../../types'
import { readSession } from '../../services/session'
import {
  Menu,
  X,
  ChevronDown,
  LogOut,
  Zap,
  Building2,
} from 'lucide-react'

/* ─── Demo role definitions ──────────────────────────────────── */
interface RoleEntry {
  role: Role
  name: string
  initial: string
  color: string
  badgeLabel: string
  badgeCss: string
  route: string
}

const ROLE_ENTRIES: RoleEntry[] = [
  { role: 'customer',      name: 'Akua Serwaa',       initial: 'A', color: '#169C58', badgeLabel: 'Customer',       badgeCss: 'bg-emerald-50 text-emerald-700', route: '/customer/dashboard' },
  { role: 'field_officer', name: 'Kwame Osei',        initial: 'K', color: '#0E7DC2', badgeLabel: 'Field Officer',  badgeCss: 'bg-blue-50 text-blue-700',       route: '/field/dashboard' },
  { role: 'staff',         name: 'Emmanuel Adjei',    initial: 'E', color: '#7C5CFC', badgeLabel: 'Staff / Teller', badgeCss: 'bg-violet-50 text-violet-700',   route: '/staff/dashboard' },
  { role: 'manager',       name: 'David K. Annan',    initial: 'D', color: '#C47B00', badgeLabel: 'Manager',        badgeCss: 'bg-amber-50 text-amber-700',     route: '/manager/dashboard' },
  { role: 'admin',         name: 'Grace Naa Korkoi',  initial: 'G', color: '#D04040', badgeLabel: 'Admin',          badgeCss: 'bg-rose-50 text-rose-700',       route: '/admin/customers' },
  { role: 'super_admin',   name: 'Dr. Joseph E. Otus',initial: 'J', color: '#075B38', badgeLabel: 'Super Admin',    badgeCss: 'bg-green-50 text-green-800',     route: '/super-admin/dashboard' },
]

/* ─── Role-switcher dropdown ─────────────────────────────────── */
const RoleSwitcherDropdown: React.FC = () => {
  const { currentRole, currentUser, loginAs, logout, demoEnabled } = useAuth()
  const canSwitchDemo = demoEnabled && !readSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const active = ROLE_ENTRIES.find((r) => r.role === currentRole) ?? ROLE_ENTRIES[0]

  const switchTo = (entry: RoleEntry) => {
    loginAs(entry.role)
    navigate(entry.route)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#E5EBE6] bg-white hover:bg-[#F3F6F4] transition-colors cursor-pointer shadow-2xs"
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-white text-xs shrink-0 shadow-xs"
          style={{ backgroundColor: active.color }}
        >
          {active.initial}
        </div>

        <div className="hidden sm:flex flex-col items-start leading-none gap-0.5">
          <span className="text-xs font-bold text-[#14251B] whitespace-nowrap">
            {currentUser?.fullName ?? active.name}
          </span>
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${active.badgeCss}`}>
            {active.badgeLabel}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8A9D92] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E5EBE6] shadow-xl z-50 overflow-hidden">
          {canSwitchDemo && <>
          <div className="px-4 py-2.5 bg-[#F0FAF3] border-b border-[#E5EBE6]">
            <p className="text-[10px] font-bold text-[#075B38] uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-[#169C58]" />
              Switch Demo Role
            </p>
            <p className="text-[10px] text-[#526458] mt-0.5">
              Instant switch — no sign-out required
            </p>
          </div>

          <div className="p-2 space-y-1">
            {ROLE_ENTRIES.map((entry) => {
              const isActive = entry.role === currentRole
              return (
                <button
                  key={entry.role}
                  onClick={() => switchTo(entry)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#F0FAF3] border border-[#B7EBC6]'
                      : 'hover:bg-[#F8FAF9] border border-transparent'
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-white text-sm shrink-0 shadow-xs"
                    style={{ backgroundColor: entry.color }}
                  >
                    {entry.initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-bold truncate ${isActive ? 'text-[#075B38]' : 'text-[#14251B]'}`}>
                        {entry.name}
                      </span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#169C58] shrink-0" />}
                    </div>
                    <span className={`inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${entry.badgeCss}`}>
                      {entry.badgeLabel}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          </>}

          <div className="px-3 pb-3 pt-1 border-t border-[#F0F4F1]">
            <button
              onClick={() => { logout(); navigate('/login'); setOpen(false) }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C1C] hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── AppShell ───────────────────────────────────────────────── */
export const AppShell: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { currentRole, authLoading } = useAuth()
  const location = useLocation()
  const entry = ROLE_ENTRIES.find((item) => item.role === currentRole)
  if (authLoading) return <p className="p-6" role="status">Loading your workspace...</p>
  if (!entry) return <Navigate to="/login" replace />
  if (location.pathname.split('/')[1] !== entry.route.split('/')[1]) return <Navigate to={entry.route} replace />


  return (
    <div className="min-h-screen bg-[#F6F9F7] flex font-sans">
      {/* Desktop Dark-Green Sidebar (owns the single desktop logo) */}
      <div className="hidden lg:block sticky top-0 h-screen">
        <Sidebar />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-2xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-60 h-full shadow-2xl flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 z-50 p-1 text-white/80 hover:text-white cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1 overflow-y-auto" onClick={() => setMobileMenuOpen(false)}>
              <Sidebar />
            </div>
          </div>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar: single logo on mobile only, role-switcher dropdown on right */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#E5EBE6] px-4 lg:px-7 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-lg text-[#586B60] hover:bg-[#F3F6F4] cursor-pointer"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Logo shown on mobile only (desktop sidebar already shows it) */}
            <div className="lg:hidden">
              <BrandLogo size="sm" showText={false} />
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#075B38] bg-[#F0FAF3] border border-[#C6EBD1] px-3 py-1.5 rounded-xl">
              <Building2 className="w-3.5 h-3.5 text-[#075B38]" />
              Branch: <strong className="font-bold">Accra Central</strong>
            </span>
          </div>

          {/* Right: Role Switcher Dropdown */}
          <RoleSwitcherDropdown />
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-20 lg:pb-8">
          <div className="p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  )
}
