import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Role } from '../../types'
import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  User as UserIcon,
  Zap,
} from 'lucide-react'

/* ─── Demo persona data ─────────────────────────────────────── */
interface DemoPersona {
  role: Role
  name: string
  title: string
  phone: string
  initial: string
  color: string        // avatar ring colour
  badgeColor: string   // role badge bg/text
  badgeLabel: string
}

const DEMO_PERSONAS: DemoPersona[] = [
  {
    role: 'customer',
    name: 'Akua Serwaa',
    title: 'Customer',
    phone: '241234567',
    initial: 'A',
    color: '#169C58',
    badgeColor: 'bg-emerald-50 text-emerald-700',
    badgeLabel: 'Customer',
  },
  {
    role: 'field_officer',
    name: 'Kwame Osei',
    title: 'Field Officer',
    phone: '205551212',
    initial: 'K',
    color: '#0E7DC2',
    badgeColor: 'bg-blue-50 text-blue-700',
    badgeLabel: 'Field Officer',
  },
  {
    role: 'staff',
    name: 'Emmanuel Adjei',
    title: 'Branch Teller',
    phone: '249998888',
    initial: 'E',
    color: '#7C5CFC',
    badgeColor: 'bg-violet-50 text-violet-700',
    badgeLabel: 'Staff / Teller',
  },
  {
    role: 'manager',
    name: 'David K. Annan',
    title: 'Branch Manager',
    phone: '277776666',
    initial: 'D',
    color: '#C47B00',
    badgeColor: 'bg-amber-50 text-amber-700',
    badgeLabel: 'Manager',
  },
  {
    role: 'admin',
    name: 'Grace Naa Korkoi',
    title: 'Operations Admin',
    phone: '504443333',
    initial: 'G',
    color: '#D04040',
    badgeColor: 'bg-rose-50 text-rose-700',
    badgeLabel: 'Admin',
  },
  {
    role: 'super_admin',
    name: 'Dr. Joseph E. Otus',
    title: 'Super Admin',
    phone: '240001111',
    initial: 'J',
    color: '#075B38',
    badgeColor: 'bg-green-50 text-green-800',
    badgeLabel: 'Super Admin',
  },
]

/* ─── Shared Demo Panel Component ───────────────────────────── */
const DemoPanel: React.FC<{
  open: boolean
  onToggle: () => void
  onSelect: (p: DemoPersona) => void
  activeRole: Role
  compact?: boolean   // narrower card layout on mobile
}> = ({ open, onToggle, onSelect, activeRole, compact = false }) => (
  <div className="border border-dashed border-[#B7EBC6] rounded-2xl overflow-hidden">
    {/* Toggle header */}
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between px-4 py-2.5 bg-[#F0FAF3] hover:bg-[#E6F7EC] transition-colors cursor-pointer gap-2"
    >
      <span className="flex items-center gap-2 text-[#075B38] font-bold text-xs">
        <Sparkles className="w-3.5 h-3.5 text-[#169C58] shrink-0" />
        Try a Demo Account — instant login, no password needed
      </span>
      {open
        ? <ChevronUp className="w-4 h-4 text-[#075B38] shrink-0" />
        : <ChevronDown className="w-4 h-4 text-[#075B38] shrink-0" />
      }
    </button>

    {/* Expanded persona grid */}
    {open && (
      <div className={`p-3 bg-white grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
        {DEMO_PERSONAS.map((p) => {
          const isActive = activeRole === p.role
          return (
            <button
              key={p.role}
              type="button"
              onClick={() => onSelect(p)}
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer group ${
                isActive
                  ? 'border-[#075B38] bg-[#F0FAF3] shadow-sm'
                  : 'border-[#E5EBE6] hover:border-[#B7EBC6] hover:bg-[#F8FAF9]'
              }`}
            >
              {/* Avatar */}
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-black text-white text-sm shadow-sm"
                style={{ backgroundColor: p.color }}
              >
                {p.initial}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-[11px] text-[#14251B] truncate leading-tight">
                    {p.name}
                  </span>
                  {isActive && (
                    <span className="shrink-0">
                      <Zap className="w-3 h-3 text-[#169C58]" />
                    </span>
                  )}
                </div>
                <span className={`inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${p.badgeColor}`}>
                  {p.badgeLabel}
                </span>
              </div>
            </button>
          )
        })}

        <p className={`text-[9.5px] text-[#526458] text-center leading-snug pt-1 pb-0.5 ${compact ? '' : 'col-span-2'}`}>
          🔒 Demo only — no real data is accessed or stored.
        </p>
      </div>
    )}
  </div>
)

/* ─── Main LoginPage ─────────────────────────────────────────── */
export const LoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role>('customer')
  const [showDemo, setShowDemo] = useState(false)
  const { loginAs, login, demoEnabled } = useAuth()
  const [loginError, setLoginError] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    try {
      routeAfterLogin(await login(identifier, password))
    } catch (error) {
      setLoginError((error as Error).message)
    }
  }

  const routeAfterLogin = (role: Role) => {
    if (role === 'customer') {
      const params = new URLSearchParams(window.location.search)
      if (params.has('product')) navigate(`/customer/loans?${params}`)
      else navigate('/customer/dashboard')
    }
    else if (role === 'field_officer') navigate('/field/dashboard')
    else if (role === 'staff') navigate('/staff/dashboard')
    else if (role === 'manager') navigate('/manager/dashboard')
    else if (role === 'admin') navigate('/admin/customers')
    else if (role === 'super_admin') navigate('/super-admin/roles')
  }

  /** One-click demo login: select persona → instantly authenticate & navigate */
  const handleDemoSelect = (p: DemoPersona) => {
    if (!demoEnabled) return
    setSelectedRole(p.role)
    setIdentifier(p.phone)
    setPassword('demo-pass')
    loginAs(p.role)
    routeAfterLogin(p.role)
  }

  return (
    <div className="font-sans selection:bg-[#DCF5E2] selection:text-[#06472F]">

      {/* ============================================================ */}
      {/* MOBILE VIEW — locked to 100dvh, zero scroll                  */}
      {/* ============================================================ */}
      <div
        className="lg:hidden relative overflow-hidden bg-[#F7FAF8]"
        style={{ height: '100dvh', minHeight: '640px', maxHeight: '900px' }}
      >
        {/* Background SVG */}
        <img
          src="/assets/backgrounds/mobile_login_background.svg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
        />

        {/* Hero section — top 42% */}
        <div
          className="absolute top-0 left-0 right-0 z-10 px-5"
          style={{ height: '42%' }}
        >
          {/* Logo */}
          <div className="pt-6">
            <Link to="/">
              <img
                src="/assets/brand/otus_approved_green_logo.png"
                alt="OTUS Micro Finance Logo"
                className="h-14 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Hero row */}
          <div className="relative mt-3 h-full">
            {/* Left copy */}
            <div className="relative z-20 max-w-[55%]">
              <div className="w-9 h-[5px] bg-[#73C91B] rounded-full mb-3" />
              <h1 className="text-[22px] leading-[1.18] font-black text-[#053524] tracking-tight">
                Welcome to<br />
                OTUS Micro Finance
              </h1>
              <p className="mt-1.5 text-[13px] font-bold text-[#075B38] tracking-wide">
                Save &bull; Borrow &bull; Grow
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#526458] leading-snug max-w-[180px]">
                A trusted partner for individuals, traders and small businesses in Ghana.
              </p>
            </div>

            {/* Hero image — masked right + bottom */}
            <div
              className="absolute top-0 right-0 z-10 pointer-events-none"
              style={{
                width: '54%',
                transform: 'translateX(8%)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent 0%, black 22%, black 70%, transparent 100%), linear-gradient(to bottom, black 40%, transparent 100%)',
                WebkitMaskComposite: 'destination-in',
                maskImage:
                  'linear-gradient(to right, transparent 0%, black 22%, black 70%, transparent 100%), linear-gradient(to bottom, black 40%, transparent 100%)',
                maskComposite: 'intersect',
              }}
            >
              <img
                src="/assets/hero/ghanaian_market_trader.png"
                alt="Ghanaian Market Trader"
                className="w-full h-auto object-contain object-top"
                style={{ marginTop: '-4px' }}
              />
            </div>
          </div>
        </div>

        {/* Login card — anchored bottom 60% */}
        <div
          className="absolute left-0 right-0 bottom-0 z-20 overflow-y-auto"
          style={{ top: '39%' }}
        >
          <div className="bg-white rounded-t-[32px] border-t border-x border-[#E5EBE6] shadow-2xl mx-3 px-5 pt-5 pb-4 flex flex-col h-full">
            <div className="mb-3">
              <h2 className="text-[19px] font-black text-[#053524] tracking-tight leading-snug">
                Login to Your Account
              </h2>
              <p className="text-[11.5px] text-[#526458] mt-0.5 leading-snug">
                Access your savings, loans and transactions securely.
              </p>
            </div>

            <a href="/loan-calculator" className="mb-2 inline-block text-sm font-semibold text-[#075B38] underline">Loan calculator</a>
            <form onSubmit={handleLogin} className="flex flex-col gap-2.5">
              {loginError && <p role="alert" className="text-sm text-red-700">{loginError}</p>}
              {/* Phone */}
              <div className="flex items-center border border-[#DDE7DF] rounded-2xl px-3 py-[10px] bg-white focus-within:ring-2 focus-within:ring-[#075B38] focus-within:border-transparent transition-all gap-2">
                <Phone className="w-[17px] h-[17px] text-[#075B38] shrink-0" />
                <span className="text-[13px] font-bold text-[#14251B] pr-2.5 border-r border-[#DDE7DF] select-none whitespace-nowrap">
                  +233
                </span>
                <input
                  type="tel"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter phone number"
                  className="flex-1 text-[13px] bg-transparent text-[#14251B] placeholder:text-[#526458]/55 focus:outline-none min-w-0"
                />
              </div>

              {/* Password */}
              <div className="flex items-center border border-[#DDE7DF] rounded-2xl px-3 py-[10px] bg-white focus-within:ring-2 focus-within:ring-[#075B38] focus-within:border-transparent transition-all gap-2">
                <Lock className="w-[17px] h-[17px] text-[#075B38] shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="flex-1 text-[13px] bg-transparent text-[#14251B] placeholder:text-[#526458]/55 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#526458] hover:text-[#14251B] cursor-pointer shrink-0"
                  aria-label="Toggle password visibility"
                >
                  {showPassword
                    ? <Eye className="w-[17px] h-[17px]" />
                    : <EyeOff className="w-[17px] h-[17px]" />}
                </button>
              </div>

              {/* Forgot */}
              <div className="flex justify-end -mt-0.5">
                <button
                  type="button"
                  onClick={() => alert('Password recovery is verified in-branch with your Ghana Card.')}
                  className="text-[#075B38] font-bold text-[11px] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              {/* Login button */}
              <button
                type="submit"
                className="w-full py-[11px] rounded-2xl bg-[#075B38] hover:bg-[#05462A] text-white font-extrabold text-[14px] shadow-sm transition-all cursor-pointer"
              >
                Login
              </button>

              {/* Divider */}
              <div className="relative flex items-center">
                <div className="flex-1 border-t border-[#E5EBE6]" />
                <span className="px-3 text-[11px] text-[#526458] select-none font-medium">or</span>
                <div className="flex-1 border-t border-[#E5EBE6]" />
              </div>

              {/* Create account */}
              <Link
                to="/register"
                className="block w-full py-[10px] rounded-2xl border-2 border-[#075B38] text-[#075B38] hover:bg-[#F0FAF3] font-extrabold text-[13px] text-center transition-all cursor-pointer"
              >
                Create your account
              </Link>

              {/* ── Demo Panel (mobile — single column) ── */}
              <DemoPanel
                open={demoEnabled && showDemo}
                onToggle={() => setShowDemo((v) => !v)}
                onSelect={handleDemoSelect}
                activeRole={selectedRole}
                compact={true}
              />
            </form>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* DESKTOP VIEW — matches 01_login.png reference                */}
      {/* ============================================================ */}
      <div className="hidden lg:flex min-h-screen flex-col relative overflow-hidden bg-[#F7FBF8]">
        {/* Ambient background layers */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-multiply"
            style={{ backgroundImage: "url('/assets/backgrounds/04_soft_arcs.png')" }}
          />
          <img
            src="/assets/backgrounds/login_tailored_background.svg"
            alt=""
            className="w-full h-full object-cover object-bottom absolute inset-0"
          />
        </div>

        {/* Desktop Header */}
        <header className="w-full px-12 xl:px-20 py-3.5 flex items-center justify-between z-20 bg-white border-b border-[#E5EBE6] relative">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img
                src="/assets/brand/otus_approved_green_logo.png"
                alt="OTUS Micro Finance Logo"
                className="h-11 w-auto object-contain"
              />
            </Link>
            <span className="text-[#DDE7DF] font-light text-xl select-none">|</span>
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F0FAF3] border border-[#C6EBD1] text-[#075B38] text-xs font-semibold tracking-wide">
              Phase 1 – Single Branch
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm font-medium text-[#14251B]">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full overflow-hidden flex flex-col shrink-0 shadow-2xs border border-black/10">
                <span className="h-1/3 bg-[#CF0921] w-full block"></span>
                <span className="h-1/3 bg-[#FCD116] w-full flex items-center justify-center">
                  <span className="text-[8px] text-black leading-none font-bold">★</span>
                </span>
                <span className="h-1/3 bg-[#006B3F] w-full block"></span>
              </span>
              <span className="font-semibold text-sm text-[#14251B]">Ghana</span>
            </div>
            <span className="text-[#DDE7DF] font-light text-lg select-none">|</span>
            <div className="flex items-center gap-1.5 text-[#526458]">
              <MapPin className="w-4 h-4 text-[#075B38]" />
              <span className="text-sm">Accra, Ghana</span>
            </div>
          </div>
        </header>

        {/* Desktop Main Stage */}
        <main className="flex-1 w-full relative flex items-center z-10 py-6">
          {/* Left-edge Market Trader Portrait with organic green backdrop matching Image 1 */}
          <div className="absolute left-0 bottom-0 top-0 w-[35%] xl:w-[38%] pointer-events-none z-10 flex items-end">
            {/* Mint backdrop curve behind the woman */}
            <div className="absolute -left-12 bottom-0 w-full h-[95%] bg-gradient-to-tr from-[#DCF5E2]/80 via-[#EBF8EF]/60 to-transparent rounded-tr-[320px] rounded-br-[200px] pointer-events-none z-0" />
            
            {/* Portrait with tomatoes in basket at bottom left */}
            <div className="relative z-10 w-full h-full max-h-[720px] flex items-end">
              <img
                src="/assets/hero/ghanaian_market_trader.png"
                alt="Ghanaian Market Trader"
                className="w-full h-full object-contain object-bottom-left"
                style={{
                  maskImage: 'linear-gradient(to right, black 80%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to right, black 80%, transparent 100%)',
                }}
              />
            </div>
          </div>

          {/* Center + Right Content Container */}
          <div className="w-full max-w-[1440px] mx-auto px-8 xl:px-16 flex items-center justify-between gap-8 relative z-20">
            {/* Center Value Proposition */}
            <div className="ml-[34%] xl:ml-[37%] space-y-6 text-left max-w-[420px] xl:max-w-[460px]">
              <div>
                <h1 className="text-[38px] xl:text-[44px] font-black text-[#053524] tracking-tight leading-[1.1]">
                  Welcome to<br />
                  OTUS Micro Finance
                </h1>
                <div className="mt-2.5">
                  <svg width="130" height="14" viewBox="0 0 130 15" fill="none">
                    <path d="M3 10.5C38 2.5 92 2.5 127 11.5" stroke="#73C91B" strokeWidth="4.5" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>

              <p className="text-[15px] text-[#526458] leading-relaxed">
                Simple and trusted financial services that empower individuals and small businesses across Ghana.
              </p>

              {/* 3 Green Highlight Cards matching Image 1 */}
              <div className="space-y-3.5 pt-1">
                {[
                  {
                    label: 'Access Loans',
                    sub: 'Grow your business',
                    icon: (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <ellipse cx="12" cy="6" rx="8" ry="3"/>
                        <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6"/>
                        <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/>
                      </svg>
                    ),
                  },
                  {
                    label: 'Build Savings',
                    sub: 'Secure your future',
                    icon: (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                    ),
                  },
                  {
                    label: 'Manage Finances',
                    sub: 'Track and stay in control',
                    icon: (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10"/>
                        <line x1="12" y1="20" x2="12" y2="4"/>
                        <line x1="6" y1="20" x2="6" y2="14"/>
                        <path d="m3 11 5-5 4 4 8-8"/>
                      </svg>
                    ),
                  },
                ].map(({ label, sub, icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#F0FAF3]/90 border border-[#D5EFE0] hover:bg-[#E8F7ED] transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#DCF5E2] flex items-center justify-center shrink-0 text-[#075B38] shadow-2xs">
                      {icon}
                    </div>
                    <div>
                      <div className="font-bold text-[14px] text-[#14251B] leading-snug">{label}</div>
                      <div className="text-xs text-[#526458] mt-0.5">{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Desktop Login Card */}
            <div className="w-[420px] xl:w-[450px] shrink-0">
              <div className="w-full bg-white rounded-[32px] border border-[#E5EBE6] shadow-[0_20px_50px_rgba(7,91,56,0.08)] p-8 xl:p-9 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-[26px] font-black text-[#053524] tracking-tight leading-tight">
                    Welcome Back to<br />
                    OTUS Micro Finance
                  </h2>
                  <p className="text-sm text-[#526458] leading-relaxed">
                    Sign in to access your account and continue managing your finances.
                  </p>
                </div>

                <a href="/loan-calculator" className="mb-2 inline-block text-sm font-semibold text-[#075B38] underline">Loan calculator</a>
            <form onSubmit={handleLogin} className="space-y-4">
                  {loginError && <p role="alert" className="text-sm text-red-700">{loginError}</p>}
                  {/* Email / Phone */}
                  <div>
                    <label className="block text-xs font-bold text-[#14251B] mb-1.5">
                      Email or Phone Number
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <UserIcon className="w-4 h-4 text-[#526458]" />
                      </div>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Enter your email or phone number"
                        className="block w-full pl-10 pr-4 py-3 text-sm border border-[#DDE7DF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#075B38] focus:border-transparent bg-white text-[#14251B] placeholder:text-[#526458]/50 transition-colors"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-xs font-bold text-[#14251B] mb-1.5">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Lock className="w-4 h-4 text-[#526458]" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="block w-full pl-10 pr-10 py-3 text-sm border border-[#DDE7DF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#075B38] focus:border-transparent bg-white text-[#14251B] placeholder:text-[#526458]/50 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#526458] hover:text-[#14251B] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Sign In */}
                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-xl bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-sm shadow-sm transition-all cursor-pointer"
                  >
                    Sign In
                  </button>

                  {/* Create account */}
                  <div className="bg-[#F0FAF3] border border-[#DCF5E2] rounded-xl py-3 px-4 text-center text-xs text-[#526458]">
                    Don't have an account?{' '}
                    <Link to="/register" className="font-bold text-[#075B38] hover:underline">
                      Create Account
                    </Link>
                  </div>

                  {/* Demo Panel */}
                  <DemoPanel
                    open={demoEnabled && showDemo}
                    onToggle={() => setShowDemo((v) => !v)}
                    onSelect={handleDemoSelect}
                    activeRole={selectedRole}
                    compact={false}
                  />
                </form>
              </div>
            </div>
          </div>
        </main>

        {/* Desktop bottom atmospheric waves & Accra Independence Arch (anchored at bottom) */}
        <div className="absolute bottom-0 inset-x-0 h-28 pointer-events-none z-0 overflow-hidden">
          <svg viewBox="0 0 1440 140" preserveAspectRatio="none" className="w-full h-full" fill="none">
            <path d="M0,140 L0,80 Q200,40 420,70 Q640,100 860,65 Q1100,30 1440,75 L1440,140 Z" fill="#EBF5EE" fillOpacity="0.5" />
            <path d="M0,140 L0,100 Q260,60 520,85 Q780,110 1040,80 Q1240,60 1440,95 L1440,140 Z" fill="#DCF0E2" fillOpacity="0.65" />
            <g transform="translate(560, 20)" fill="#B5DBC0" opacity="0.85">
              <rect x="75" y="4" width="8" height="8" rx="1" /><polygon points="79,0 82,8 76,8" />
              <rect x="52" y="12" width="54" height="6" rx="1" /><rect x="46" y="18" width="66" height="8" rx="1.5" />
              <rect x="48" y="26" width="16" height="50" /><rect x="94" y="26" width="16" height="50" />
              <path d="M64,26 Q79,15 94,26" fill="none" stroke="#B5DBC0" strokeWidth="4" />
              <rect x="120" y="38" width="14" height="38" opacity="0.6" />
              <rect x="138" y="48" width="22" height="28" opacity="0.5" />
              <rect x="165" y="42" width="18" height="34" opacity="0.4" />
              <rect x="22" y="44" width="18" height="32" opacity="0.5" />
              <rect x="2" y="52" width="16" height="24" opacity="0.4" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
