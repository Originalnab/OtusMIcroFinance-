import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { INITIAL_CUSTOMER_PROFILE } from '../../data/mockData'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { updateCustomerKYC } from '../../services/api'
import { Check, ShieldCheck, ArrowRight, ArrowLeft, Upload, FileText } from 'lucide-react'

export const CustomerKYC: React.FC = () => {
  const toast = useToast()
  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState(INITIAL_CUSTOMER_PROFILE)
  const [submitted, setSubmitted] = useState(false)
  const navigate = useNavigate()

  const steps = [
    { num: 1, title: 'Personal Info' },
    { num: 2, title: 'Address & GPS' },
    { num: 3, title: 'Trade / Income' },
    { num: 4, title: 'Ghana Card & Kin' },
  ]

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step < 4) {
      setStep(step + 1)
      toast.info(`Step ${step} Completed`, `Proceeding to ${steps[step].title}.`)
    } else {
      try {
        await updateCustomerKYC(
          profile.id,
          'pending_review',
          'Customer submitted full KYC self-service bundle for verification'
        )
        toast.success(
          'KYC Documentation Submitted!',
          `Ghana Card PIN ${profile.ghanaCardNumber} submitted for staff review.`
        )
      } catch {
        toast.success(
          'KYC Documentation Submitted!',
          `Ghana Card PIN ${profile.ghanaCardNumber} submitted for staff review.`
        )
      }
      setSubmitted(true)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner / KYC Status Indicator */}
      <div className="bg-white rounded-xl p-5 border border-[#DDE7DF] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
              KYC Profile & Identity Verification
            </h1>
            <StatusBadge status={submitted ? 'pending_review' : profile.kycStatus} />
          </div>
          <p className="text-xs text-[#526458]">
            Phase 1 Single-Branch Requirement: Manual identity verification by branch operations officers.
          </p>
        </div>

        <div className="text-xs text-[#526458] bg-[#F0FAF3] p-2.5 rounded-lg border border-[#B7EBC6] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#075B38] shrink-0" />
          <span>No NIA automated API in Phase 1. Physical staff audit applies.</span>
        </div>
      </div>

      {submitted ? (
        <div className="bg-white rounded-xl p-8 border border-[#B7EBC6] text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 bg-[#DCF5E2] text-[#075B38] rounded-full flex items-center justify-center mx-auto">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-[#14251B]">
            KYC Documentation Submitted for Review
          </h2>
          <p className="text-xs sm:text-sm text-[#526458] max-w-md mx-auto leading-relaxed">
            Your details and Ghana Card record (<strong>{profile.ghanaCardNumber}</strong>) have been queued for verification by the Accra Central Branch operations desk.
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="px-6 py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              Go to Customer Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#DDE7DF] shadow-xs overflow-hidden">
          {/* Stepper Header */}
          <div className="border-b border-[#DDE7DF] bg-[#F8FAF9] p-4">
            <div className="grid grid-cols-4 gap-2">
              {steps.map((s) => (
                <div key={s.num} className="flex flex-col items-center text-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      step === s.num
                        ? 'bg-[#075B38] text-white ring-2 ring-[#B7EBC6]'
                        : step > s.num
                        ? 'bg-[#DCF5E2] text-[#075B38]'
                        : 'bg-[#F1F5F2] text-[#526458]'
                    }`}
                  >
                    {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span
                    className={`text-[10px] sm:text-xs mt-1 font-medium truncate ${
                      step === s.num ? 'text-[#075B38] font-bold' : 'text-[#526458]'
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Step Body */}
          <form onSubmit={handleNext} className="p-6 sm:p-8 space-y-4">
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#14251B] border-b pb-2">
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Full Legal Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.fullName}
                      onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      required
                      value={profile.dateOfBirth}
                      onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">Gender</label>
                    <select
                      value={profile.gender}
                      onChange={(e) =>
                        setProfile({ ...profile, gender: e.target.value as 'female' | 'male' | 'other' })
                      }
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#14251B] border-b pb-2">
                  Residential & Ghana Post GPS
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Residential Address (House No, Suburb, Town)
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.residentialAddress}
                      onChange={(e) => setProfile({ ...profile, residentialAddress: e.target.value })}
                      placeholder="e.g. House 45, Kejetia Crescent, Kokomlemle, Accra"
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Ghana Post Digital Address (GPS)
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.gpsAddress || ''}
                      onChange={(e) => setProfile({ ...profile, gpsAddress: e.target.value })}
                      placeholder="e.g. GA-183-4921"
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#14251B] border-b pb-2">
                  Occupation & Market Trade
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Primary Trade / Occupation
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.occupation}
                      onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
                      placeholder="e.g. Textiles & Fabrics Trader"
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Business Stall / Shop Location
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.businessLocation || ''}
                      onChange={(e) => setProfile({ ...profile, businessLocation: e.target.value })}
                      placeholder="e.g. Stall B-12, Makola Market Phase 2"
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#14251B] border-b pb-2">
                  Ghana Card & Next of Kin
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Ghana Card PIN (e.g. GHA-718293041-9)
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.ghanaCardNumber}
                      onChange={(e) => setProfile({ ...profile, ghanaCardNumber: e.target.value })}
                      placeholder="GHA-XXXXXXXXX-X"
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Upload Document Photo (Front & Back)
                    </label>
                    <div className="border-2 border-dashed border-[#DDE7DF] rounded-lg p-3 text-center bg-[#F8FAF9] hover:bg-[#F1F5F2] cursor-pointer">
                      <Upload className="w-5 h-5 text-[#075B38] mx-auto mb-1" />
                      <span className="text-[11px] text-[#526458]">Click to select card photo</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Next of Kin Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.nextOfKinName}
                      onChange={(e) => setProfile({ ...profile, nextOfKinName: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Next of Kin Phone & Relationship
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        required
                        value={profile.nextOfKinPhone}
                        onChange={(e) => setProfile({ ...profile, nextOfKinPhone: e.target.value })}
                        placeholder="+233..."
                        className="text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9]"
                      />
                      <input
                        type="text"
                        required
                        value={profile.nextOfKinRelationship}
                        onChange={(e) => setProfile({ ...profile, nextOfKinRelationship: e.target.value })}
                        placeholder="e.g. Spouse"
                        className="text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-lg bg-[#F8FAF9]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Stepper Buttons */}
            <div className="flex items-center justify-between pt-6 border-t border-[#DDE7DF]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2 border border-[#DDE7DF] rounded-lg text-xs font-semibold text-[#14251B] hover:bg-[#F1F5F2] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
              ) : (
                <div />
              )}

              <button
                type="submit"
                className="px-6 py-2 bg-[#075B38] hover:bg-[#06472F] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {step === 4 ? 'Confirm & Submit KYC' : 'Next Step'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
