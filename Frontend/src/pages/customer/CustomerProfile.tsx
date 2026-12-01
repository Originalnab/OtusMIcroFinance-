import React, { useState } from 'react'
import { INITIAL_CUSTOMER_PROFILE } from '../../data/mockData'
import { StatusBadge } from '../../components/common/StatusBadge'
import { formatDate } from '../../services/formatters'
import { useToast } from '../../context/ToastContext'
import { updateCustomer } from '../../services/api'
import { User, Phone, MapPin, Briefcase, ShieldCheck, HeartHandshake, Building2, Edit3, Check } from 'lucide-react'

export const CustomerProfile: React.FC = () => {
  const toast = useToast()
  const [profile, setProfile] = useState(INITIAL_CUSTOMER_PROFILE)
  const [isEditing, setIsEditing] = useState(false)
  const [phone, setPhone] = useState(profile.phone)
  const [businessLocation, setBusinessLocation] = useState(profile.businessLocation)
  const [residentialAddress, setResidentialAddress] = useState(profile.residentialAddress)
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await updateCustomer(profile.id, {
        phone,
        business_location: businessLocation,
        residential_address: residentialAddress,
      })
      setProfile((prev) => ({
        ...prev,
        phone,
        businessLocation,
        residentialAddress,
      }))
      setIsEditing(false)
      toast.success('Profile Saved', 'Customer details successfully updated in database.')
    } catch {
      setProfile((prev) => ({
        ...prev,
        phone,
        businessLocation,
        residentialAddress,
      }))
      setIsEditing(false)
      toast.success('Profile Updated', 'Customer profile details updated locally.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#075B38] shrink-0">
            <img
              src={profile.ghanaCardImageFront || '/assets/hero/ghanaian_market_trader.png'}
              alt={profile.fullName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">{profile.fullName}</h1>
              <StatusBadge status={profile.kycStatus} label="Verified Manual KYC" />
            </div>
            <p className="text-xs text-[#526458] font-mono mt-1">
              Account: {profile.accountNumber} • Member since {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>

        <div>
          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-4 py-2 bg-[#075B38] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 hover:bg-[#06472F] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-2 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-[#F0FAF3] border border-[#B7EBC6] text-[#075B38] font-bold text-xs rounded-xl flex items-center gap-1.5 hover:bg-[#DCF5E2] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Identification */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#14251B] flex items-center gap-2 border-b pb-2">
            <User className="w-4 h-4 text-[#075B38]" /> Personal & Ghana Card Details
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#526458] block">Ghana Card PIN</span>
              <span className="font-mono font-bold text-sm text-[#075B38]">{profile.ghanaCardNumber}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Phone Number</span>
              {isEditing ? (
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-lg text-xs"
                />
              ) : (
                <span className="font-semibold text-[#14251B]">{profile.phone}</span>
              )}
            </div>
            <div>
              <span className="text-[#526458] block">Email</span>
              <span className="text-[#14251B]">{profile.email || 'N/A'}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Date of Birth / Gender</span>
              <span className="text-[#14251B]">{formatDate(profile.dateOfBirth)} ({profile.gender})</span>
            </div>
          </div>
        </div>

        {/* Business & Location */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#14251B] flex items-center gap-2 border-b pb-2">
            <Briefcase className="w-4 h-4 text-[#075B38]" /> Trade & Location
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#526458] block">Occupation</span>
              <span className="font-semibold text-[#14251B]">{profile.occupation}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Business / Stall Location</span>
              {isEditing ? (
                <input
                  type="text"
                  value={businessLocation}
                  onChange={(e) => setBusinessLocation(e.target.value)}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-lg text-xs"
                />
              ) : (
                <span className="text-[#14251B]">{profile.businessLocation}</span>
              )}
            </div>
            <div>
              <span className="text-[#526458] block">Residential Address</span>
              {isEditing ? (
                <input
                  type="text"
                  value={residentialAddress}
                  onChange={(e) => setResidentialAddress(e.target.value)}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-lg text-xs"
                />
              ) : (
                <span className="text-[#14251B]">{profile.residentialAddress}</span>
              )}
            </div>
            <div>
              <span className="text-[#526458] block">Ghana Post GPS</span>
              <span className="font-mono font-bold text-[#075B38]">{profile.gpsAddress}</span>
            </div>
          </div>
        </div>

        {/* Next of Kin */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#14251B] flex items-center gap-2 border-b pb-2">
            <HeartHandshake className="w-4 h-4 text-[#075B38]" /> Next of Kin
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[#526458] block">Name</span>
              <span className="font-semibold text-[#14251B]">{profile.nextOfKinName}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Relationship</span>
              <span className="text-[#14251B]">{profile.nextOfKinRelationship}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Contact Phone</span>
              <span className="text-[#14251B]">{profile.nextOfKinPhone}</span>
            </div>
          </div>
        </div>

        {/* Assigned Branch & Officer */}
        <div className="bg-[#F0FAF3] rounded-2xl p-6 border border-[#B7EBC6] space-y-4">
          <h2 className="text-sm font-bold text-[#075B38] flex items-center gap-2 border-b border-[#B7EBC6]/60 pb-2">
            <Building2 className="w-4 h-4" /> Servicing Branch & Officer
          </h2>
          <div className="space-y-3 text-xs text-[#14251B]">
            <div>
              <span className="text-[#526458] block">Branch</span>
              <span className="font-bold">{profile.branchName}</span>
            </div>
            <div>
              <span className="text-[#526458] block">Assigned Field Officer</span>
              <span className="font-bold text-[#075B38]">{profile.assignedOfficerName}</span>
            </div>
            <div className="pt-2 text-[11px] text-[#526458]">
              Phase 1 Single-Branch Protocol: Changes to contact info require branch officer review.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
