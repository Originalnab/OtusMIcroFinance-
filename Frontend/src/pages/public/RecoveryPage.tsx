import { PageHero } from '../../components/common/PageHero'
import React, { useState } from 'react'
import { redeemRecovery } from '../../services/api'
import { formControl, primaryAction } from '../../components/common/Workspace'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/common/BrandLogo'
import { ShieldAlert, PhoneCall, Building2, ArrowLeft } from 'lucide-react'

export const RecoveryPage: React.FC = () => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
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

        <PageHero image="07-customer-service" title="Account recovery" caption="Get help signing back in to your account." />

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FEF3C7] border border-[#FDE68A] text-[#8A5100] rounded-full text-xs font-bold">
            <ShieldAlert className="w-4 h-4" /> Account support
          </div>
          <p className="text-xs sm:text-sm text-[#526458] leading-relaxed">
            Contact the branch if you forgot your password, changed your phone number, or your access was disabled. Staff will check your identity before helping you regain access.
          </p>
        </div>

        {done ? <p role="status">Password saved. You can now sign in with your new password.</p> :
          <form className="space-y-3 rounded-lg border p-4" onSubmit={async (event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            setBusy(true)
            setError('')
            try {
              await redeemRecovery(String(data.get('code') ?? '').trim(), String(data.get('password') ?? ''))
              setDone(true)
            } catch (failure) { setError((failure as Error).message) }
            finally { setBusy(false) }
          }}>
            <h2 className="font-semibold">Use a code from the branch</h2>
            <label className="block">Recovery code<input className={formControl} name="code" autoComplete="one-time-code" required disabled={busy} /></label>
            <label className="block">New password<input className={formControl} name="password" type="password" minLength={12} maxLength={128}
              autoComplete="new-password" required disabled={busy} /></label>
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <button className={primaryAction} disabled={busy}>{busy ? 'Saving...' : 'Set new password'}</button>
          </form>}
        <div className="space-y-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6] space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#075B38]">
              <Building2 className="w-4 h-4" /> Visit your branch
            </div>
            <p className="text-xs text-[#14251B] leading-relaxed">
              Bring your Ghana Card. Staff will check your identity and explain how to regain access.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14251B]">
              <PhoneCall className="w-4 h-4 text-[#075B38]" /> Contact your assigned field officer
            </div>
            <p className="text-xs text-[#526458] leading-relaxed">
              If you have an assigned field officer, ask them how to reach the branch team for account support.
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
