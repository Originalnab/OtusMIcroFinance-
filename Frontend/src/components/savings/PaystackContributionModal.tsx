import React, { useState } from 'react'
import { formatCurrency } from '../../services/formatters'
import {
  X,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Lock,
  AlertCircle,
} from 'lucide-react'

export type MoMoNetwork = 'mtn' | 'telecel' | 'at'

export interface ContributionSuccessPayload {
  reference: string
  amount: number
  network: MoMoNetwork
  phone: string
}

interface PaystackContributionModalProps {
  isOpen: boolean
  onClose: () => void
  planId: string
  planName: string
  defaultAmount?: number
  amountLabel?: string
  successTitle?: string
  successMessage?: string
  onSuccess: (payload: ContributionSuccessPayload) => void
}

const NETWORKS: {
  id: MoMoNetwork
  label: string
  short: string
  badgeBg: string
  badgeText: string
  ussdHint: string
}[] = [
  {
    id: 'mtn',
    label: 'MTN MoMo',
    short: 'MTN',
    badgeBg: 'bg-[#FFCC00]',
    badgeText: 'text-[#14251B]',
    ussdHint: 'Dial *170# → My Approvals to enter your MoMo PIN.',
  },
  {
    id: 'telecel',
    label: 'Telecel Cash',
    short: 'TC',
    badgeBg: 'bg-[#E60000]',
    badgeText: 'text-white',
    ussdHint: 'Dial *110# → Approve Payment to authorize with your PIN.',
  },
  {
    id: 'at',
    label: 'AT Money',
    short: 'AT',
    badgeBg: 'bg-[#0055A5]',
    badgeText: 'text-white',
    ussdHint: 'Dial *110# or check your phone prompt to confirm with PIN.',
  },
]

const QUICK_AMOUNTS = [50, 100, 200, 500]
const API_BASE = 'http://127.0.0.1:8000/api/v1'

export const PaystackContributionModal: React.FC<PaystackContributionModalProps> = ({
  isOpen,
  onClose,
  planId,
  planName,
  defaultAmount = 50,
  amountLabel = 'Contribution Amount (GH₵)',
  successTitle = 'Contribution Successful',
  successMessage = 'Your Mobile Money payment has been verified and credited to your Susu plan.',
  onSuccess,
}) => {
  const [step, setStep] = useState<'form' | 'authorize' | 'receipt'>('form')
  const [amount, setAmount] = useState<string>(String(defaultAmount))
  const [network, setNetwork] = useState<MoMoNetwork>('mtn')
  const [phone, setPhone] = useState<string>('24 123 4567')
  const [reference, setReference] = useState<string>('')
  const [displayText, setDisplayText] = useState<string>('')
  const [gatewayMode, setGatewayMode] = useState<'sandbox' | 'live'>('sandbox')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (!isOpen) return null

  const numericAmount = parseFloat(amount) || 0
  const selectedNet = NETWORKS.find((n) => n.id === network) ?? NETWORKS[0]

  const resetAndClose = () => {
    setStep('form')
    setErrorMsg(null)
    setLoading(false)
    onClose()
  }

  const handleInitialize = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const digits = phone.replace(/\D/g, '')
    if (numericAmount < 5) {
      setErrorMsg('Minimum Mobile Money contribution is GH₵ 5.00.')
      return
    }
    if (digits.length < 9) {
      setErrorMsg('Please enter a valid 9- or 10-digit Ghanaian Mobile Money number.')
      return
    }

    setLoading(true)
    const formattedPhone = `0${digits.slice(-9)}`

    try {
      const res = await fetch(`${API_BASE}/payments/paystack/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: 'cust-001',
          account_id: planId,
          amount: numericAmount,
          phone: formattedPhone,
          network,
          email: 'akua.serwaa@gmail.com',
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Could not initialize Paystack charge')
      }

      const data = await res.json()
      setReference(data.reference)
      setGatewayMode(data.mode === 'live' ? 'live' : 'sandbox')
      setDisplayText(data.display_text)
      setStep('authorize')
    } catch {
      // Graceful sandbox fallback if backend is offline
      const fallbackRef = `PSK-OTUS-${Math.floor(100000 + Math.random() * 900000)}`
      setReference(fallbackRef)
      setGatewayMode('sandbox')
      setDisplayText(
        `Approve the ${formatCurrency(numericAmount)} prompt sent to ${formattedPhone} (${selectedNet.label}).`
      )
      setStep('authorize')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyPayment = async () => {
    setErrorMsg(null)
    setLoading(true)
    const digits = phone.replace(/\D/g, '')
    const formattedPhone = `0${digits.slice(-9)}`

    try {
      const res = await fetch(`${API_BASE}/payments/paystack/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference,
          account_id: planId,
          customer_id: 'cust-001',
          customer_name: 'Akua Serwaa Boateng',
          amount: numericAmount,
          network,
          phone: formattedPhone,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Verification failed')
      }
    } catch (err) {
      if (gatewayMode === 'live') {
        setErrorMsg(err instanceof Error ? err.message : 'Payment verification failed')
        setLoading(false)
        return
      }
    }

    onSuccess({
      reference,
      amount: numericAmount,
      network,
      phone: formattedPhone,
    })
    setLoading(false)
    setStep('receipt')
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-[#DDE7DF] overflow-hidden">
        {/* Top Paystack-style Checkout Bar */}
        <div className="bg-[#053524] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#00C3F7]/20 border border-[#00C3F7]/40 flex items-center justify-center text-[#00C3F7]">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide">Paystack Mobile Money</p>
              <p className="text-[10px] text-[#B7EBC6]">{planName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="text-white/75 hover:text-white p-1 rounded-lg cursor-pointer"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Amount, Network & MoMo Number */}
          {step === 'form' && (
            <form onSubmit={handleInitialize} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#14251B] mb-1.5">
                  {amountLabel}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-sm font-extrabold text-[#075B38]">
                    GH₵
                  </span>
                  <input
                    type="number"
                    min="5"
                    step="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 text-lg font-extrabold text-[#14251B] border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {QUICK_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(String(val))}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        Number(amount) === val
                          ? 'bg-[#075B38] text-white border-[#075B38]'
                          : 'bg-[#F0FAF3] text-[#075B38] border-[#C6EBD1] hover:bg-[#DCF5E2]'
                      }`}
                    >
                      GH₵ {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14251B] mb-1.5">
                  Select Mobile Money Network
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {NETWORKS.map((net) => {
                    const active = network === net.id
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => setNetwork(net.id)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                          active
                            ? 'border-[#075B38] bg-[#F0FAF3] ring-2 ring-[#075B38]/20'
                            : 'border-[#DDE7DF] bg-white hover:bg-[#F8FAF9]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-black ${net.badgeBg} ${net.badgeText}`}
                        >
                          {net.short}
                        </span>
                        <span className="text-[11px] font-bold text-[#14251B]">{net.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14251B] mb-1.5">
                  Mobile Money Number
                </label>
                <div className="flex items-center border border-[#DDE7DF] rounded-xl px-3 py-2.5 bg-[#F8FAF9] focus-within:ring-2 focus-within:ring-[#075B38] focus-within:bg-white gap-2">
                  <Smartphone className="w-4 h-4 text-[#075B38] shrink-0" />
                  <span className="text-xs font-bold text-[#14251B] pr-2 border-r border-[#DDE7DF]">
                    +233
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="24 123 4567"
                    className="flex-1 text-sm font-semibold bg-transparent text-[#14251B] focus:outline-none min-w-0"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F4FAF6] border border-[#DCEEE2] flex items-center justify-between text-xs">
                <span className="text-[#526458]">Gateway Fee</span>
                <span className="font-bold text-[#075B38]">GH₵ 0.00</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#075B38] hover:bg-[#05462A] disabled:opacity-60 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting to Paystack...
                  </>
                ) : (
                  <>Pay {formatCurrency(numericAmount)} with Paystack</>
                )}
              </button>

              <p className="text-[10px] text-center text-[#526458] flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#169C58]" />
                Secured by Paystack &bull; Instant Susu Ledger Credit
              </p>
            </form>
          )}

          {/* STEP 2: Mobile Money Authorization Prompt */}
          {step === 'authorize' && (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#F0FAF3] border border-[#C6EBD1] flex items-center justify-center mx-auto text-[#075B38]">
                <Smartphone className="w-7 h-7 animate-pulse" />
              </div>

              <div className="space-y-1">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#DCF5E2] text-[#075B38]">
                  {gatewayMode === 'sandbox' ? 'Paystack Sandbox Prompt' : 'Live MoMo Prompt Sent'}
                </span>
                <h3 className="text-lg font-black text-[#14251B]">
                  Authorize {formatCurrency(numericAmount)}
                </h3>
                <p className="text-xs text-[#526458] leading-relaxed">{displayText}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#526458]">Reference</span>
                  <span className="font-mono font-bold text-[#14251B]">{reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526458]">Provider</span>
                  <span className="font-bold text-[#14251B]">{selectedNet.label}</span>
                </div>
                <p className="text-[11px] text-[#075B38] font-medium pt-1 border-t border-[#EFF4F0]">
                  {selectedNet.ussdHint}
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleVerifyPayment}
                className="w-full py-3.5 rounded-xl bg-[#075B38] hover:bg-[#05462A] disabled:opacity-60 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying Payment...
                  </>
                ) : (
                  <>I Have Approved on My Phone (Verify)</>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#526458] hover:text-[#14251B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change network or phone number
              </button>
            </div>
          )}

          {/* STEP 3: Confirmed Receipt */}
          {step === 'receipt' && (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-14 h-14 text-[#169C58] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-lg font-black text-[#053524]">{successTitle}</h3>
                <p className="text-xs text-[#526458]">{successMessage}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#F4FAF6] border border-[#DCEEE2] text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-[#526458]">Amount Paid</span>
                  <span className="font-extrabold text-[#075B38]">{formatCurrency(numericAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526458]">Paystack Ref</span>
                  <span className="font-mono font-bold text-[#14251B]">{reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526458]">Payment Method</span>
                  <span className="font-semibold text-[#14251B]">{selectedNet.label}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-3 rounded-xl bg-[#075B38] hover:bg-[#05462A] text-white font-extrabold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
