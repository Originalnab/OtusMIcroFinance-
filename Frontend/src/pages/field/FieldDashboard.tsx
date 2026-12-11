import { WorkspaceDialog, primaryAction, secondaryAction } from '../../components/common/Workspace'
import React, { useRef, useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  fetchFieldAssignedCustomers,
  fetchFieldDailySummary,
  recordFieldCollection,
  recordFieldRepayment,
  FieldAssignedCustomer,
  CollectionRecord,
} from '../../services/fieldApi'
import {
  Calendar,
  Coins,
  Banknote,
  Users,
  Search,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  X,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

const DAILY_ROUTE_TARGET = 6000
const OFFICER_ID = 'u0000001-f001-f001-f001-000000000001'
const OFFICER_NAME = 'Kwame Osei Mensah'

export const FieldDashboard: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const [customers, setCustomers] = useState<FieldAssignedCustomer[]>([])
  const [susuCollected, setSusuCollected] = useState(0)
  const [repaymentCollected, setRepaymentCollected] = useState(0)
  const [receipts, setReceipts] = useState<CollectionRecord[]>([])
  const [activeTab, setActiveTab] = useState<'customers' | 'receipts'>('customers')
  const [productFilter, setProductFilter] = useState<'all' | 'susu' | 'loan'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [paymentAccountId, setPaymentAccountId] = useState('')
  const [reviewCash, setReviewCash] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const retry = useRef<{ fingerprint: string; id: string } | undefined>(undefined)
  const [errorNotice, setErrorNotice] = useState<string | null>(null)

  const [modalMode, setModalMode] = useState<'susu' | 'repayment' | null>(null)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('')
  const [amountInput, setAmountInput] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  const closeModal = useCallback(() => {
    setActionSuccess('')
    setReviewCash(false)
    setModalMode(null)
    if (location.pathname !== '/field/dashboard') {
      navigate('/field/dashboard', { replace: true })
    }
  }, [location.pathname, navigate])

  // Fetch real data from backend
  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      const [fetchedCustomers, summary] = await Promise.all([
        fetchFieldAssignedCustomers(),
        fetchFieldDailySummary(),
      ])

      if (fetchedCustomers) {
        setCustomers(fetchedCustomers)
      }
      if (summary) {
        setSusuCollected(summary.susu_total)
        setRepaymentCollected(summary.repayment_total)
        setReceipts(summary.receipts)
      }
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not load field work.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  // Route-aware modal trigger when clicking sidebar collection/repayment links
  useEffect(() => {
    if (location.pathname === '/field/collections/new') {
      setSelectedCustomerId('')
      setAmountInput('')
      setModalMode('susu')
    } else if (location.pathname === '/field/repayments/new') {
      setSelectedCustomerId('')
      setAmountInput('')
      setModalMode('repayment')
    }
  }, [location.pathname])

  const totalCollectedToday = susuCollected + repaymentCollected
  const targetPct = Math.min(100, Math.round((totalCollectedToday / DAILY_ROUTE_TARGET) * 100))

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      c.full_name.toLowerCase().includes(q) ||
      c.account_number.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q)
    const matchesProduct =
      productFilter === 'all' ||
      (productFilter === 'susu' && c.susu_balance !== null && c.susu_balance !== undefined) ||
      (productFilter === 'loan' && c.outstanding_loan !== null && c.outstanding_loan !== undefined)
    return matchesSearch && matchesProduct
  })

  const openCollectForCustomer = (c: FieldAssignedCustomer) => {
    setSelectedCustomerId(c.id)
    if (c.susu_balance !== null && c.susu_balance !== undefined) {
      setAmountInput('')
      setModalMode('susu')
    } else {
      setAmountInput('')
      setModalMode('repayment')
    }
  }

  const paymentCustomer = customers.find((customer) => customer.id === selectedCustomerId)
  const savingsPayment = modalMode === 'susu'
  const paymentOptions = savingsPayment ? paymentCustomer?.savings_accounts : paymentCustomer?.active_loans
  const defaultAccountId = savingsPayment ? paymentCustomer?.susu_account_id : paymentCustomer?.loan_id
  const selectedAccount = paymentOptions?.find((account) => account.id === paymentAccountId) ??
    (paymentOptions?.length === 1 ? paymentOptions[0] : undefined)
  const paymentTarget = paymentOptions ? selectedAccount?.id : defaultAccountId

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorNotice(null)
    const amt = parseFloat(amountInput) || 0

    if (amt <= 0) {
      setErrorNotice('Amount must be greater than zero.')
      return
    }

    setSubmitting(true)
    const activeCustomer = customers.find((c) => c.id === selectedCustomerId)

    try {
      if (!activeCustomer) throw new Error('Select a customer first.')
      if (!paymentTarget) throw new Error('Choose the account before confirming the payment.')
      const fingerprint = `${modalMode}:${activeCustomer.id}:${paymentTarget}:${amt}`
      if (retry.current?.fingerprint !== fingerprint) retry.current = { fingerprint, id: crypto.randomUUID() }
      const payload = {
        request_id: retry.current.id, customer_id: activeCustomer.id, customer_name: activeCustomer.full_name,
        amount: amt, officer_id: OFFICER_ID, officer_name: OFFICER_NAME, location: activeCustomer.business_location,
      }
      const receipt = modalMode === 'susu'
        ? await recordFieldCollection({ ...payload, account_id: paymentTarget, collection_type: 'susu' })
        : await recordFieldRepayment({ ...payload, loan_id: paymentTarget })
      retry.current = undefined
      toast.success('Receipt recorded', `${formatCurrency(receipt.amount)} | ${receipt.reference}`)
      // Refresh data from DB to reflect new collections, totals, and balances
      await loadDashboardData()
      setActionSuccess(receipt.reference)

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Action failed'
      setErrorNotice(msg)
      toast.error('Cash could not be recorded', msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative space-y-5">
      {/* Subtle Ambient Background Texture Layer */}
      <div
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.14] bg-cover bg-center"
        style={{ backgroundImage: "url('/assets/backgrounds/04_soft_arcs.png')" }}
        aria-hidden="true"
      />

      <div className="relative z-10 space-y-5">
        {errorNotice && !modalMode && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorNotice}</p>}
        {/* 1. Hero Section Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Deep Forest Green Hero Banner with Route Progress */}
          <div className="lg:col-span-7 bg-gradient-to-br from-[#042B1D] via-[#075B38] to-[#0E7A3E] rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden shadow-sm flex flex-col justify-between gap-4">
            {/* Luminous wave watermark */}
            <svg
              viewBox="0 0 320 140"
              className="absolute right-0 bottom-0 h-full w-72 pointer-events-none opacity-45"
              preserveAspectRatio="none"
            >
              <path d="M50,140 Q140,40 230,95 T320,30 L320,140 Z" fill="#73C91B" fillOpacity="0.32" />
              <path d="M110,140 Q180,75 260,110 T320,75 L320,140 Z" fill="#A6EC4E" fillOpacity="0.22" />
            </svg>

            {/* Top Greeting + Date Pill + Sync */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B7EBC6] bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full mb-2">
                  <MapPin className="w-3 h-3 text-[#9FF266]" />
                  Makola Market Zone B &bull; Accra Central
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                  Good morning, Kwame!
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadDashboardData}
                  title="Sync with Backend DB"
                  className="p-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-[#9FF266] transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/12 border border-white/15 text-xs font-semibold text-white">
                  <Calendar className="w-3.5 h-3.5 text-[#9FF266]" />
                  <span>{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>

            {/* Prominent Total + Daily Route Target Progress */}
            <div className="relative z-10 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-xs text-[#D6F5E0] block">Total Collected Today</span>
                  <span className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight">
                    {formatCurrency(totalCollectedToday)}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#D6F5E0] tabular-nums">
                  Target: {formatCurrency(DAILY_ROUTE_TARGET)} ({targetPct}%)
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#73C91B] to-[#A6EC4E] transition-all duration-500"
                  style={{ width: `${targetPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Live Split Breakdown + Cash actions */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            {/* 2-metric split */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl border border-[#DDE7DF] p-4 shadow-2xs">
                <span className="text-[11px] font-semibold text-[#526458] block">
                  Savings / Susu
                </span>
                <span className="text-lg sm:text-xl font-black text-[#075B38] tabular-nums mt-0.5 block">
                  {formatCurrency(susuCollected)}
                </span>
              </div>
              <div className="bg-white rounded-2xl border border-[#DDE7DF] p-4 shadow-2xs">
                <span className="text-[11px] font-semibold text-[#526458] block">
                  Loan Repayments
                </span>
                <span className="text-lg sm:text-xl font-black text-[#14251B] tabular-nums mt-0.5 block">
                  {formatCurrency(repaymentCollected)}
                </span>
              </div>
            </div>

            {/* Cash actions */}
            <div className="bg-[#F2FAF5] rounded-2xl border border-[#DCEEE2] grid grid-cols-2 divide-x divide-[#DCEEE2] overflow-hidden shadow-2xs flex-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId('')
                  setAmountInput('')
                  setModalMode('susu')
                }}
                className="py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
              >
                <Coins className="w-5 h-5 text-[#075B38]" />
                <span className="text-[11px] font-bold text-[#14251B] leading-tight">
                  Collect<br />Susu
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId('')
                  setAmountInput('')
                  setModalMode('repayment')
                }}
                className="py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
              >
                <Banknote className="w-5 h-5 text-[#075B38]" />
                <span className="text-[11px] font-bold text-[#14251B] leading-tight">
                  Collect<br />Repayment
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 2. Bottom 2-Column Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Assigned Customers & Today's Receipts Tabbed Card */}
          <div className="xl:col-span-7 bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-4">
            {/* Tabs Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFF4F0] pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('customers')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'customers'
                      ? 'bg-[#075B38] text-white'
                      : 'bg-[#F8FAF9] text-[#526458] hover:text-[#14251B]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Assigned Customers ({customers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('receipts')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'receipts'
                      ? 'bg-[#075B38] text-white'
                      : 'bg-[#F8FAF9] text-[#526458] hover:text-[#14251B]'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  Today&apos;s Receipts ({receipts.length})
                </button>
              </div>

              {activeTab === 'customers' && (
                <div className="flex items-center gap-1 bg-[#F8FAF9] p-1 rounded-xl border border-[#DDE7DF] self-start sm:self-auto">
                  {(['all', 'susu', 'loan'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setProductFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                        productFilter === f
                          ? 'bg-[#DCF5E2] text-[#075B38] font-bold'
                          : 'text-[#526458]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeTab === 'customers' ? (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8A9D92] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, account number, or UUID..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] text-[#14251B] placeholder:text-[#8A9D92] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#EEF8F1] text-[#14251B] font-bold">
                      <tr>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="py-2.5 px-3">Products</th>
                        <th className="py-2.5 px-3 text-right">Loan Bal.</th>
                        <th className="py-2.5 px-3 text-right">Susu Bal.</th>
                        <th className="py-2.5 px-3 text-right">Quick Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFF4F0]">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F8FAF9] transition-colors">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-bold text-[#14251B]">{c.full_name}</div>
                            <div className="text-[10px] font-mono text-[#526458]">
                              {c.account_number} &bull; {c.business_location || 'Makola'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[#526458] whitespace-nowrap">{c.products}</td>
                          <td className="py-3 px-3 text-right font-semibold text-[#14251B] tabular-nums whitespace-nowrap">
                            {c.outstanding_loan !== null && c.outstanding_loan !== undefined
                              ? formatCurrency(c.outstanding_loan)
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-[#075B38] tabular-nums whitespace-nowrap">
                            {c.susu_balance !== null && c.susu_balance !== undefined
                              ? formatCurrency(c.susu_balance)
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openCollectForCustomer(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0FAF3] hover:bg-[#DCF5E2] border border-[#C6EBD1] text-[11px] font-bold text-[#075B38] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Collect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[#526458]">
                    Showing {filteredCustomers.length} of {customers.length} assigned customers
                  </span>
                  <Link
                    to="/field/customers"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F0FAF3] hover:bg-[#DCF5E2] border border-[#C6EBD1] text-xs font-bold text-[#075B38] transition-colors self-start sm:self-auto"
                  >
                    View All Assigned Customers
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EEF8F1] text-[#14251B] font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Ref</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3 text-center">Type</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF4F0]">
                    {receipts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#526458] text-xs">
                          No collections recorded yet today.
                        </td>
                      </tr>
                    ) : (
                      receipts.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F8FAF9]">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#075B38] whitespace-nowrap">
                            {r.reference}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#14251B]">{r.customer_name}</div>
                            <div className="text-[10px] text-[#526458]">
                              {formatDate(r.timestamp, true)} &bull; {r.location || 'Accra Central'}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                            {formatCurrency(r.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                r.collection_type === 'repayment'
                                  ? 'bg-[#FEF3C7] text-[#8A5100]'
                                  : 'bg-[#DCF5E2] text-[#075B38]'
                              }`}
                            >
                              {r.collection_type}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <StatusBadge status={r.status} label={r.status === "pending_reconciliation" ? "Awaiting cash handover" : r.status === "reconciled" ? "Cash received" : undefined} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right: Daily Collection Summary & Handover Status */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-4">
            <div className="flex items-start gap-3">
              <BarChart3 className="w-5 h-5 text-[#075B38] mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-[#14251B]">Daily Collection Summary</h2>
                <p className="text-xs text-[#526458]">Real-time SQLite database synchronization.</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#F0FAF3] border border-[#DCF5E2] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#DCF5E2] text-[#075B38] flex items-center justify-center shrink-0">
                    <Coins className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-[#14251B]">
                    Savings / Susu<br />Collections
                  </span>
                </div>
                <span className="text-base font-extrabold text-[#14251B] tabular-nums">
                  {formatCurrency(susuCollected)}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F0FAF3] border border-[#DCF5E2] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#DCF5E2] text-[#075B38] flex items-center justify-center shrink-0">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-[#14251B]">Loan Repayments</span>
                </div>
                <span className="text-base font-extrabold text-[#14251B] tabular-nums">
                  {formatCurrency(repaymentCollected)}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#05462A] text-white flex items-center justify-between gap-3 shadow-xs">
                <span className="text-sm font-bold">Total Collected Today</span>
                <span className="text-lg font-black tabular-nums">
                  {formatCurrency(totalCollectedToday)}
                </span>
              </div>

              {/* Cash Custody & Handover Card */}
              <div className="p-3.5 rounded-xl bg-[#FEF3C7]/45 border border-[#FDE68A] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#8A5100] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Pending Branch Handover
                  </span>
                  <span className="font-semibold text-[#8A5100]">Due 5:00 PM</span>
                </div>
                <Link
                  to="/field/daily-summary"
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#8A5100] flex items-center justify-center gap-1.5 transition-colors"
                >
                  Go to Daily Handover
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cash receipt form */}
      {modalMode && (
        <WorkspaceDialog title={modalMode === 'susu' ? 'Record savings collection' : 'Record loan repayment'} busy={submitting} confirmDiscard={!actionSuccess} onClose={closeModal}>
          <div className="space-y-4 p-5">
            {errorNotice && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorNotice}</span>
              </div>
            )}

            {actionSuccess ? (
              <div className="py-6 text-center space-y-2 text-[#075B38]">
                <CheckCircle2 className="w-12 h-12 mx-auto" />
                <h4 className="font-bold text-base">
                  Receipt recorded
                </h4>
                <p className="text-xs text-[#526458]">
                  Receipt reference {actionSuccess}
                </p>
              </div>
            ) : (
              <form onSubmit={(event) => {
                event.preventDefault()
                if (reviewCash) void handleModalSubmit(event)
                else if (paymentTarget) setReviewCash(true)
              }} className="space-y-4">
              <fieldset hidden={reviewCash} disabled={reviewCash || submitting} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#14251B] mb-1">
                        Assigned Customer
                      </label>
                      <select
                        required
                        value={selectedCustomerId}
                        onChange={(e) => { setSelectedCustomerId(e.target.value); setPaymentAccountId('') }}
                        className="w-full text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                      >
                        <option value="">Select customer</option>
                        {customers.filter((customer) => modalMode === 'susu'
                          ? !!customer.susu_account_id : !!customer.loan_id && (customer.outstanding_loan ?? 0) > 0).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} ({c.account_number})
                          </option>
                        ))}
                      </select>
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
                        min="0.01"
                        step="0.01"
                        required
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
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
                  <p>Record <strong>{formatCurrency(Number(amountInput))}</strong> for <strong>{customers.find((customer) => customer.id === selectedCustomerId)?.full_name}</strong> as a {modalMode === 'susu' ? 'savings collection' : 'loan repayment'}?</p>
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
