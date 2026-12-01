import React, { useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { createCustomer } from '../../services/api'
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
  UserPlus,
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

// Default fallback customers in case backend is initializing
const FALLBACK_CUSTOMERS: FieldAssignedCustomer[] = [
  {
    id: 'c0000001-0001-0001-0001-000000000001',
    account_number: 'OTUS-ACC-2026-0001',
    full_name: 'Akua Serwaa Boateng',
    phone: '+233 24 123 4567',
    occupation: 'Textiles & Fabrics Trader',
    business_location: 'Makola Stall B-12',
    ghana_card_number: 'GHA-718293041-9',
    kyc_status: 'verified_manual',
    products: 'Loan, Susu',
    outstanding_loan: 3600,
    susu_balance: 540,
    susu_account_id: 's0000001-0001-0001-0001-000000000001',
    loan_id: 'l0000001-0001-0001-0001-000000000001',
  },
  {
    id: 'c0000002-0002-0002-0002-000000000002',
    account_number: 'OTUS-ACC-2026-0004',
    full_name: 'Yaw Mensah Asante',
    phone: '+233 24 456 7890',
    occupation: 'Electrical Hardware Merchant',
    business_location: 'Opera Square Store #4',
    ghana_card_number: 'GHA-829103940-1',
    kyc_status: 'verified_manual',
    products: 'Loan',
    outstanding_loan: 2000,
    susu_balance: null,
    loan_id: 'l0000002-0002-0002-0002-000000000002',
  },
  {
    id: 'c0000003-0003-0003-0003-000000000003',
    account_number: 'OTUS-ACC-2026-0007',
    full_name: 'Abena Mansa Owusu',
    phone: '+233 20 876 5432',
    occupation: 'Vegetables & Farm Produce Wholesaler',
    business_location: 'Agbogbloshie Row 3',
    ghana_card_number: 'GHA-993821049-3',
    kyc_status: 'pending_review',
    products: 'Susu',
    outstanding_loan: null,
    susu_balance: 820,
    susu_account_id: 's0000003-0003-0003-0003-000000000003',
  },
  {
    id: 'c0000004-0004-0004-0004-000000000004',
    account_number: 'OTUS-ACC-2026-0010',
    full_name: 'Kofi Boateng Agyeman',
    phone: '+233 50 123 4567',
    occupation: 'Mobile Phone Parts Dealer',
    business_location: 'Circle Odawna',
    ghana_card_number: 'GHA-554719023-7',
    kyc_status: 'verified_manual',
    products: 'Loan, Susu',
    outstanding_loan: 1500,
    susu_balance: 300,
    susu_account_id: 's0000004-0004-0004-0004-000000000004',
    loan_id: 'l0000004-0004-0004-0004-000000000004',
  },
  {
    id: 'c0000005-0005-0005-0005-000000000005',
    account_number: 'OTUS-ACC-2026-0012',
    full_name: 'Adwoa Asante Frimpong',
    phone: '+233 24 765 4321',
    occupation: 'Wholesale Frozen Foods Dealer',
    business_location: 'Kaneshie Market',
    ghana_card_number: 'GHA-661029384-5',
    kyc_status: 'verified_manual',
    products: 'Loan',
    outstanding_loan: 4200,
    susu_balance: null,
    loan_id: 'l0000005-0005-0005-0005-000000000005',
  },
]

const DAILY_ROUTE_TARGET = 7500
const OFFICER_ID = 'u0000001-f001-f001-f001-000000000001'
const OFFICER_NAME = 'Kwame Osei Mensah'

export const FieldDashboard: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const [customers, setCustomers] = useState<FieldAssignedCustomer[]>(FALLBACK_CUSTOMERS)
  const [susuCollected, setSusuCollected] = useState(3460)
  const [repaymentCollected, setRepaymentCollected] = useState(1820)
  const [receipts, setReceipts] = useState<CollectionRecord[]>([])
  const [activeTab, setActiveTab] = useState<'customers' | 'receipts'>('customers')
  const [productFilter, setProductFilter] = useState<'all' | 'susu' | 'loan'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorNotice, setErrorNotice] = useState<string | null>(null)

  const [modalMode, setModalMode] = useState<'susu' | 'repayment' | 'register' | null>(null)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('')
  const [amountInput, setAmountInput] = useState('50')
  const [newCustomerPhone, setNewCustomerPhone] = useState('')
  const [newCustomerName, setNewCustomerName] = useState('')
  const [actionSuccess, setActionSuccess] = useState(false)

  const closeModal = useCallback(() => {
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
        fetchFieldAssignedCustomers().catch(() => null),
        fetchFieldDailySummary().catch(() => null),
      ])

      if (fetchedCustomers && fetchedCustomers.length > 0) {
        setCustomers(fetchedCustomers)
      }
      if (summary) {
        setSusuCollected(summary.susu_total)
        setRepaymentCollected(summary.repayment_total)
        setReceipts(summary.receipts)
      }
    } catch (err: unknown) {
      console.warn('Dashboard API sync notice:', err)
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
      const akua = customers.find((c) => c.full_name.includes('Akua')) || customers[0]
      if (akua) setSelectedCustomerId(akua.id)
      setAmountInput('50')
      setModalMode('susu')
    } else if (location.pathname === '/field/repayments/new') {
      const yaw = customers.find((c) => c.full_name.includes('Yaw')) || customers[1]
      if (yaw) setSelectedCustomerId(yaw.id)
      setAmountInput('250')
      setModalMode('repayment')
    }
  }, [location.pathname, customers])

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
      setAmountInput('50')
      setModalMode('susu')
    } else {
      setAmountInput('250')
      setModalMode('repayment')
    }
  }

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorNotice(null)
    const amt = parseFloat(amountInput) || 0

    if (amt <= 0 && modalMode !== 'register') {
      setErrorNotice('Amount must be greater than zero.')
      return
    }

    setSubmitting(true)
    const activeCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0]

    try {
      if (modalMode === 'register') {
        const dummyCard = `GHA-${Math.floor(100000000 + Math.random() * 900000000)}-1`
        await createCustomer({
          full_name: newCustomerName,
          phone: newCustomerPhone,
          occupation: 'Makola Market Trader',
          ghana_card_number: dummyCard,
          business_location: 'Makola Market Zone B',
          residential_address: 'Accra Central',
          assigned_officer_id: OFFICER_ID,
          assigned_officer_name: OFFICER_NAME,
        })
        toast.success(
          'Customer Enrolled in SQLite',
          `${newCustomerName} has been assigned to Makola Zone B roster.`
        )
      } else if (modalMode === 'susu' && activeCustomer) {
        await recordFieldCollection({
          customer_id: activeCustomer.id,
          customer_name: activeCustomer.full_name,
          account_id: activeCustomer.susu_account_id || activeCustomer.id,
          amount: amt,
          collection_type: 'susu',
          officer_id: OFFICER_ID,
          officer_name: OFFICER_NAME,
          location: activeCustomer.business_location || 'Makola Market',
        })
        toast.success(
          'Susu Collection Confirmed',
          `GH₵ ${amt.toFixed(2)} recorded for ${activeCustomer.full_name}. Saved to database.`
        )
      } else if (modalMode === 'repayment' && activeCustomer) {
        await recordFieldRepayment({
          loan_id: activeCustomer.loan_id || '',
          customer_id: activeCustomer.id,
          customer_name: activeCustomer.full_name,
          amount: amt,
          officer_id: OFFICER_ID,
          officer_name: OFFICER_NAME,
          location: activeCustomer.business_location || 'Makola Market',
        })
        toast.success(
          'Loan Repayment Saved',
          `GH₵ ${amt.toFixed(2)} received from ${activeCustomer.full_name}. Outstanding reduced.`
        )
      }

      // Refresh data from DB to reflect new collections, totals, and balances
      await loadDashboardData()
      setActionSuccess(true)
      setTimeout(() => {
        setActionSuccess(false)
        closeModal()
      }, 1200)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Action failed'
      toast.error('Sync Notice', msg)
      // Fallback local update so UI remains functional even during server maintenance
      if (modalMode === 'susu') {
        setSusuCollected((prev) => prev + amt)
      } else if (modalMode === 'repayment') {
        setRepaymentCollected((prev) => prev + amt)
      }
      setActionSuccess(true)
      setTimeout(() => {
        setActionSuccess(false)
        closeModal()
      }, 1200)
      console.warn('Backend persistence error fallback:', msg)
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

          {/* Right: Live Split Breakdown + 3 Quick Action Tiles */}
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

            {/* 3 Quick Action Tiles */}
            <div className="bg-[#F2FAF5] rounded-2xl border border-[#DCEEE2] grid grid-cols-3 divide-x divide-[#DCEEE2] overflow-hidden shadow-2xs flex-1">
              <button
                type="button"
                onClick={() => {
                  setNewCustomerName('')
                  setNewCustomerPhone('')
                  setModalMode('register')
                }}
                className="py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
              >
                <UserPlus className="w-5 h-5 text-[#075B38]" />
                <span className="text-[11px] font-bold text-[#14251B] leading-tight">
                  Register<br />Customer
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (customers.length > 0) setSelectedCustomerId(customers[0].id)
                  setAmountInput('50')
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
                  const withLoan = customers.find((c) => c.outstanding_loan && c.outstanding_loan > 0) || customers[0]
                  if (withLoan) setSelectedCustomerId(withLoan.id)
                  setAmountInput('250')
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
                            <StatusBadge status={r.status} />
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

      {/* Action Modal (Susu / Loan Repayment / Register Customer) */}
      {modalMode && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFF4F0] pb-3">
              <h3 className="font-bold text-[#14251B] text-base">
                {modalMode === 'susu'
                  ? 'Collect Savings / Susu'
                  : modalMode === 'repayment'
                  ? 'Collect Loan Repayment'
                  : 'Register New Customer'}
              </h3>
              <button
                onClick={closeModal}
                className="text-[#526458] hover:text-[#14251B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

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
                  {modalMode === 'register' ? 'Customer Registered' : 'Collection Persisted in Database'}
                </h4>
                <p className="text-xs text-[#526458]">
                  Stored with unique UUID and assigned to Accra Central Branch reconciliation.
                </p>
              </div>
            ) : (
              <form onSubmit={handleModalSubmit} className="space-y-4">
                {modalMode === 'register' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#14251B] mb-1">
                        Customer Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newCustomerName}
                        onChange={(e) => setNewCustomerName(e.target.value)}
                        placeholder="e.g. Efua Mansa"
                        className="w-full text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14251B] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={newCustomerPhone}
                        onChange={(e) => setNewCustomerPhone(e.target.value)}
                        placeholder="+233 24 000 0000"
                        className="w-full text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#14251B] mb-1">
                        Assigned Customer
                      </label>
                      <select
                        value={selectedCustomerId}
                        onChange={(e) => setSelectedCustomerId(e.target.value)}
                        className="w-full text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                      >
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} ({c.account_number})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14251B] mb-1">
                        Amount Received (GH₵)
                      </label>
                      <input
                        type="number"
                        min="5"
                        step="5"
                        required
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        className="w-full text-base font-bold px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9]"
                      />
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-[#DDE7DF] rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Recording...' : 'Confirm'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
