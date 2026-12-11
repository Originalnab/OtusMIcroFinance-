import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  reviewLoanApplication,
  disburseLoan,
  type LoanOffer,
  type LoanApplicationData,
  reconcileManagerBatch,
  fetchCollections, fetchLoans, fetchSavingsAccounts, type CashReceipt,
  fetchLoanApplications,
  fetchLoanCollectionsReport,
  type LoanCollectionsReport,
  fetchProducts,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
  FinancialProductData,
  FinancialProductCreatePayload,
  type LoanQuote,
  previewLoanOptions,
  repaymentFrequencies,
  repaymentFrequencyLabel,
  type RepaymentFrequency,
  type RepaymentOption,
} from '../../services/api'
import {
  Building2,
  CheckSquare,
  AlertCircle,
  FileCheck,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ArrowRight,
  X,
  FileSpreadsheet,
  BarChart3,
  Coins,
  Banknote,
  Printer,
  Download,
  Calendar,
  Layers,
  Plus,
  Users,
  Percent,
  Clock,
  ShieldAlert,
  Edit3,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Info,
  Sparkles,
  PiggyBank,
  Check,
  HelpCircle,
  UserCheck,
} from 'lucide-react'
import { LoanApplication } from '../../types'

export const ManagerDashboard: React.FC<{ productsOnly?: boolean }> = ({ productsOnly = false }) => {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  // Derive active view from pathname: /manager/dashboard, /manager/products, /manager/loans, /manager/collections, /manager/reports
  const getViewFromPath = (path: string): 'overview' | 'products' | 'loans' | 'collections' | 'reports' => {
    if (productsOnly || path.includes('/manager/products')) return 'products'
    if (path.includes('/manager/loans')) return 'loans'
    if (path.includes('/manager/collections')) return 'collections'
    if (path.includes('/manager/reports')) return 'reports'
    return 'overview'
  }

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'loans' | 'collections' | 'reports'>(() =>
    getViewFromPath(location.pathname)
  )

  useEffect(() => {
    setActiveTab(getViewFromPath(location.pathname))
  }, [location.pathname, productsOnly])

  const handleTabChange = (tab: 'overview' | 'products' | 'loans' | 'collections' | 'reports') => {
    setActiveTab(tab)
    const routeMap = {
      overview: '/manager/dashboard',
      products: '/manager/products',
      loans: '/manager/loans',
      collections: '/manager/collections',
      reports: '/manager/reports',
    }
    navigate(routeMap[tab])
  }

  const [applications, setApplications] = useState<LoanApplication[]>([])
  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null)
  const [decisionReason, setDecisionReason] = useState('')
  const [disbursementDate, setDisbursementDate] = useState('')
  const [paymentReference, setPaymentReference] = useState('')
  const [reviewPending, setReviewPending] = useState(false)
  const [applicationOffers, setApplicationOffers] = useState<Record<string, LoanOffer>>({})
  const [cashReceipts, setCashReceipts] = useState<CashReceipt[]>([])
  const [branchBalances, setBranchBalances] = useState<{ loans: number; savings: number }>()
  useEffect(() => {
    if (productsOnly || activeTab !== 'overview') return
    let active = true
    Promise.all([fetchLoans(), fetchSavingsAccounts()]).then(([loans, accounts]) => {
      if (active) setBranchBalances({
        loans: loans.reduce((sum, loan) => sum + loan.outstanding_balance, 0),
        savings: accounts.reduce((sum, account) => sum + account.confirmed_balance, 0),
      })
    }).catch(() => { if (active) setBranchBalances(undefined) })
    return () => { active = false }
  }, [activeTab, productsOnly])
  const [cashReceived, setCashReceived] = useState('')
  const [handoverOfficer, setHandoverOfficer] = useState('')
  const [handoverRequest, setHandoverRequest] = useState(() => crypto.randomUUID())
  const [handoverBusy, setHandoverBusy] = useState(false)
  const [handoverError, setHandoverError] = useState('')
  const [handoverReference, setHandoverReference] = useState('')
  useEffect(() => {
    if (productsOnly || (activeTab !== 'collections' && activeTab !== 'overview')) return
    let active = true
    fetchCollections().then((items) => { if (active) setCashReceipts(items) })
      .catch((error: Error) => { if (active) setHandoverError(error.message) })
    return () => { active = false }
  }, [activeTab, productsOnly])

  // ── Products Catalog State ────────────────────────────────────────────────
  const [products, setProducts] = useState<FinancialProductData[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [productCategoryFilter, setProductCategoryFilter] = useState<'all' | 'savings' | 'individual_loan' | 'group_loan'>('all')
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<FinancialProductData | null>(null)

  const [prodForm, setProdForm] = useState<{
    code: string
    name: string
    category: 'savings' | 'individual_loan' | 'group_loan'
    description: string
    min_amount: number
    max_amount: number
    interest_rate: number
    interest_calc_method: 'flat' | 'reducing_balance' | 'fixed'
    fixed_interest_amount: number | null
    min_tenure_months: number
    max_tenure_months: number
    repayment_frequency: RepaymentFrequency
    repayment_options: RepaymentOption[]
    processing_fee_pct: number
    grace_period_days: number
    cycle_days: number
    fee_deduction_model: 'first_day_commission' | 'monthly_maintenance' | 'none'
    allow_emergency_withdrawal: boolean
    is_group_loan: boolean
    min_group_size: number
    max_group_size: number
    peer_guarantee: boolean
    compulsory_savings_pct: number
    meeting_cycle: 'weekly' | 'biweekly' | 'monthly'
    group_leader_approval: boolean
  }>({
    code: '',
    name: '',
    category: 'individual_loan',
    description: '',
    min_amount: 500,
    max_amount: 15000,
    interest_rate: 3.5,
    fixed_interest_amount: null,
    interest_calc_method: 'flat',
    min_tenure_months: 1,
    max_tenure_months: 6,
    repayment_frequency: 'monthly',
    repayment_options: [],
    processing_fee_pct: 2.0,
    grace_period_days: 7,
    cycle_days: 31,
    fee_deduction_model: 'first_day_commission',
    allow_emergency_withdrawal: false,
    is_group_loan: false,
    min_group_size: 3,
    max_group_size: 10,
    peer_guarantee: true,
    compulsory_savings_pct: 10.0,
    meeting_cycle: 'weekly',
    group_leader_approval: true,
  })

  const loadProducts = () => {
    setProductsLoading(true)
    fetchProducts()
      .then((data) => setProducts(data || []))
      .catch((err) => console.warn('Could not load products:', err))
      .finally(() => setProductsLoading(false))
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const openNewProductModal = (category: 'savings' | 'individual_loan' | 'group_loan' = 'individual_loan') => {
    setEditingProduct(null)
    const codePrefix = category === 'savings' ? 'SUSU' : category === 'group_loan' ? 'LOAN-GRP' : 'LOAN-IND'
    const randNum = Math.floor(10 + Math.random() * 90)
    setProdForm({
      code: `${codePrefix}-${randNum}`,
      name:
        category === 'group_loan'
          ? 'Market Traders Solidarity Group Loan'
          : category === 'savings'
          ? 'Daily Susu Commercial Plan'
          : 'Express Working Capital Loan',
      category,
      description:
        category === 'group_loan'
          ? 'Solidarity group loan with mutual peer guarantees and weekly meeting collections.'
          : category === 'savings'
          ? 'Daily Susu savings with end-of-month payout.'
          : 'Quick individual micro-credit for shop stock and inventory.',
      min_amount: category === 'savings' ? 10 : category === 'group_loan' ? 1000 : 500,
      max_amount: category === 'savings' ? 5000 : category === 'group_loan' ? 30000 : 15000,
      interest_rate: category === 'savings' ? 5.0 : category === 'group_loan' ? 2.9 : 3.5,
      fixed_interest_amount: null,
      interest_calc_method: 'flat',
      min_tenure_months: 1,
      max_tenure_months: category === 'savings' ? 12 : category === 'group_loan' ? 9 : 6,
      repayment_options: [],
      repayment_frequency: category === 'savings' ? 'daily' : category === 'group_loan' ? 'weekly' : 'monthly',
      processing_fee_pct: category === 'savings' ? 0.0 : 2.0,
      grace_period_days: category === 'group_loan' ? 14 : category === 'savings' ? 0 : 7,
      cycle_days: 31,
      fee_deduction_model: 'first_day_commission',
      allow_emergency_withdrawal: category === 'savings',
      is_group_loan: category === 'group_loan',
      min_group_size: 3,
      max_group_size: 10,
      peer_guarantee: true,
      compulsory_savings_pct: 10.0,
      meeting_cycle: 'weekly',
      group_leader_approval: true,
    })
    setIsProductModalOpen(true)
  }

  const openEditProductModal = (prod: FinancialProductData) => {
    setEditingProduct(prod)
    setProdForm({
      code: prod.code,
      name: prod.name,
      category: prod.category,
      description: prod.description || '',
      min_amount: prod.min_amount,
      max_amount: prod.max_amount,
      interest_rate: prod.interest_rate,
      fixed_interest_amount: prod.fixed_interest_amount ?? null,
      interest_calc_method: (prod.interest_calc_method as any) || 'flat',
      min_tenure_months: prod.min_tenure_months,
      max_tenure_months: prod.max_tenure_months,
      repayment_frequency: (prod.repayment_frequency as RepaymentFrequency) || 'monthly',
      repayment_options: prod.repayment_options ?? [],
      processing_fee_pct: prod.processing_fee_pct,
      grace_period_days: prod.grace_period_days,
      cycle_days: prod.cycle_days || 31,
      fee_deduction_model: (prod.fee_deduction_model as any) || 'first_day_commission',
      allow_emergency_withdrawal: !!prod.allow_emergency_withdrawal,
      is_group_loan: !!prod.is_group_loan,
      min_group_size: prod.min_group_size || 3,
      max_group_size: prod.max_group_size || 10,
      peer_guarantee: prod.peer_guarantee !== false,
      compulsory_savings_pct: prod.compulsory_savings_pct || 10.0,
      meeting_cycle: (prod.meeting_cycle as any) || 'weekly',
      group_leader_approval: prod.group_leader_approval !== false,
    })
    setIsProductModalOpen(true)
  }

  const [sampleAmount, setSampleAmount] = useState('')
  const [preview, setPreview] = useState<{
    form: typeof prodForm
    amount: string
    quotes?: Awaited<ReturnType<typeof previewLoanOptions>>
    error?: string
  }>()
  const visiblePreview = preview?.form === prodForm && preview.amount === sampleAmount ? preview : undefined

  const updateRepaymentOption = (index: number, changes: Partial<RepaymentOption>) => {
    setProdForm((form) => ({
      ...form,
      repayment_options: form.repayment_options.map((option, position) =>
        position === index ? { ...option, ...changes } : option
      ),
    }))
  }

  const handlePreview = async () => {
    const amount = sampleAmount || String(prodForm.min_amount)
    setSampleAmount(amount)
    try {
      const quotes = await previewLoanOptions(prodForm, Number(amount))
      setPreview({ form: prodForm, amount, quotes })
    } catch (error) {
      setPreview({ form: prodForm, amount, error: (error as Error).message })
    }
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prodForm.name.trim() || !prodForm.code.trim()) {
      toast.error('Missing Required Fields', 'Please specify a Product Code and Name.')
      return
    }
    if (prodForm.min_amount > prodForm.max_amount) {
      toast.error('Invalid Limit Range', 'Minimum amount cannot exceed maximum amount.')
      return
    }

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          ...prodForm,
          is_group_loan: prodForm.category === 'group_loan',
        })
        toast.success(
          'Product Configuration Updated!',
          `Updated terms for "${prodForm.name}" (${prodForm.code}). Changes active across branch.`
        )
      } else {
        await createProduct({
          ...prodForm,
          status: 'draft',
          is_group_loan: prodForm.category === 'group_loan',
          branch_id: 'b1a2c3d4-0001-0001-0001-000000000001',
          created_by: 'u0000008-m001-m001-m001-000000000001',
        })
        toast.success(
          'Product draft saved',
          `Publish "${prodForm.name}" when its terms are ready.`
        )
      }
      setIsProductModalOpen(false)
      loadProducts()
    } catch (err: any) {
      toast.error('Failed to Save Product', err?.message || 'Could not save product configuration.')
    }
  }

  const [changingProduct, setChangingProduct] = useState<string | null>(null)

  const handleToggleProductStatus = async (prod: FinancialProductData) => {
    if (changingProduct) return
    setChangingProduct(prod.id)
    try {
      const res = await toggleProductStatus(prod.id, prod.status !== 'active')
      toast.success(
        'Product Status Toggled',
        `"${prod.name}" status switched to ${res.status.toUpperCase()}.`
      )
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, status: res.status as any } : p))
      )
    } catch (err: any) {
      toast.error('Status Toggle Failed', err?.message || 'Could not toggle status.')
    } finally {
      setChangingProduct(null)
    }
  }

  const handleDeleteProduct = async (prod: FinancialProductData) => {
    if (!confirm(`Are you sure you want to delete product "${prod.name}"?`)) return
    try {
      await deleteProduct(prod.id)
      toast.success('Product Removed', `Product "${prod.name}" (${prod.code}) deleted.`)
      setProducts((prev) => prev.filter((p) => p.id !== prod.id))
    } catch (err: any) {
      toast.error('Delete Failed', err?.message || 'Could not delete product.')
    }
  }


  const [applicationPricing, setApplicationPricing] = useState<Record<string, LoanQuote>>({})

  useEffect(() => {
    if (productsOnly) return
    let ignore = false
    const refresh = () => fetchLoanApplications()
      .then((data) => {
        if (!ignore) {
          const mapped: LoanApplication[] = data.map((d) => ({
            id: d.id,
            applicationNumber: d.application_number || `APP-${d.id.substring(0, 8)}`,
            customerId: d.customer_id,
            customerName: d.customer_name || 'Akua Serwaa Boateng',
            customerPhone: d.customer_phone,
            productName: d.product_name || 'Market Trader Working Capital Loan',
            amountRequested: d.amount_requested,
            termMonths: d.term_months,
            purpose: d.purpose || 'Working Capital',
            monthlyIncomeEstimate: d.monthly_income_estimate || 2500,
            businessType: d.business_type || 'Retail & Market Trading',
            status: d.status as LoanApplication['status'],
            submittedAt: d.submitted_at,
          }))
          setApplications(mapped)
          setApplicationOffers(Object.fromEntries(data.flatMap((item) => item.offer ? [[item.id, item.offer] as const] : [])))
          setApplicationPricing(Object.fromEntries(data.flatMap((item) =>
            item.pricing_terms ? [[item.id, item.pricing_terms] as const] : []
          )))
        }
      })
      .catch((err) => console.warn('Could not fetch real loan applications:', err))
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      ignore = true
      window.removeEventListener('focus', refresh)
    }
  }, [productsOnly])

  const [collectionsReport, setCollectionsReport] = useState<LoanCollectionsReport | null>(null)
  const [reportError, setReportError] = useState('')
  useEffect(() => {
    if (activeTab !== 'reports') return
    let ignore = false
    setReportError('')
    fetchLoanCollectionsReport().then((report) => {
      if (!ignore) setCollectionsReport(report)
    }).catch((error: Error) => {
      if (!ignore) setReportError(error.message)
    })
    return () => { ignore = true }
  }, [activeTab])

  const selectedPricing = selectedApp ? applicationPricing[selectedApp.id] : undefined

  const selectedOffer = selectedApp ? applicationOffers[selectedApp.id] : undefined

  const saveReviewedApplication = (saved: LoanApplicationData) => {
    setApplications((items) => items.map((item) => item.id === saved.id
      ? { ...item, status: saved.status as LoanApplication['status'] }
      : item))
    const offer = saved.offer
    if (offer) setApplicationOffers((items) => ({ ...items, [saved.id]: offer }))
    setSelectedApp(null)
  }

  const handleDecision = async (outcome: 'approved' | 'rejected') => {
    if (!selectedApp || reviewPending) return
    setReviewPending(true)
    try {
      const saved = await reviewLoanApplication(selectedApp.id, {
        decision: outcome,
        decision_reason: decisionReason,
        disbursement_date: outcome === 'approved' ? disbursementDate : undefined,
      })
      saveReviewedApplication(saved)
      toast.success(outcome === 'approved' ? 'Offer issued' : 'Application rejected', saved.application_number)
    } catch (error) {
      toast.error('Application review failed', (error as Error).message)
    } finally {
      setReviewPending(false)
    }
  }

  const handleDisbursement = async () => {
    if (!selectedApp || !selectedOffer || !paymentReference.trim() || reviewPending) return
    setReviewPending(true)
    try {
      const saved = await disburseLoan(selectedApp.id, selectedOffer.id, paymentReference.trim())
      saveReviewedApplication(saved)
      toast.success('Disbursement recorded', saved.application_number)
    } catch (error) {
      toast.error('Disbursement could not be recorded', (error as Error).message)
    } finally {
      setReviewPending(false)
    }
  }

  const pendingCount = applications.filter((a) => a.status === 'under_review').length
  const awaitingCash = cashReceipts.filter((receipt) => receipt.collection_method === 'cash' && receipt.status === 'pending_reconciliation')
  const handoverOfficers = [...new Map(awaitingCash.map((receipt) => [receipt.officer_id, receipt.officer_name])).entries()]
  const handoverReceipts = awaitingCash.filter((receipt) => receipt.officer_id === handoverOfficer)
  const expectedPesewas = handoverReceipts.reduce((total, receipt) => total + Math.round(receipt.amount * 100), 0)
  const totalCollectionsUnreconciled = awaitingCash.reduce((total, receipt) => total + receipt.amount, 0)

  const confirmHandover = async () => {
    if (handoverBusy || !handoverReceipts.length || Math.round(Number(cashReceived) * 100) !== expectedPesewas) return
    setHandoverBusy(true)
    setHandoverError('')
    try {
      const ids = handoverReceipts.map((receipt) => receipt.id)
      const result = await reconcileManagerBatch({ request_id: handoverRequest, receipt_ids: ids, cash_received: Number(cashReceived) })
      setHandoverReference(result.reference)
      setCashReceipts((items) => items.map((receipt) => ids.includes(receipt.id) ? { ...receipt, status: 'reconciled' } : receipt))
      setCashReceived('')
      setHandoverRequest(crypto.randomUUID())
    } catch (error) { setHandoverError((error as Error).message) }
    finally { setHandoverBusy(false) }
  }

  return (
    <div className="space-y-6">
      {!productsOnly && <>
      {/* 1. Header with View Tabs */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
              Branch Operations & Manager Control
            </h1>
            <span className="text-xs bg-[#F0FAF3] text-[#075B38] border border-[#B7EBC6] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> Accra Central
            </span>
          </div>
          <p className="text-xs text-[#526458] mt-1">
            Manager: <strong>David K. Annan</strong> &bull; Credit Threshold: <strong>GH₵ 15,000.00</strong> &bull; Maker-Checker Segregation
          </p>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center gap-1 bg-[#F8FAF9] p-1 rounded-xl border border-[#DDE7DF] overflow-x-auto">
          {[
            { id: 'overview', label: 'Branch Overview' },
            { id: 'products', label: `Product Catalog (${products.length})` },
            { id: 'loans', label: `Loan Approvals (${pendingCount})` },
            { id: 'collections', label: 'Collections Audit' },
            { id: 'reports', label: 'Daily Reports' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#075B38] text-white shadow-xs'
                  : 'text-[#526458] hover:text-[#14251B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Manager Top Metric KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
          <span className="text-xs font-semibold text-[#526458] uppercase">Outstanding loan balances</span>
          <div className="text-2xl font-extrabold text-[#14251B] tabular-nums mt-1">
            {branchBalances ? formatCurrency(branchBalances.loans) : 'Unavailable'}
          </div>
          <span className="text-[11px] text-[#075B38] mt-2 block font-medium">Recorded branch loan balances</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
          <span className="text-xs font-semibold text-[#526458] uppercase">Confirmed savings balances</span>
          <div className="text-2xl font-extrabold text-[#075B38] tabular-nums mt-1">
            {branchBalances ? formatCurrency(branchBalances.savings) : 'Unavailable'}
          </div>
          <span className="text-[11px] text-[#526458] mt-2 block">Recorded branch savings accounts</span>
        </div>

        <div className="bg-[#FEF3C7]/40 p-5 rounded-2xl border border-[#FDE68A] shadow-xs">
          <span className="text-xs font-bold text-[#8A5100] uppercase">Pending Loan Approvals</span>
          <div className="text-2xl font-extrabold text-[#8A5100] tabular-nums mt-1">{pendingCount}</div>
          <span className="text-[11px] text-[#8A5100] mt-2 block font-medium">Awaiting Manager decision</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
          <span className="text-xs font-semibold text-[#526458] uppercase">Unreconciled Cash Handover</span>
          <div className="text-2xl font-extrabold text-[#8A5100] tabular-nums mt-1">
            {formatCurrency(totalCollectionsUnreconciled)}
          </div>
          <span className="text-[11px] text-[#526458] mt-2 block">
            {`${awaitingCash.length} field receipts awaiting handover`}
          </span>
        </div>
      </div>

      {/* 3. View: Overview */}
      </>}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#14251B]">Branch Operational Summary</h2>
              <span className="text-xs text-[#075B38] font-bold">Accra Central &bull; Phase 1</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F0FAF3] border border-[#DCF5E2] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#14251B] block">Field Collection Route Progress</span>
                  <span className="text-[#526458]">Officer: Kwame Osei Mensah (Makola Zone B)</span>
                </div>
                <button
                  onClick={() => handleTabChange('collections')}
                  className="px-3 py-1 bg-[#075B38] text-white rounded-lg font-bold text-xs cursor-pointer"
                >
                  Audit Handover
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FEF3C7]/40 border border-[#FDE68A] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#8A5100] block">{pendingCount} Loans Requiring Credit Approval</span>
                  <span className="text-[#526458]">Threshold: up to GH₵ 15,000.00 delegation limit</span>
                </div>
                <button
                  onClick={() => handleTabChange('loans')}
                  className="px-3 py-1 bg-[#8A5100] text-white rounded-lg font-bold text-xs cursor-pointer"
                >
                  Review Applications
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#14251B] block">Daily Close-of-Day General Ledger Balance</span>
                  <span className="text-[#526458]">Cash in Vault (1010) == Susu Liability (2010) + Repayments</span>
                </div>
                <button
                  onClick={() => handleTabChange('reports')}
                  className="px-3 py-1 border border-[#DDE7DF] bg-white text-[#14251B] rounded-lg font-bold text-xs cursor-pointer"
                >
                  View Reports
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B]">Maker-Checker Segregation Status</h2>
            <div className="p-4 rounded-xl border border-[#B7EBC6] bg-[#F0FAF3] text-xs space-y-2 text-[#075B38]">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-4 h-4 text-[#075B38]" />
                Enforced Internal Control Protocol
              </div>
              <p className="text-[11px] text-[#526458] leading-relaxed">
                Tellers and Field Officers (Makers) cannot self-approve loans or reconcile their own cash batches. All
                credit decisions and ledger postings require Branch Manager (Checker) sign-off.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. View: Product Catalog & Studio */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Products Control Header */}
          <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#075B38]" />
                <h2 className="text-base font-bold text-[#14251B]">
                  Branch Financial Products &amp; Credit Studio
                </h2>
              </div>
              <p className="text-xs text-[#526458] mt-0.5">
                Configure Savings, Individual Credit, and Group / Solidarity Loan Portfolios for Accra Central.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => openNewProductModal('savings')}
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#075B38] border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <PiggyBank className="w-4 h-4" /> + Savings Product
              </button>
              <button
                onClick={() => openNewProductModal('group_loan')}
                className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <Users className="w-4 h-4" /> + Group Loan (Solidarity)
              </button>
              <button
                onClick={() => openNewProductModal('individual_loan')}
                className="px-4 py-2 bg-[#075B38] hover:bg-[#06472F] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" /> + Individual Loan
              </button>
            </div>
          </div>

          {/* Product Category Statistics Banner */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#DDE7DF] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#526458] font-medium">
                <span>Active Products</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="text-2xl font-extrabold text-[#14251B] mt-1">
                {products.filter((p) => p.status === 'active').length} / {products.length}
              </div>
              <span className="text-[11px] text-[#075B38] font-medium mt-1 block">Live in client intake</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#DDE7DF] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#526458] font-medium">
                <span>Savings &amp; Susu</span>
                <PiggyBank className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                {products.filter((p) => p.category === 'savings').length}
              </div>
              <span className="text-[11px] text-[#526458] mt-1 block">Daily Susu &amp; Locked Target</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#DDE7DF] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#526458] font-medium">
                <span>Individual Loans</span>
                <Banknote className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-extrabold text-blue-700 mt-1">
                {products.filter((p) => p.category === 'individual_loan' && !p.is_group_loan).length}
              </div>
              <span className="text-[11px] text-[#526458] mt-1 block">Working Capital &amp; Express Advance</span>
            </div>

            <div className="bg-purple-50/70 p-4 rounded-xl border border-purple-200 shadow-xs">
              <div className="flex items-center justify-between text-xs text-purple-800 font-semibold">
                <span>Solidarity Group Loans</span>
                <Users className="w-4 h-4 text-purple-700" />
              </div>
              <div className="text-2xl font-extrabold text-purple-900 mt-1">
                {products.filter((p) => p.is_group_loan || p.category === 'group_loan').length}
              </div>
              <span className="text-[11px] text-purple-700 font-medium mt-1 block">
                Joint Liability &amp; Peer Guarantees
              </span>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All Products (${products.length})` },
              { id: 'savings', label: `Savings & Susu (${products.filter((p) => p.category === 'savings').length})` },
              { id: 'individual_loan', label: `Individual Loans (${products.filter((p) => p.category === 'individual_loan' && !p.is_group_loan).length})` },
              { id: 'group_loan', label: `Group / Solidarity Loans (${products.filter((p) => p.is_group_loan || p.category === 'group_loan').length})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setProductCategoryFilter(f.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  productCategoryFilter === f.id
                    ? 'bg-[#14251B] text-white shadow-xs'
                    : 'bg-white text-[#526458] border border-[#DDE7DF] hover:bg-[#F8FAF9]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {products
              .filter((p) => {
                if (productCategoryFilter === 'all') return true
                if (productCategoryFilter === 'savings') return p.category === 'savings'
                if (productCategoryFilter === 'individual_loan') return p.category === 'individual_loan' && !p.is_group_loan
                if (productCategoryFilter === 'group_loan') return p.category === 'group_loan' || p.is_group_loan
                return true
              })
              .map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl border border-[#DDE7DF] p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
                >
                  {/* Card Header */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#075B38] bg-[#F0FAF3] border border-[#B7EBC6] px-2 py-0.5 rounded-md">
                          {prod.code}
                        </span>
                        {prod.is_group_loan ? (
                          <span className="text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Users className="w-3 h-3" /> Group Solidarity
                          </span>
                        ) : prod.category === 'savings' ? (
                          <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <PiggyBank className="w-3 h-3" /> Susu Savings
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Banknote className="w-3 h-3" /> Individual Loan
                          </span>
                        )}
                      </div>

                      {prod.status === 'draft' ? (
                        <button type="button" disabled={!!changingProduct} onClick={() => handleToggleProductStatus(prod)}
                          className="rounded-lg border px-2 py-1 text-xs font-bold text-[#075B38]">Publish product</button>
                      ) : prod.status !== 'archived' && (
                        <button type="button" role="switch" aria-checked={prod.status === 'active'}
                          aria-label={`Available for new assignments: ${prod.name}`} disabled={!!changingProduct}
                          onClick={() => handleToggleProductStatus(prod)}
                          className={`rounded-full border px-2 py-1 text-xs font-bold ${prod.status === 'active' ? 'bg-emerald-100 text-emerald-900' : 'bg-gray-100 text-gray-700'}`}>
                          {prod.status === 'active' ? 'Available' : 'Disabled'}
                        </button>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[#14251B] mt-2.5">{prod.name}</h3>
                    <p className="text-xs text-[#526458] mt-1 line-clamp-2 leading-relaxed">
                      {prod.description || 'Ghanaian microfinance financial instrument for Accra Central traders.'}
                    </p>
                  </div>

                  {/* Financial Parameters Matrix */}
                  <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F8FAF9] border border-[#EFF4F0] text-xs">
                    <div>
                      <span className="text-[11px] text-[#526458] block">Limit / Range:</span>
                      <strong className="text-sm font-extrabold text-[#14251B]">
                        {formatCurrency(prod.min_amount)} – {formatCurrency(prod.max_amount)}
                      </strong>
                    </div>

                    <div>
                      <span className="text-[11px] text-[#526458] block">
                        {prod.category === 'savings' ? 'Interest p.a.:' : 'Monthly Interest:'}
                      </span>
                      <strong className="text-sm font-extrabold text-[#075B38]">
                        {prod.interest_calc_method === 'fixed' ? `${formatCurrency(prod.fixed_interest_amount ?? 0)} fixed` : `${prod.interest_rate}% (${prod.category === 'savings' ? 'annual' : 'monthly'})`}
                      </strong>
                    </div>

                    <div>
                      <span className="text-[11px] text-[#526458] block">
                        {prod.category === 'savings' ? 'Cycle Days:' : 'Tenure / Term:'}
                      </span>
                      <span className="font-semibold text-[#14251B]">
                        {prod.category === 'savings'
                          ? `${prod.cycle_days || 31} Days Cycle`
                          : `${prod.min_tenure_months} – ${prod.max_tenure_months} Months`}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-[#526458] block">Schedule:</span>
                      <span className="font-semibold text-[#14251B] capitalize">
                        {repaymentFrequencyLabel(prod.repayment_frequency)}
                      </span>
                    </div>
                  </div>

                  {/* Specialized Callouts: Group Loan vs Savings */}
                  {prod.is_group_loan ? (
                    <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-200 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-purple-900">
                        <ShieldAlert className="w-3.5 h-3.5 text-purple-700" />
                        <span>Joint &amp; Several Liability (Peer Guarantee)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-purple-800">
                        <div>
                          &bull; Group Size: <strong>{prod.min_group_size} – {prod.max_group_size} members</strong>
                        </div>
                        <div>
                          &bull; Collateral: <strong>{prod.compulsory_savings_pct}% in savings</strong>
                        </div>
                        <div>
                          &bull; Meetings: <strong className="capitalize">{prod.meeting_cycle} center</strong>
                        </div>
                        <div>
                          &bull; Leader Sign-off: <strong>{prod.group_leader_approval ? 'Required' : 'Optional'}</strong>
                        </div>
                      </div>
                    </div>
                  ) : prod.category === 'savings' ? (
                    <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs space-y-1 text-emerald-900">
                      <div className="flex items-center gap-1 font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Susu Commission &amp; Withdrawal Policy</span>
                      </div>
                      <div className="text-[11px] text-emerald-800 space-y-0.5">
                        <p>
                          &bull; Fee Model:{' '}
                          <strong>
                            {prod.fee_deduction_model === 'first_day_commission'
                              ? '1st Day Deposit Commission'
                              : prod.fee_deduction_model === 'monthly_maintenance'
                              ? 'Monthly Maintenance Fee'
                              : 'Zero Commission'}
                          </strong>
                        </p>
                        <p>
                          &bull; Emergency Early Withdrawal:{' '}
                          <strong>{prod.allow_emergency_withdrawal ? 'Permitted' : 'Locked till cycle close'}</strong>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 space-y-1">
                      <div className="flex items-center gap-1 font-bold">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>Direct Individual Credit Facility</span>
                      </div>
                      <div className="text-[11px] text-blue-800 flex items-center justify-between">
                        <span>Fee: {prod.processing_fee_pct}%</span>
                        <span>Grace: {prod.grace_period_days} days</span>
                      </div>
                    </div>
                  )}

                  {/* Card Actions Footer */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EFF4F0]">
                    {prod.category !== 'savings' && prod.status === 'active' && (
                      <Link to={`${productsOnly ? '/admin' : '/manager'}/assignments?product=${encodeURIComponent(prod.id)}`}
                        className="rounded-lg border px-3 py-1.5 text-xs font-bold text-[#075B38]">Assign product</Link>
                    )}
                    <button
                      onClick={() => openEditProductModal(prod)}
                      className="px-3 py-1.5 bg-[#F8FAF9] hover:bg-[#EEF2F0] text-[#14251B] border border-[#DDE7DF] rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Configuration
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(prod)}
                      className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg cursor-pointer transition-colors"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {activeTab === 'loans' && (
        <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-xs overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-[#075B38]" />
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
                  Loans to review
                </h2>
                <p className="text-xs text-[#526458]">Review applications and issue offers</p>
              </div>
            </div>
            <span className="text-xs text-[#075B38] font-bold bg-[#F0FAF3] px-3 py-1 rounded-lg border border-[#B7EBC6]">
              Manager Limit: GH₵ 15,000.00
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Application Ref</th>
                  <th className="py-2.5 px-3">Applicant Name</th>
                  <th className="py-2.5 px-3">Business Trade</th>
                  <th className="py-2.5 px-3 text-right">Requested</th>
                  <th className="py-2.5 px-3 text-right">Est. Monthly Income</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7DF]">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">
                      {app.applicationNumber}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{app.customerName}</td>
                    <td className="py-3 px-3 text-[#526458]">{app.businessType}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                      {formatCurrency(app.amountRequested)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#526458] tabular-nums">
                      {formatCurrency(app.monthlyIncomeEstimate)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => {
                          setDisbursementDate(applicationOffers[app.id]?.disbursement_date ?? '')
                          setPaymentReference('')
                          setDecisionReason('')
                          setSelectedApp(app)
                        }}
                        className="px-3 py-1 bg-[#075B38] hover:bg-[#06472F] text-white rounded-lg font-semibold text-xs cursor-pointer shadow-xs"
                      >
                        Inspect & Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. View: Collections Audit */}
      {activeTab === 'collections' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#14251B]">
                Field Officer Cash Handover Verification & Audit
              </h2>
              <p className="text-xs text-[#526458]">
                Reconcile physical cash counts with provisional field receipts before GL posting
              </p>
            </div>
            <span className="text-xs font-bold text-[#075B38] bg-[#F0FAF3] border border-[#B7EBC6] px-3 py-1 rounded-xl">
              Daily Close Verification
            </span>
          </div>

          <div className="space-y-3 rounded-xl border bg-[#F8FAF9] p-4 text-sm">
            {handoverError && <p role="alert" className="text-red-700">{handoverError}</p>}
            {handoverReference && <p role="status" className="font-semibold text-[#075B38]">Cash received. Reference {handoverReference}</p>}
            {!awaitingCash.length && !handoverError && <p>No receipts are awaiting cash handover.</p>}
            <div className="grid items-end gap-3 sm:grid-cols-3">
              <label>Field officer
                <select className="block w-full rounded-lg border p-2" value={handoverOfficer} disabled={handoverBusy}
                  onChange={(event) => { setHandoverOfficer(event.target.value); setHandoverRequest(crypto.randomUUID()); setHandoverError('') }}>
                  <option value="">Select officer</option>
                  {handoverOfficers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <div>Expected cash<strong className="block">{formatCurrency(expectedPesewas / 100)} ({handoverReceipts.length} receipts)</strong></div>
              <label>Cash received (GHS)
                <input type="number" min="0.01" step="0.01" className="block w-full rounded-lg border p-2" value={cashReceived}
                  disabled={handoverBusy} onChange={(event) => { setCashReceived(event.target.value); setHandoverRequest(crypto.randomUUID()) }} />
              </label>
            </div>
            {cashReceived && <p>Difference: {formatCurrency((Math.round(Number(cashReceived) * 100) - expectedPesewas) / 100)}</p>}
            <button type="button" onClick={confirmHandover}
              disabled={handoverBusy || !handoverReceipts.length || Math.round(Number(cashReceived) * 100) !== expectedPesewas}
              className="rounded-lg bg-[#075B38] px-4 py-2 font-bold text-white disabled:opacity-50">
              {handoverBusy ? 'Confirming...' : 'Confirm cash received'}
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F0]">
                {(handoverOfficer ? cashReceipts.filter((receipt) => receipt.officer_id === handoverOfficer && receipt.collection_method === "cash") : awaitingCash).map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAF9]">
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">{c.reference}</td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{c.customer_name}</td>
                    <td className="py-3 px-3 text-[#526458]">{c.location}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                      {formatCurrency(c.amount)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={c.status} label={c.status === 'pending_reconciliation' ? 'Awaiting cash handover' : c.status === 'reconciled' ? 'Cash received' : undefined} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <section className="space-y-4 rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Loan collections report</h2>
              {collectionsReport && <p className="text-sm text-[#526458]">As of {collectionsReport.as_of}</p>}
            </div>
            <button onClick={() => window.print()} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold">
              <Printer className="w-4 h-4" /> Print report
            </button>
          </div>
          {reportError && <p role="alert" className="text-sm text-red-700">{reportError}</p>}
          {!collectionsReport && !reportError && <p className="text-sm">Loading scheduled repayments?</p>}
          {collectionsReport && (
            <>
              <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAF9] p-3 text-sm">
                <div><dt>Due today</dt><dd className="font-bold">{formatCurrency(collectionsReport.due_today)}</dd></div>
                <div><dt>Overdue</dt><dd className="font-bold">{formatCurrency(collectionsReport.overdue)}</dd></div>
              </dl>
              {collectionsReport.loans_without_schedule > 0 && (
                <p className="text-xs text-[#526458]">{collectionsReport.loans_without_schedule} open loans have no dated schedule on file.</p>
              )}
              {collectionsReport.installments.length ? (
                <div className="overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr><th>Loan</th><th>Customer</th><th>Due date</th><th>Days overdue</th><th className="text-right">Amount due</th></tr></thead>
                    <tbody className="divide-y">
                      {collectionsReport.installments.map((row) => (
                        <tr key={`${row.loan_id}-${row.due_date}`}>
                          <td className="py-2">{row.loan_number}<span className="block text-[#526458]">{row.product_name}</span></td>
                          <td>{row.customer_name}</td><td>{row.due_date}</td><td>{row.days_overdue}</td>
                          <td className="text-right font-semibold">{formatCurrency(row.amount_due)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-sm">No scheduled repayments are due or overdue.</p>}
            </>
          )}
        </section>
      )}

      {selectedApp && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-[#14251B] text-base">
                Loan Application Review — {selectedApp.applicationNumber}
              </h3>
              <button onClick={() => setSelectedApp(null)} className="text-[#526458] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8FAF9] rounded-xl border">
                  <div>
                    <span className="text-[#526458] block">Applicant:</span>
                    <strong className="text-sm text-[#14251B]">{selectedApp.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-[#526458] block">Requested Amount:</span>
                    <strong className="text-sm text-[#075B38]">{formatCurrency(selectedApp.amountRequested)}</strong>
                  </div>
                  <div>
                    <span className="text-[#526458] block">Business:</span>
                    <span>{selectedApp.businessType}</span>
                  </div>
                  <div>
                    <span className="text-[#526458] block">Estimated Income:</span>
                    <span>{formatCurrency(selectedApp.monthlyIncomeEstimate)} / month</span>
                  </div>
                </div>

                {selectedPricing && (
                  <dl className="grid grid-cols-2 gap-2 rounded-xl bg-[#F0FAF3] p-3">
                    <dt>Loan product</dt><dd>{selectedPricing.product_name}</dd>
                    <dt>Interest</dt><dd>{formatCurrency(selectedPricing.total_interest)}</dd>
                    <dt>Processing fee</dt><dd>{formatCurrency(selectedPricing.processing_fee)}</dd>
                    <dt>Total to repay</dt><dd>{formatCurrency(selectedPricing.total_repayable)}</dd>
                    <dt>Installments</dt><dd>{selectedPricing.installments.length}</dd>
                  </dl>
                )}
                <div>
                  <span className="text-[#526458] block mb-1">Stated Purpose:</span>
                  <p className="p-2.5 bg-[#F8FAF9] rounded-lg border text-[#14251B]">{selectedApp.purpose}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">
                    Manager Review Justification / Reason:
                  </label>
                  <textarea
                    rows={2}
                    value={decisionReason}
                    onChange={(e) => setDecisionReason(e.target.value)}
                    placeholder="e.g. Verified stall in Makola, healthy cashflow, approved within delegation limit."
                    className="w-full text-xs p-2.5 border rounded-lg bg-[#F8FAF9] focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>

                {selectedOffer && <p>Estimated APR {selectedOffer.estimated_apr.toFixed(2)}% ? {selectedOffer.schedule.length} scheduled payments</p>}
                {['under_review', 'offer_ready', 'offer_accepted'].includes(selectedApp.status) && (
                  <div className="space-y-3 border-t pt-3">
                    <label className="block font-semibold">
                      Planned disbursement date
                      <input type="date" value={disbursementDate} onChange={(event) => setDisbursementDate(event.target.value)}
                        className="mt-1 block rounded-lg border p-2" />
                    </label>
                    <div className="flex justify-end gap-2">
                      {selectedApp.status === 'under_review' && (
                        <button disabled={reviewPending} onClick={() => handleDecision('rejected')} className="rounded-lg border px-3 py-2 text-red-700">Reject application</button>
                      )}
                      <button disabled={reviewPending || !disbursementDate} onClick={() => handleDecision('approved')}
                        className="rounded-lg bg-[#075B38] px-3 py-2 font-semibold text-white disabled:opacity-50">
                        {selectedOffer ? 'Issue updated offer' : 'Approve and issue offer'}
                      </button>
                    </div>
                  </div>
                )}
                {selectedApp.status === 'offer_accepted' && selectedOffer && (
                  <div className="space-y-2 border-t pt-3">
                    <p>Agreed disbursement date {selectedOffer.disbursement_date}</p>
                    <label className="block font-semibold">
                      Confirmed payment reference
                      <input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)}
                        maxLength={120} className="mt-1 block w-full rounded-lg border p-2" />
                    </label>
                    <button disabled={reviewPending || !paymentReference.trim()} onClick={handleDisbursement}
                      className="rounded-lg bg-[#075B38] px-3 py-2 font-semibold text-white disabled:opacity-50">
                      Record confirmed disbursement
                    </button>
                  </div>
                )}
                {selectedOffer?.payment_reference && <p>Disbursement reference {selectedOffer.payment_reference}</p>}
              </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 8. Product Configuration Studio Modal (Branch Manager)                  */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full border border-[#DDE7DF] shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#042B1D] to-[#075B38] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                  <Layers className="w-5 h-5 text-[#86EFAC]" />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg">
                    {editingProduct ? 'Edit Product Configuration' : 'Product Configuration Studio'}
                  </h3>
                  <p className="text-xs text-white/80">
                    Define credit terms, interest formulas, and solidarity group constraints.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveProduct} className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* Category Selector Tabs */}
              <div>
                <label className="block text-xs font-bold text-[#14251B] mb-2 uppercase tracking-wide">
                  Select Product Category:
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      id: 'individual_loan',
                      label: 'Individual Loan',
                      sub: 'Single borrower micro-credit',
                      icon: <Banknote className="w-4 h-4 text-blue-600" />,
                      color: 'border-blue-500 bg-blue-50/50 text-blue-900',
                    },
                    {
                      id: 'group_loan',
                      label: 'Group / Solidarity Loan',
                      sub: 'Peer guarantee & joint liability',
                      icon: <Users className="w-4 h-4 text-purple-600" />,
                      color: 'border-purple-500 bg-purple-50/50 text-purple-900',
                    },
                    {
                      id: 'savings',
                      label: 'Savings & Susu',
                      sub: 'Daily deposit & target lock',
                      icon: <PiggyBank className="w-4 h-4 text-emerald-600" />,
                      color: 'border-emerald-500 bg-emerald-50/50 text-emerald-900',
                    },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        const isGrp = cat.id === 'group_loan'
                        const isSav = cat.id === 'savings'
                        setProdForm((prev) => ({
                          ...prev,
                          category: cat.id as any,
                          is_group_loan: isGrp,
                          repayment_frequency: isSav ? 'daily' : isGrp ? 'weekly' : 'monthly',
                          grace_period_days: isGrp ? 14 : isSav ? 0 : 7,
                          cycle_days: isSav ? 31 : prev.cycle_days,
                          interest_rate: isSav ? 5.0 : isGrp ? 2.9 : 3.5,
                          interest_calc_method: 'flat',
                          fixed_interest_amount: null,
                          repayment_options: [],
                        }))
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        prodForm.category === cat.id
                          ? `${cat.color} border-2 shadow-xs ring-1 ring-black/5`
                          : 'border-[#DDE7DF] hover:bg-[#F8FAF9]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold mb-0.5">
                        {cat.icon}
                        <span>{cat.label}</span>
                      </div>
                      <span className="text-[11px] text-[#526458] block">{cat.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Two Column Layout: Configuration vs Live Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Form Fields */}
                <div className="lg:col-span-7 space-y-4">
                  {/* General Info */}
                  <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#EFF4F0] space-y-3">
                    <h4 className="font-bold text-[#14251B] flex items-center gap-1.5 text-xs uppercase tracking-wide">
                      <FileCheck className="w-3.5 h-3.5 text-[#075B38]" /> General Specification
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Product Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.code}
                          onChange={(e) => setProdForm({ ...prodForm, code: e.target.value.toUpperCase() })}
                          placeholder="e.g. LOAN-GRP-01"
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg font-mono font-bold bg-white text-xs focus:ring-2 focus:ring-[#075B38]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodForm.name}
                          onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                          placeholder="e.g. Makola Solidarity Women Loan"
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs font-semibold focus:ring-2 focus:ring-[#075B38]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                        Product Description
                      </label>
                      <textarea
                        rows={2}
                        value={prodForm.description}
                        onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                        placeholder="Purpose, target trader demographic, and qualification rules..."
                        className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs focus:ring-2 focus:ring-[#075B38]"
                      />
                    </div>
                  </div>

                  {/* Limits and Financial Terms */}
                  <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#EFF4F0] space-y-3">
                    <h4 className="font-bold text-[#14251B] flex items-center gap-1.5 text-xs uppercase tracking-wide">
                      <Coins className="w-3.5 h-3.5 text-[#075B38]" /> Financial Limits &amp; Rates
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Min Amount (GH₵)
                        </label>
                        <input
                          type="number"
                          step="10"
                          value={prodForm.min_amount}
                          onChange={(e) => setProdForm({ ...prodForm, min_amount: Number(e.target.value) })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Max Amount (GH₵)
                        </label>
                        <input
                          type="number"
                          step="50"
                          value={prodForm.max_amount}
                          onChange={(e) => setProdForm({ ...prodForm, max_amount: Number(e.target.value) })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          {prodForm.category === 'savings' ? 'Annual Interest (% p.a.)' : prodForm.interest_calc_method === 'fixed' ? 'Fixed Interest Amount (GH?)' : 'Monthly Interest Rate (%)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={prodForm.interest_calc_method === 'fixed' ? prodForm.fixed_interest_amount ?? '' : prodForm.interest_rate}
                          onChange={(e) => setProdForm({
                            ...prodForm,
                            ...(prodForm.interest_calc_method === 'fixed'
                              ? { fixed_interest_amount: e.target.value === '' ? null : Number(e.target.value) }
                              : { interest_rate: Number(e.target.value) }),
                          })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs font-bold text-[#075B38]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Interest Calculation Method
                        </label>
                        <select
                          value={prodForm.interest_calc_method}
                          onChange={(e) => setProdForm({
                            ...prodForm,
                            interest_calc_method: e.target.value as typeof prodForm.interest_calc_method,
                            repayment_options: prodForm.repayment_options.map((option) => ({
                              ...option, interest_rate: null, fixed_interest_amount: null,
                            })),
                          })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs"
                        >
                          <option value="flat">Flat interest</option>
                          {prodForm.category !== 'savings' && <option value="fixed">Fixed interest amount</option>}
                          <option value="reducing_balance">Reducing Balance Formula</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Min Term (Months)
                        </label>
                        <input
                          type="number"
                          value={prodForm.min_tenure_months}
                          onChange={(e) => setProdForm({ ...prodForm, min_tenure_months: Number(e.target.value) })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Max Term (Months)
                        </label>
                        <input
                          type="number"
                          value={prodForm.max_tenure_months}
                          onChange={(e) => setProdForm({ ...prodForm, max_tenure_months: Number(e.target.value) })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Default repayment frequency
                        </label>
                        <select
                          value={prodForm.repayment_frequency}
                          onChange={(e) => setProdForm({ ...prodForm, repayment_frequency: e.target.value as RepaymentFrequency })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs"
                        >
                          {Object.entries(repaymentFrequencies).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {prodForm.category !== 'savings' && (
                    <section className="space-y-3 rounded-xl border p-4">
                      <h4 className="font-bold">Repayment options</h4>
                      <p className="text-[#526458]">Set the time to repay in months. Each option uses the product defaults unless you customize it.</p>
                      {prodForm.repayment_options.map((option, index) => (
                        <div key={index} className="space-y-2 rounded-lg border p-3">
                          <div className="flex items-end justify-between gap-3">
                            <label>Time to repay (months)
                              <input type="number" required min={prodForm.min_tenure_months} max={prodForm.max_tenure_months}
                                className="block w-28 rounded-lg border p-2" value={option.term_months || ''}
                                onChange={(event) => updateRepaymentOption(index, { term_months: Number(event.target.value) })} />
                            </label>
                            <button type="button" className="text-red-700" onClick={() => setProdForm({
                              ...prodForm, repayment_options: prodForm.repayment_options.filter((_, position) => position !== index),
                            })}>Remove</button>
                          </div>
                          <details>
                            <summary className="cursor-pointer font-semibold">Advanced pricing and frequency</summary>
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              <label>Payment frequency
                                <select className="block w-full rounded-lg border p-2" value={option.repayment_frequency ?? ''}
                                  onChange={(event) => updateRepaymentOption(index, { repayment_frequency: (event.target.value as RepaymentFrequency) || null })}>
                                  <option value="">Use product default</option>
                                  {Object.entries(repaymentFrequencies).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                              </label>
                              <label>{prodForm.interest_calc_method === 'fixed' ? 'Fixed interest (GH?)' : 'Monthly interest rate (%)'}
                                <input type="number" min="0" step="0.01" placeholder="Use product default"
                                  className="block w-full rounded-lg border p-2"
                                  value={(prodForm.interest_calc_method === 'fixed' ? option.fixed_interest_amount : option.interest_rate) ?? ''}
                                  onChange={(event) => {
                                    const value = event.target.value === '' ? null : Number(event.target.value)
                                    updateRepaymentOption(index, prodForm.interest_calc_method === 'fixed'
                                      ? { fixed_interest_amount: value } : { interest_rate: value })
                                  }} />
                              </label>
                            </div>
                          </details>
                        </div>
                      ))}
                      <button type="button" className="font-semibold text-[#075B38]" onClick={() => {
                        const used = new Set(prodForm.repayment_options.map((option) => option.term_months))
                        const term = Array.from({ length: Math.max(0, prodForm.max_tenure_months - prodForm.min_tenure_months + 1) },
                          (_, index) => prodForm.min_tenure_months + index).find((value) => !used.has(value))
                        if (term === undefined) {
                          toast.error('No available term', 'Expand the loan term limits to add another option.')
                          return
                        }
                        setProdForm({ ...prodForm, repayment_options: [...prodForm.repayment_options, { term_months: term }] })
                      }}>Add repayment option</button>
                      <div className="flex flex-wrap items-end gap-2 border-t pt-3">
                        <label>Sample loan amount (GH?)
                          <input type="number" min="0.01" step="0.01" className="block rounded-lg border p-2"
                            placeholder={String(prodForm.min_amount)} value={sampleAmount} onChange={(event) => setSampleAmount(event.target.value)} />
                        </label>
                        <button type="button" onClick={handlePreview} className="rounded-lg border px-3 py-2 font-bold">Preview payments</button>
                      </div>
                      {visiblePreview?.error && <p role="alert" className="text-red-700">{visiblePreview.error}</p>}
                      {visiblePreview?.quotes && <div className="overflow-auto">
                        <table className="w-full text-left">
                          <thead><tr>{['Term', 'Frequency', 'Payments', 'Interest', 'Fees', 'Est. APR', 'Total'].map((label) => <th key={label} className="p-1">{label}</th>)}</tr></thead>
                          <tbody>{visiblePreview.quotes.map((quote) => {
                            const low = Math.min(...quote.installments)
                            const high = Math.max(...quote.installments)
                            return <tr key={quote.term_months} className="border-t align-top">
                              <td className="p-1">{quote.term_months} mo.</td><td className="p-1">{repaymentFrequencyLabel(quote.repayment_frequency)}</td>
                              <td className="p-1">{quote.installments.length} ? {formatCurrency(low)}{low !== high && `?${formatCurrency(high)}`}</td>
                              <td className="p-1">{formatCurrency(quote.total_interest)}</td><td className="p-1">{formatCurrency(quote.processing_fee)}</td>
                              <td className="p-1">{quote.estimated_apr.toFixed(2)}%</td><td className="p-1 font-bold">{formatCurrency(quote.total_repayable)}</td>
                            </tr>
                          })}</tbody>
                        </table>
                      </div>}
                    </section>
                  )}

                  {/* Specialized Section: Group / Solidarity Loan */}
                  {prodForm.category === 'group_loan' && (
                    <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 space-y-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-purple-700" />
                        <h4 className="font-bold text-purple-950 uppercase tracking-wide text-xs">
                          Group Loan &amp; Solidarity Configuration
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-purple-900 mb-1">
                            Min Group Size (Members)
                          </label>
                          <input
                            type="number"
                            min="2"
                            max="20"
                            value={prodForm.min_group_size}
                            onChange={(e) => setProdForm({ ...prodForm, min_group_size: Number(e.target.value) })}
                            className="w-full p-2 border border-purple-300 rounded-lg bg-white text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-purple-900 mb-1">
                            Max Group Size (Members)
                          </label>
                          <input
                            type="number"
                            min="2"
                            max="30"
                            value={prodForm.max_group_size}
                            onChange={(e) => setProdForm({ ...prodForm, max_group_size: Number(e.target.value) })}
                            className="w-full p-2 border border-purple-300 rounded-lg bg-white text-xs font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-purple-900 mb-1">
                            Compulsory Savings Collateral (% of Loan)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={prodForm.compulsory_savings_pct}
                            onChange={(e) => setProdForm({ ...prodForm, compulsory_savings_pct: Number(e.target.value) })}
                            className="w-full p-2 border border-purple-300 rounded-lg bg-white text-xs font-bold text-purple-900"
                          />
                          <span className="text-[10px] text-purple-700 mt-0.5 block">
                            Held in Susu account as cash reserve
                          </span>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-purple-900 mb-1">
                            Center Meeting Frequency
                          </label>
                          <select
                            value={prodForm.meeting_cycle}
                            onChange={(e) => setProdForm({ ...prodForm, meeting_cycle: e.target.value as any })}
                            className="w-full p-2 border border-purple-300 rounded-lg bg-white text-xs"
                          >
                            <option value="weekly">Weekly Center Meeting</option>
                            <option value="biweekly">Bi-Weekly Center Meeting</option>
                            <option value="monthly">Monthly Center Meeting</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-purple-200">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodForm.peer_guarantee}
                            onChange={(e) => setProdForm({ ...prodForm, peer_guarantee: e.target.checked })}
                            className="w-4 h-4 text-purple-600 rounded"
                          />
                          <span className="font-bold text-purple-900">
                            Enforce Joint Liability (Solidarity Peer Guarantee)
                          </span>
                        </label>
                        <p className="text-[10px] text-purple-700 pl-6">
                          Every member co-signs each other&apos;s loan. Default by one member freezes future loan
                          cycles for the entire group.
                        </p>

                        <label className="flex items-center gap-2 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={prodForm.group_leader_approval}
                            onChange={(e) => setProdForm({ ...prodForm, group_leader_approval: e.target.checked })}
                            className="w-4 h-4 text-purple-600 rounded"
                          />
                          <span className="font-semibold text-purple-900">
                            Require Group Leader Sign-off on Applications
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Specialized Section: Savings */}
                  {prodForm.category === 'savings' && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                      <div className="flex items-center gap-2">
                        <PiggyBank className="w-4 h-4 text-emerald-700" />
                        <h4 className="font-bold text-emerald-950 uppercase tracking-wide text-xs">
                          Susu &amp; Savings Rules
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-emerald-900 mb-1">
                            Cycle Duration (Days)
                          </label>
                          <input
                            type="number"
                            value={prodForm.cycle_days}
                            onChange={(e) => setProdForm({ ...prodForm, cycle_days: Number(e.target.value) })}
                            className="w-full p-2 border border-emerald-300 rounded-lg bg-white text-xs font-bold"
                          />
                          <span className="text-[10px] text-emerald-700 mt-0.5 block">Traditional Susu is 31 days</span>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-emerald-900 mb-1">
                            Fee Deduction Model
                          </label>
                          <select
                            value={prodForm.fee_deduction_model}
                            onChange={(e) => setProdForm({ ...prodForm, fee_deduction_model: e.target.value as any })}
                            className="w-full p-2 border border-emerald-300 rounded-lg bg-white text-xs"
                          >
                            <option value="first_day_commission">1st Day Deposit as Commission</option>
                            <option value="monthly_maintenance">Fixed Monthly Account Maintenance</option>
                            <option value="none">Zero Commission (Free Susu)</option>
                          </select>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-emerald-200">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodForm.allow_emergency_withdrawal}
                            onChange={(e) => setProdForm({ ...prodForm, allow_emergency_withdrawal: e.target.checked })}
                            className="w-4 h-4 text-emerald-600 rounded"
                          />
                          <span className="font-semibold text-emerald-900">
                            Allow Emergency Mid-Cycle Withdrawals
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Live Product Card Preview */}
                <div className="lg:col-span-5 space-y-3 sticky top-0">
                  <div className="flex items-center justify-between text-xs font-bold text-[#526458]">
                    <span>LIVE INTAKE PREVIEW</span>
                    <span className="text-[#075B38] flex items-center gap-1 font-semibold">
                      <Sparkles className="w-3.5 h-3.5" /> Client View
                    </span>
                  </div>

                  <div className="rounded-2xl border-2 border-dashed border-[#075B38]/30 p-5 bg-[#F8FAF9] space-y-4 shadow-sm">
                    {/* Badge header */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-extrabold text-[#075B38] bg-white border border-[#B7EBC6] px-2 py-0.5 rounded-md shadow-2xs">
                        {prodForm.code || 'CODE-01'}
                      </span>
                      {prodForm.category === 'group_loan' ? (
                        <span className="text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Users className="w-3 h-3" /> Group Solidarity
                        </span>
                      ) : prodForm.category === 'savings' ? (
                        <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <PiggyBank className="w-3 h-3" /> Susu Savings
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Banknote className="w-3 h-3" /> Individual Loan
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-extrabold text-[#14251B]">
                        {prodForm.name || 'Sample Product Name'}
                      </h4>
                      <p className="text-xs text-[#526458] mt-1 leading-relaxed">
                        {prodForm.description || 'Configured Ghanaian microfinance product terms.'}
                      </p>
                    </div>

                    {/* Preview Matrix */}
                    <div className="p-3 bg-white rounded-xl border border-[#DDE7DF] grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-[#526458] block uppercase">Allowed Limit</span>
                        <strong className="text-xs font-bold text-[#14251B]">
                          {formatCurrency(prodForm.min_amount)} – {formatCurrency(prodForm.max_amount)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#526458] block uppercase">Interest Rate</span>
                        <strong className="text-xs font-bold text-[#075B38]">
                          {prodForm.interest_calc_method === 'fixed' ? `${formatCurrency(prodForm.fixed_interest_amount ?? 0)} fixed` : `${prodForm.interest_rate}% ${prodForm.category === 'savings' ? 'p.a.' : 'monthly'}`}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#526458] block uppercase">Schedule</span>
                        <span className="font-semibold text-[#14251B] capitalize">
                          {repaymentFrequencyLabel(prodForm.repayment_frequency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#526458] block uppercase">Term</span>
                        <span className="font-semibold text-[#14251B]">
                          {prodForm.category === 'savings'
                            ? `${prodForm.cycle_days} Days`
                            : `${prodForm.min_tenure_months}-${prodForm.max_tenure_months} Mos`}
                        </span>
                      </div>
                    </div>

                    {/* Group Loan Preview Box */}
                    {prodForm.category === 'group_loan' && (
                      <div className="p-3 bg-purple-100/60 rounded-xl border border-purple-200 text-[11px] text-purple-900 space-y-1.5">
                        <div className="flex items-center gap-1 font-bold">
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                          <span>Joint Liability Guarantee Active</span>
                        </div>
                        <p className="text-purple-800">
                          &bull; Group Cluster: {prodForm.min_group_size} to {prodForm.max_group_size} traders
                          <br />
                          &bull; Mandatory Collateral: {prodForm.compulsory_savings_pct}% Susu deposit
                          <br />
                          &bull; Meeting Cycle: {prodForm.meeting_cycle.toUpperCase()} center gatherings
                        </p>
                      </div>
                    )}

                    {/* Susu Preview Box */}
                    {prodForm.category === 'savings' && (
                      <div className="p-3 bg-emerald-100/60 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 space-y-1">
                        <div className="flex items-center gap-1 font-bold">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{prodForm.cycle_days}-Day Susu Cycle</span>
                        </div>
                        <p className="text-emerald-800">
                          Commission:{' '}
                          {prodForm.fee_deduction_model === 'first_day_commission'
                            ? '1st day contribution retained as fee'
                            : 'No fee'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#DDE7DF]">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-[#DDE7DF] text-[#526458] hover:bg-[#F8FAF9] rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#075B38] hover:bg-[#06472F] text-white rounded-xl font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {editingProduct ? 'Save Changes' : 'Activate Product in Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}


