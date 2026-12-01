import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandLogo } from '../../components/common/BrandLogo'
import { useAuth } from '../../context/AuthContext'
import { User, Phone, Lock, ArrowRight, ShieldCheck, Check } from 'lucide-react'

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [consented, setConsented] = useState(true)
  const { loginAs } = useAuth()
  const navigate = useNavigate()

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault()
    // In Phase 1 MVP, registration enters account as customer then navigates to KYC profile step
    loginAs('customer')
    navigate('/customer/kyc')
  }

  return (
    <div className="min-h-screen bg-[#F8FAF9] flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto bg-white rounded-2xl shadow-md border border-[#DDE7DF] overflow-hidden flex flex-col lg:flex-row">
        {/* Left Side: Ghana Independence Arch & Brand Overview */}
        <div className="lg:w-1/2 bg-[#053524] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            <img
              src="/assets/hero/independence_arch_ghana.png"
              alt="Independence Arch Ghana"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="relative z-10 space-y-6">
            <div className="bg-white/90 p-2.5 rounded-xl inline-block shadow-sm">
              <BrandLogo size="md" />
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F0FAF3]">
                Join OTUS Micro Finance
              </h2>
              <p className="text-xs sm:text-sm text-[#B7EBC6] leading-relaxed">
                Take the first step toward guaranteed daily Susu savings and business expansion credit.
              </p>
            </div>

            <div className="space-y-3 text-xs text-white/90">
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#73C91B] shrink-0 mt-0.5" />
                <span>
                  <strong>Step 1:</strong> Secure account registration with phone & password.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#73C91B] shrink-0 mt-0.5" />
                <span>
                  <strong>Step 2:</strong> Simple KYC profile entry with Ghana Card details.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#73C91B] shrink-0 mt-0.5" />
                <span>
                  <strong>Step 3:</strong> Manual verification by Accra Central Branch officers.
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-white/10 text-[11px] text-[#86DBA0] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#73C91B]" />
            <span>Regulated single-branch trial under Bank of Ghana sandbox standards.</span>
          </div>
        </div>

        {/* Right Side: Registration Form */}
        <div className="lg:w-1/2 p-6 sm:p-8 flex flex-col justify-between bg-white">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-[#14251B]">Create Account</h3>
              <span className="text-xs text-[#526458] font-medium">Free & Instant</span>
            </div>

            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#14251B] mb-1">
                  Full Name (as on Ghana Card)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#526458]">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Akua Serwaa Boateng"
                    className="block w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-[#DDE7DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075B38] bg-[#F8FAF9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14251B] mb-1">
                  Ghanaian Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#526458]">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +233 24 123 4567"
                    className="block w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-[#DDE7DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075B38] bg-[#F8FAF9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14251B] mb-1">
                  Email Address <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. akua@example.com"
                  className="block w-full px-3 py-2 text-xs sm:text-sm border border-[#DDE7DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075B38] bg-[#F8FAF9]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 chars"
                    className="block w-full px-3 py-2 text-xs sm:text-sm border border-[#DDE7DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075B38] bg-[#F8FAF9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">Confirm</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="block w-full px-3 py-2 text-xs sm:text-sm border border-[#DDE7DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075B38] bg-[#F8FAF9]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 pt-1 text-xs text-[#526458] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={consented}
                  onChange={(e) => setConsented(e.target.checked)}
                  className="rounded border-[#DDE7DF] text-[#075B38] focus:ring-[#075B38] mt-0.5"
                />
                <span>
                  I confirm my details are accurate and agree to manual branch KYC review under OTUS policies.
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#075B38] hover:bg-[#06472F] text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                Create Account & Continue to KYC
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-5 pt-4 border-t border-[#DDE7DF] flex items-center justify-between text-xs text-[#526458]">
            <span>Already have an account?</span>
            <Link to="/login" className="font-bold text-[#075B38] hover:underline">
              Sign In Instead
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
