import { WorkspaceDialog, primaryAction, secondaryAction } from '../../components/common/Workspace'
import { WorkspaceHeader } from '../../components/common/Workspace'
import React, { useRef, useState, useEffect } from 'react'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  Search,
  Phone,
  MapPin,
  Briefcase,
  UserCheck,
  RefreshCw,
  Coins,
  Banknote,
  CheckCircle2,
  X,
  Plus,
} from 'lucide-react'
import {
  fetchFieldAssignedCustomers,
  recordFieldCollection,
  recordFieldRepayment,
  FieldAssignedCustomer,
} from '../../services/fieldApi'
import { formatCurrency } from '../../services/formatters'

const OFFICER_ID = 'u0000001-f001-f001-f001-000000000001'
const OFFICER_NAME = 'Kwame Osei Mensah'

export const FieldCustomers: React.FC = () => {
  const toast = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [customers, setCustomers] = useState<FieldAssignedCustomer[]>([])
  const [loading, setLoading] = useState(true)

  // Collection modal state
  const [activeCustomer, setActiveCustomer] = useState<FieldAssignedCustomer | null>(null)
  const [collectMode, setCollectMode] = useState<'susu' | 'repayment'>('susu')
  const [amount, setAmount] = useState('')
  const retry = useRef<{ fingerprint: string; id: string } | undefined>(undefined)
  const [paymentAccountId, setPaymentAccountId] = useState('')
  const [reviewCash, setReviewCash] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')

  const loadCustomers = async () => {
    try {
      setLoading(true)
      const data = await fetchFieldAssignedCustomers()
      setCustomers(data)
    } catch (err) {
      toast.error('Could not load customers', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const filtered = customers.filter(
    (c) =>
      c.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.ghana_card_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.account_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm)
  )

  const openCollect = (c: FieldAssignedCustomer, mode: 'susu' | 'repayment') => {
    setActiveCustomer(c)
    setCollectMode(mode)
    setAmount('')
    setSuccess('')
    setPaymentAccountId('')
  }

  const paymentCustomer = activeCustomer
  const savingsPayment = collectMode === 'susu'
  const paymentOptions = savingsPayment ? paymentCustomer?.savings_accounts : paymentCustomer?.active_loans
  const defaultAccountId = savingsPayment ? paymentCustomer?.susu_account_id : paymentCustomer?.loan_id
  const selectedAccount = paymentOptions?.find((account) => account.id === paymentAccountId) ??
    (paymentOptions?.length === 1 ? paymentOptions[0] : undefined)
  const paymentTarget = paymentOptions ? selectedAccount?.id : defaultAccountId

  const handleCollectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeCustomer) return
    const numAmt = parseFloat(amount) || 0
    if (numAmt <= 0) return

    setSubmitting(true)
    try {
      if (!paymentTarget) throw new Error('Choose the account before confirming the payment.')
      const fingerprint = `${collectMode}:${activeCustomer.id}:${paymentTarget}:${numAmt}`
      if (retry.current?.fingerprint !== fingerprint) retry.current = { fingerprint, id: crypto.randomUUID() }
      const payload = {
        request_id: retry.current.id, customer_id: activeCustomer.id, customer_name: activeCustomer.full_name,
        amount: numAmt, officer_id: OFFICER_ID, officer_name: OFFICER_NAME, location: activeCustomer.business_location,
      }
      const receipt = collectMode === 'susu'
        ? await recordFieldCollection({ ...payload, account_id: paymentTarget, collection_type: 'susu' })
        : await recordFieldRepayment({ ...payload, loan_id: paymentTarget })
      retry.current = undefined
      setSuccess(receipt.reference)
      toast.success('Receipt recorded', `${formatCurrency(receipt.amount)} | ${receipt.reference}`)
      await loadCustomers()

    } catch (err) {
      toast.error('Cash could not be recorded', (err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <WorkspaceHeader title="My customers" caption="Find the customers on your route and record their payments." />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE7DF] bg-white p-3">
        <button type="button" onClick={loadCustomers} disabled={loading}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#075B38] disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh customers
        </button>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#526458]" />
          <input
            type="text"
            placeholder="Search name, phone, or account number"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-3 py-1.5 text-xs border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
          />
        </div>
      </div>

      {/* Customer Directory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-3 flex flex-col justify-between hover:border-[#B7EBC6] transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h3 className="font-bold text-sm text-[#14251B]">{c.full_name}</h3>
                  <span className="font-mono text-[11px] text-[#526458] block">{c.account_number}</span>
                </div>
                <StatusBadge status={c.kyc_status} />
              </div>

              {/* Balances Badge Row */}
              <div className="grid grid-cols-2 gap-2 my-2 py-2 px-2.5 rounded-xl bg-[#F8FAF9] border border-[#EFF4F0] text-xs">
                <div>
                  <span className="text-[10px] text-[#526458] block">Susu Balance</span>
                  <span className="font-bold text-[#075B38] tabular-nums">
                    {c.susu_balance !== null && c.susu_balance !== undefined
                      ? formatCurrency(c.susu_balance)
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#526458] block">Outstanding Loan</span>
                  <span className="font-bold text-[#14251B] tabular-nums">
                    {c.outstanding_loan !== null && c.outstanding_loan !== undefined
                      ? formatCurrency(c.outstanding_loan)
                      : '—'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#526458] pt-2 border-t border-[#DDE7DF]">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#075B38] shrink-0" />
                  <span>{c.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-[#075B38] shrink-0" />
                  <span className="truncate">{c.occupation}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#075B38] shrink-0" />
                  <span className="truncate">{c.business_location || c.gps_address || 'Location unavailable'}</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#075B38]">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.ghana_card_number}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7DF] flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] font-semibold text-[#526458] truncate">{c.products}</span>
              <div className="flex items-center gap-1.5">
                {c.susu_account_id && (
                  <button
                    onClick={() => openCollect(c, 'susu')}
                    className="px-2 py-1 bg-[#F0FAF3] hover:bg-[#DCF5E2] text-[#075B38] border border-[#B7EBC6] rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1"
                  >
                    <Coins className="w-3 h-3" />
                    Susu
                  </button>
                )}
                {c.loan_id && (
                  <button
                    onClick={() => openCollect(c, 'repayment')}
                    className="px-2 py-1 bg-[#FEF3C7]/40 hover:bg-[#FEF3C7] text-[#8A5100] border border-[#FDE68A] rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1"
                  >
                    <Banknote className="w-3 h-3" />
                    Loan
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Collect Modal */}
      {activeCustomer && (
        <WorkspaceDialog title={collectMode === 'susu' ? 'Record savings collection' : 'Record loan repayment'} busy={submitting} confirmDiscard={!success} onClose={() => { setReviewCash(false); setActiveCustomer(null) }}>
          <div className="space-y-4 p-5">
            {success ? (
              <div className="py-6 text-center space-y-2 text-[#075B38]">
                <CheckCircle2 className="w-12 h-12 mx-auto" />
                <h4 className="font-bold text-base">Payment Recorded</h4>
                <p className="text-xs text-[#526458]">
                  Receipt reference {success}
                </p>
              </div>
            ) : (
              <form onSubmit={(event) => {
                event.preventDefault()
                if (reviewCash) void handleCollectionSubmit(event)
                else if (paymentTarget) setReviewCash(true)
              }} className="space-y-4">
              <fieldset hidden={reviewCash} disabled={reviewCash || submitting} className="space-y-4">
                <div>
                  <span className="text-xs text-[#526458] block">Customer</span>
                  <span className="text-sm font-bold text-[#14251B]">{activeCustomer.full_name}</span>
                  <span className="text-[11px] font-mono text-[#526458] block">{activeCustomer.account_number}</span>
                </div>

                {paymentOptions && <label className="block text-sm">Payment account
                  <select required className="block w-full rounded-lg border p-2" value={selectedAccount?.id ?? ''} onChange={(event) => setPaymentAccountId(event.target.value)}>
                    <option value="">Choose account or loan</option>
                    {paymentOptions.map((account) => <option key={account.id} value={account.id}>{account.number} / {account.product} / {formatCurrency(account.balance)}</option>)}
                  </select>
                </label>}
                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">
                    Amount Received (GH₵)
                  </label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full text-base font-bold px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    Review payment
                  </button>
                </div>
              </fieldset>
                {reviewCash && <section className="space-y-3 text-sm" aria-label="Confirm payment">
                  <p>Record <strong>{formatCurrency(Number(amount))}</strong> for <strong>{activeCustomer.full_name}</strong> as a {collectMode === 'susu' ? 'savings collection' : 'loan repayment'}?</p>
                  {selectedAccount && <p>Account {selectedAccount.number} / {selectedAccount.product}</p>}
                  <div className="flex gap-2">
                    <button type="button" autoFocus className={secondaryAction} disabled={submitting} onClick={() => setReviewCash(false)}>Edit payment</button>
                    <button type="submit" className={primaryAction} disabled={submitting}>{submitting ? 'Recording...' : 'Confirm payment'}</button>
                  </div>
                </section>}
              </form>
            )}
                    </div>
        </WorkspaceDialog>
      )}
    </div>
  )
}
