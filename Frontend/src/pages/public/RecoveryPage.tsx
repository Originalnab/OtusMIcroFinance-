import React from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/common/BrandLogo'
import { ShieldAlert, PhoneCall, Building2, ArrowLeft } from 'lucide-react'

export const RecoveryPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAF9] flex flex-col justify-center py-8 px-4 sm:px-6">
      <div className="max-w-xl w-full mx-auto bg-white rounded-2xl shadow-sm border border-[#DDE7DF] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#DDE7DF] pb-4">
          <BrandLogo size="md" />
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075B38] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FEF3C7] border border-[#FDE68A] text-[#8A5100] rounded-full text-xs font-bold">
            <ShieldAlert className="w-4 h-4" /> Phase 1 Security Policy
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#14251B]">
            Account Recovery & Access Assistance
          </h2>
          <p className="text-xs sm:text-sm text-[#526458] leading-relaxed">
            To protect your financial balances against SIM-swap attacks and unauthorized takeover, OTUS Micro Finance does not send one-time recovery codes via SMS in Phase 1.
          </p>
        </div>

        <div className="space-y-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6] space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#075B38]">
              <Building2 className="w-4 h-4" /> Option 1: In-Person Branch Assistance
            </div>
            <p className="text-xs text-[#14251B] leading-relaxed">
              Visit our Accra Central Branch (Opposite Kejetia Line, Makola Market) with your physical Ghana Card. Our operations officer will verify your biometric identity and reset your credentials under maker-checker supervision.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14251B]">
              <PhoneCall className="w-4 h-4 text-[#075B38]" /> Option 2: Contact Your Assigned Field Officer
            </div>
            <p className="text-xs text-[#526458] leading-relaxed">
              If you are an active market Susu contributor, contact your verified field officer during their morning collection round. They will submit an identity verification request directly to the branch manager.
            </p>
            <p className="text-xs font-semibold text-[#075B38]">
              Branch Hotline: +233 (0) 30 299 8811 (8:00 AM – 5:00 PM GMT)
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DDE7DF] flex items-center justify-between">
          <Link
            to="/login"
            className="w-full py-2.5 px-4 text-center rounded-xl bg-[#075B38] hover:bg-[#06472F] text-white font-bold text-xs shadow-xs"
          >
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  )
}
