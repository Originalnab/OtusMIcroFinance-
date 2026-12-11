import { CollectionsReport } from '../../components/common/CollectionsReport'
import { ProductCatalog } from './ProductCatalog'
import { WorkspaceHeader, WorkspaceDialog, ConfirmAction, formControl, primaryAction, secondaryAction } from '../../components/common/Workspace'
import { PageHero } from '../../components/common/PageHero'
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
  recordHandoverDifference,
  fetchReceiptCorrections,
  decideReceiptCorrection,
  fetchHandoverDifferences,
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
  const [approvalSearch, setApprovalSearch] = useState('')
  const approvalStage = new URLSearchParams(location.search).get('status') ?? ''
  const setApprovalStage = (status: string) => navigate({ pathname: location.pathname, search: status ? new URLSearchParams({ status }).toString() : '' }, { replace: true })
  const approvalRows = applications.filter((item) => (!approvalStage || item.status === approvalStage) &&
    `${item.customerName} ${item.applicationNumber}`.toLowerCase().includes(approvalSearch.trim().toLowerCase()))

  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null)
  const [decisionReason, setDecisionReason] = useState('')
  const [disbursementDate, setDisbursementDate] = useState('')
  const [paymentReference, setPaymentReference] = useState('')
  const [reviewAction, setReviewAction] = useState<'approved' | 'rejected' | 'disburse' | null>(null)
  const [differenceNote, setDifferenceNote] = useState('')
  const [reviewHandover, setReviewHandover] = useState(false)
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
  const [productsError, setProductsError] = useState('')
  const [savingProduct, setSavingProduct] = useState(false)
  const [productActionError, setProductActionError] = useState('')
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
    setProductsError('')
    fetchProducts()
      .then((data) => setProducts(data || []))
      .catch((error: Error) => setProductsError(error.message || 'Could not load products.'))
      .finally(() => setProductsLoading(false))
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const openNewProductModal = (category: 'savings' | 'individual_loan' | 'group_loan' = 'individual_loan') => {
    setEditingProduct(null)
    setProductActionError('')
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
    setProductActionError('')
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
    if (savingProduct) return
    setProductActionError('')
    if (!prodForm.name.trim() || !prodForm.code.trim()) {
      setProductActionError('Enter a product code and name.')
      return
    }
    if (prodForm.min_amount > prodForm.max_amount) {
      setProductActionError('Minimum amount cannot exceed maximum amount.')
      return
    }

    setSavingProduct(true)
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          ...prodForm,
          is_group_loan: prodForm.category === 'group_loan',
        })
        toast.success(
          'Product saved',
          `Updated terms for ${prodForm.name}.`
        )
      } else {
        await createProduct({
          ...prodForm,
          status: 'draft',
          is_group_loan: prodForm.category === 'group_loan',
        })
        toast.success(
          'Product draft saved',
          `Publish "${prodForm.name}" when its terms are ready.`
        )
      }
      setIsProductModalOpen(false)
      loadProducts()
    } catch (err: any) {
      setProductActionError(err?.message || 'Could not save product. Try again.')
    } finally {
      setSavingProduct(false)
    }
  }

  const [changingProduct, setChangingProduct] = useState<string | null>(null)

  const handleToggleProductStatus = async (prod: FinancialProductData) => {
    if (changingProduct) return
    setChangingProduct(prod.id)
    setProductActionError('')
    try {
      const res = await toggleProductStatus(prod.id, prod.status !== 'active')
      toast.success(res.status === 'active' ? (prod.status === 'draft' ? 'Product published' : 'Product enabled') : 'Product disabled', prod.name)
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, status: res.status as FinancialProductData['status'] } : p))
      )
      return true
    } catch (err: any) {
      setProductActionError(err?.message || 'Could not change product status.')
    } finally {
      setChangingProduct(null)
    }
  }

  const handleDeleteProduct = async (prod: FinancialProductData) => {
    if (changingProduct) return
    setChangingProduct(prod.id)
    setProductActionError('')
    try {
      await deleteProduct(prod.id)
      toast.success('Product Removed', `Product "${prod.name}" (${prod.code}) deleted.`)
      setProducts((prev) => prev.filter((p) => p.id !== prod.id))
    } catch (err: any) {
      setProductActionError(err?.message || 'Could not delete product.')
    } finally {
      setChangingProduct(null)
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
    setReviewAction(null)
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

  const readyToDisburse = applications.filter((app) => app.status === 'offer_accepted').length
  const pendingCount = applications.filter((a) => a.status === 'under_review').length
  const awaitingCash = cashReceipts.filter((receipt) => receipt.collection_method === 'cash' && receipt.status === 'pending_reconciliation')
  const handoverOfficers = [...new Map(awaitingCash.map((receipt) => [receipt.officer_id, receipt.officer_name])).entries()]
  const handoverReceipts = awaitingCash.filter((receipt) => receipt.officer_id === handoverOfficer)
  const expectedPesewas = handoverReceipts.reduce((total, receipt) => total + Math.round(receipt.amount * 100), 0)
  const totalCollectionsUnreconciled = awaitingCash.reduce((total, receipt) => total + receipt.amount, 0)

  const hasDifference = !!cashReceived && Number(cashReceived) >= 0 && Math.round(Number(cashReceived) * 100) !== expectedPesewas
  const saveDifference = async () => {
    if (handoverBusy || !hasDifference || !differenceNote.trim()) return
    setHandoverBusy(true)
    setHandoverError('')
    try {
      const event = await recordHandoverDifference(handoverReceipts.map((receipt) => receipt.id), Number(cashReceived), differenceNote.trim())
      setDifferenceNote('')
      toast.success('Cash difference recorded', event.correlation_id)
      setHandoverReference('')
      setCashReceived('')
    } catch (failure) {
      setHandoverError((failure as Error).message)
    } finally { setHandoverBusy(false) }
  }

  const confirmHandover = async () => {
    if (handoverBusy || !handoverReceipts.length || Math.round(Number(cashReceived) * 100) !== expectedPesewas) return
    setHandoverBusy(true)
    setHandoverError('')
    try {
      const ids = handoverReceipts.map((receipt) => receipt.id)
      const result = await reconcileManagerBatch({ request_id: handoverRequest, receipt_ids: ids, cash_received: Number(cashReceived) })
      setHandoverReference(result.reference)
      setReviewHandover(false)
      toast.success('Cash handover confirmed', result.reference)
      setCashReceipts((items) => items.map((receipt) => ids.includes(receipt.id) ? { ...receipt, status: 'reconciled' } : receipt))
      setCashReceived('')
      setHandoverRequest(crypto.randomUUID())
    } catch (error) { setHandoverError((error as Error).message) }
    finally { setHandoverBusy(false) }
  }

  return (
    <div className="space-y-6">
      {reviewHandover && <ConfirmAction title="Confirm cash handover" label="Confirm cash received" busy={handoverBusy} error={handoverError}
        onClose={() => setReviewHandover(false)} onConfirm={() => void confirmHandover()}>
        <dl className="grid grid-cols-2 gap-2">
          <dt>Field officer</dt><dd>{handoverOfficers.find(([id]) => id === handoverOfficer)?.[1]}</dd>
          <dt>Receipts</dt><dd>{handoverReceipts.length}</dd>
          <dt>Expected cash</dt><dd>{formatCurrency(expectedPesewas / 100)}</dd>
          <dt>Cash counted</dt><dd>{formatCurrency(Number(cashReceived))}</dd>
        </dl>
      </ConfirmAction>}
      {activeTab === 'overview' ? (
        <PageHero image="08-branch-manager" title="Branch overview" caption="Check loan decisions, savings balances, and cash awaiting handover." />
      ) : <WorkspaceHeader {...{
        products: { title: 'Product catalog', caption: 'Manage loan and savings products across your branch.' },
        loans: { title: 'Loan approvals', caption: 'Review applications, issue offers, and record disbursements.' },
        collections: { title: 'Cash handover', caption: 'Match field receipts to the cash received at the branch.' },
        reports: { title: 'Loan collections report', caption: 'See repayments due today and follow up on overdue amounts.' },
      }[activeTab]} />}
      {!productsOnly && <>
      <div className="rounded-xl border border-[#DDE7DF] bg-white p-3">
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

      {activeTab === 'overview' && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

      }
      </>}

      {activeTab === 'overview' && <section className="rounded-xl border border-border-hairline bg-white">
        <h2 className="border-b border-border-hairline px-4 py-3 font-semibold">Branch tasks</h2>
        <ul className="divide-y divide-border-hairline text-sm">
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>{pendingCount} applications awaiting a decision</span><Link to="/manager/loans?status=under_review" className="font-semibold text-otus-800 underline">Review applications</Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>{readyToDisburse} accepted offers awaiting disbursement</span><Link to="/manager/loans?status=offer_accepted" className="font-semibold text-otus-800 underline">Review disbursements</Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>{awaitingCash.length} field receipts awaiting handover</span><Link to="/manager/collections" className="font-semibold text-otus-800 underline">View cash handover</Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>Scheduled and overdue loan payments</span><Link to="/manager/reports" className="font-semibold text-otus-800 underline">View collections report</Link>
          </li>
        </ul>
      </section>}

      {activeTab === 'products' && <ProductCatalog products={products} loading={productsLoading} error={productsError}
        changingId={changingProduct} actionError={productActionError} onClearError={() => setProductActionError('')} role={productsOnly ? 'admin' : 'manager'} onReload={loadProducts}
        onNew={() => openNewProductModal()} onEdit={openEditProductModal} onToggle={handleToggleProductStatus} onDelete={handleDeleteProduct} />}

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

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">Search applications
              <input className={formControl} type="search" placeholder="Borrower or reference" value={approvalSearch}
                onChange={(event) => setApprovalSearch(event.target.value)} />
            </label>
            <label className="text-sm font-medium">Status
              <select className={formControl} value={approvalStage} onChange={(event) => setApprovalStage(event.target.value)}>
                <option value="">All statuses</option>
                <option value="under_review">Waiting for manager review</option>
                <option value="offer_ready">Awaiting acceptance</option>
                <option value="offer_accepted">Ready to disburse</option>
                <option value="disbursed">Disbursed</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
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
                {!approvalRows.length && <tr><td colSpan={7} className="p-4 text-sm text-text-muted">No applications match these filters.</td></tr>}
                {approvalRows.map((app) => (
                  <tr key={app.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">
                      {app.applicationNumber}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{app.customerName}</td>
                    <td className="py-3 px-3 text-[#526458]">{app.businessType}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                      {formatCurrency(app.amountRequested)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#526458] tabular-nums">
                      {formatCurrency(app.monthlyIncomeEstimate)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={app.status === 'offer_accepted' ? 'info' : app.status === 'offer_ready' ? 'pending' : app.status === 'disbursed' ? 'posted' : app.status} label={app.status === 'offer_accepted' ? 'Ready to disburse' : app.status === 'offer_ready' ? 'Awaiting acceptance' : undefined} />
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
            <CashFollowUps title="Receipt correction requests" fetchRecords={fetchReceiptCorrections} empty="No correction requests." review />
            <CashFollowUps title="Recorded cash differences" fetchRecords={fetchHandoverDifferences} empty="No cash differences recorded." />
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
                <input type="number" min="0" step="0.01" className="block w-full rounded-lg border p-2" value={cashReceived}
                  disabled={handoverBusy} onChange={(event) => { setCashReceived(event.target.value); setHandoverRequest(crypto.randomUUID()) }} />
              </label>
            </div>
            {hasDifference && handoverReceipts.length > 0 && <div className="space-y-2">
              <label className="block">Follow-up note<input className={formControl} maxLength={500} value={differenceNote}
                disabled={handoverBusy} onChange={(event) => setDifferenceNote(event.target.value)} /></label>
              <button type="button" className={secondaryAction} disabled={handoverBusy || !differenceNote.trim()} onClick={() => void saveDifference()}>Record cash difference</button>
            </div>}
            {cashReceived && <p>Difference: {formatCurrency((Math.round(Number(cashReceived) * 100) - expectedPesewas) / 100)}</p>}
            <button type="button" onClick={() => { setHandoverError(''); setReviewHandover(true) }}
              disabled={handoverBusy || !handoverReceipts.length || Math.round(Number(cashReceived) * 100) !== expectedPesewas}
              className="rounded-lg bg-[#075B38] px-4 py-2 font-bold text-white disabled:opacity-50">
              {handoverBusy ? 'Confirming...' : 'Review cash handover'}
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

            </div>
            <button onClick={() => window.print()} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold">
              <Printer className="w-4 h-4" /> Print report
            </button>
          </div>
          {reportError && <p role="alert" className="text-sm text-red-700">{reportError}</p>}
          {!collectionsReport && !reportError && <p className="text-sm">Loading scheduled repayments...</p>}
          {collectionsReport && <CollectionsReport report={collectionsReport} />}
        </section>
      )}

      {selectedApp && (
        <WorkspaceDialog title={`Review ${selectedApp.applicationNumber}`} busy={reviewPending} confirmDiscard onClose={() => { setReviewAction(null); setSelectedApp(null) }}>
          <div className="space-y-4 p-5">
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

                {selectedOffer && <p>Estimated APR {selectedOffer.estimated_apr.toFixed(2)}%, {selectedOffer.schedule.length} scheduled payments</p>}
                {['under_review', 'offer_ready', 'offer_accepted'].includes(selectedApp.status) && (
                  <div className="space-y-3 border-t pt-3">
                    <label className="block font-semibold">
                      Planned disbursement date
                      <input type="date" value={disbursementDate} onChange={(event) => setDisbursementDate(event.target.value)}
                        className="mt-1 block rounded-lg border p-2" />
                    </label>
                    <div className="flex justify-end gap-2">
                      {selectedApp.status === 'under_review' && (
                        <button disabled={reviewPending} onClick={() => setReviewAction('rejected')} className="rounded-lg border px-3 py-2 text-red-700">Reject application</button>
                      )}
                      <button disabled={reviewPending || !disbursementDate} onClick={() => setReviewAction('approved')}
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
                    <button disabled={reviewPending || !paymentReference.trim()} onClick={() => setReviewAction('disburse')}
                      className="rounded-lg bg-[#075B38] px-3 py-2 font-semibold text-white disabled:opacity-50">
                      Record confirmed disbursement
                    </button>
                  </div>
                )}
                {selectedOffer?.payment_reference && <p>Disbursement reference {selectedOffer.payment_reference}</p>}
                {reviewAction && <section className="space-y-3 rounded-lg border bg-subtle p-3" aria-label="Confirm application action">
                  <p className="font-semibold">{reviewAction === 'approved' ? 'Issue this offer to the borrower?' : reviewAction === 'rejected' ? 'Reject this application?' : 'Record this disbursement?'}</p>
                  <p>{reviewAction === 'approved' ? `Planned disbursement date: ${disbursementDate}` : reviewAction === 'disburse' ? `Payment reference: ${paymentReference}` : selectedApp.applicationNumber}</p>
                  <div className="flex gap-2">
                    <button type="button" autoFocus className={secondaryAction} disabled={reviewPending} onClick={() => setReviewAction(null)}>Back</button>
                    <button type="button" className={primaryAction} disabled={reviewPending} onClick={() => void (reviewAction === 'disburse' ? handleDisbursement() : handleDecision(reviewAction))}>{reviewPending ? 'Working...' : 'Confirm'}</button>
                  </div>
                </section>}
              </div>
                    </div>
        </WorkspaceDialog>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* 8. Product Configuration Studio Modal (Branch Manager)                  */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isProductModalOpen && (
        <WorkspaceDialog title={editingProduct ? 'Edit product' : 'New product'} wide busy={savingProduct} confirmDiscard onClose={() => setIsProductModalOpen(false)}>
            <form onSubmit={handleSaveProduct} className="space-y-5 p-5 text-sm">
              {productActionError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{productActionError}</p>}
              <label className="block max-w-sm space-y-1 font-semibold">Product type
                <select className={formControl} value={prodForm.category} disabled={savingProduct} onChange={(event) => {
                  const category = event.target.value as FinancialProductData['category']
                  const isGroup = category === 'group_loan'
                  const isSavings = category === 'savings'
                  setProdForm((prev) => ({
                    ...prev, category, is_group_loan: isGroup,
                    repayment_frequency: isSavings ? 'daily' : isGroup ? 'weekly' : 'monthly',
                    grace_period_days: isGroup ? 14 : isSavings ? 0 : 7,
                    cycle_days: isSavings ? 31 : prev.cycle_days,
                    interest_rate: isSavings ? 5 : isGroup ? 2.9 : 3.5,
                    interest_calc_method: 'flat', fixed_interest_amount: null, repayment_options: [],
                  }))
                }}>
                  <option value="individual_loan">Individual loan</option>
                  <option value="group_loan">Group loan</option>
                  <option value="savings">Savings</option>
                </select>
              </label>

              <fieldset disabled={savingProduct} className="space-y-4">
                  {/* General Info */}
                  <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#EFF4F0] space-y-3">
                    <h4 className="font-bold text-[#14251B] flex items-center gap-1.5 text-xs uppercase tracking-wide">
                      <FileCheck className="w-3.5 h-3.5 text-[#075B38]" /> Product details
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
                      <Coins className="w-3.5 h-3.5 text-[#075B38]" /> Pricing
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          Min Amount (GH₵)
                        </label>
                        <input
                          type="number"
                          step="0.01"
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
                          step="0.01"
                          value={prodForm.max_amount}
                          onChange={(e) => setProdForm({ ...prodForm, max_amount: Number(e.target.value) })}
                          className="w-full p-2 border border-[#DDE7DF] rounded-lg bg-white text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526458] mb-1">
                          {prodForm.category === 'savings' ? 'Annual Interest (% p.a.)' : prodForm.interest_calc_method === 'fixed' ? 'Fixed Interest Amount (GHS)' : 'Monthly Interest Rate (%)'}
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

                    {prodForm.category !== 'savings' && <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 font-medium">Processing fee (%)
                        <input type="number" min="0" step="0.01" className={formControl} value={prodForm.processing_fee_pct}
                          onChange={(event) => setProdForm({ ...prodForm, processing_fee_pct: Number(event.target.value) })} />
                      </label>
                      <label className="space-y-1 font-medium">Grace period (days)
                        <input type="number" min="0" step="1" className={formControl} value={prodForm.grace_period_days}
                          onChange={(event) => setProdForm({ ...prodForm, grace_period_days: Number(event.target.value) })} />
                      </label>
                    </div>}
                  </div>

                  {prodForm.category !== 'savings' && <section className="space-y-3 rounded-xl border border-border-hairline bg-canvas p-4">
                    <h3 className="font-semibold">Repayment defaults</h3>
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
                  </section>}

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
                              <label>{prodForm.interest_calc_method === 'fixed' ? 'Fixed interest (GHS)' : 'Monthly interest rate (%)'}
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
                        <label>Sample loan amount (GHS)
                          <input type="number" min="0.01" step="0.01" className="block rounded-lg border p-2"
                            placeholder={String(prodForm.min_amount)} value={sampleAmount} onChange={(event) => setSampleAmount(event.target.value)} />
                        </label>
                        <button type="button" onClick={handlePreview} className="rounded-lg border px-3 py-2 font-bold">Preview quote</button>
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
                    <div className="p-4 rounded-xl bg-canvas border border-border-hairline space-y-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-otus-700" />
                        <h4 className="font-bold text-text-main uppercase tracking-wide text-xs">
                          Group Loan &amp; Solidarity Configuration
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-text-main mb-1">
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
                          <label className="block text-[11px] font-semibold text-text-main mb-1">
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
                          <label className="block text-[11px] font-semibold text-text-main mb-1">
                            Compulsory Savings Collateral (% of Loan)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={prodForm.compulsory_savings_pct}
                            onChange={(e) => setProdForm({ ...prodForm, compulsory_savings_pct: Number(e.target.value) })}
                            className="w-full p-2 border border-purple-300 rounded-lg bg-white text-xs font-bold text-text-main"
                          />
                          <span className="text-[10px] text-otus-700 mt-0.5 block">
                            Held in Susu account as cash reserve
                          </span>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-text-main mb-1">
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

                      <div className="space-y-2 pt-2 border-t border-border-hairline">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodForm.peer_guarantee}
                            onChange={(e) => setProdForm({ ...prodForm, peer_guarantee: e.target.checked })}
                            className="w-4 h-4 text-purple-600 rounded"
                          />
                          <span className="font-bold text-text-main">
                            Enforce Joint Liability (Solidarity Peer Guarantee)
                          </span>
                        </label>
                        <p className="text-[10px] text-otus-700 pl-6">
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
                          <span className="font-semibold text-text-main">
                            Require Group Leader Sign-off on Applications
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Specialized Section: Savings */}
                  {prodForm.category === 'savings' && (
                    <div className="p-4 rounded-xl bg-canvas border border-border-hairline space-y-3">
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

                      <div className="pt-2 border-t border-border-hairline">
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
              </fieldset>

              <div className="flex justify-end gap-2 border-t border-border-hairline pt-4">
                <button type="submit" disabled={savingProduct} className={primaryAction}>
                  {savingProduct ? 'Saving...' : editingProduct ? 'Save changes' : 'Save draft'}
                </button>
              </div>
            </form>
        </WorkspaceDialog>
      )}
    </div>
  )
}



function CashFollowUps({ title, fetchRecords, empty, review = false }: {
  title: string
  fetchRecords: typeof fetchReceiptCorrections
  empty: string
  review?: boolean
}) {
  const [records, setRecords] = useState<Awaited<ReturnType<typeof fetchReceiptCorrections>>>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<{ id: string; approve: boolean }>()
  const [reason, setReason] = useState('')
  const [decisions, setDecisions] = useState<Record<string, string>>({})
  const load = async () => {
    setLoading(true)
    setError('')
    try { setRecords(await fetchRecords()) }
    catch (failure) { setError((failure as Error).message) }
    finally { setLoading(false) }
  }
  return <details className="space-y-2 rounded-lg border bg-white p-3">
    <summary className="cursor-pointer font-semibold">{title}</summary>
    <button type="button" className={secondaryAction} disabled={loading} onClick={() => void load()}>{loading ? 'Loading...' : 'Load records'}</button>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {records && (records.length ? <ul className="divide-y">{records.map((item) => <li key={item.id} className="space-y-1 py-2">
      <p className="font-semibold">{item.correlation_id}</p><p className="break-words">{readCashDetails(item.details)}</p><p className="text-text-muted">{item.actor_name} / {formatDate(item.timestamp, true)}</p>
      {review && (decisions[item.id] ? <p role="status">{decisions[item.id]}</p> : <div className="flex flex-wrap gap-2">
        <button type="button" className={secondaryAction} disabled={loading} onClick={() => { setError(''); setReason(''); setSelected({ id: item.id, approve: true }) }}>Review reversal</button>
        <button type="button" className={secondaryAction} disabled={loading} onClick={() => { setError(''); setReason(''); setSelected({ id: item.id, approve: false }) }}>Decline</button>
      </div>)}
    </li>)}</ul> : <p>{empty}</p>)}
    {selected && <ConfirmAction title={selected.approve ? 'Confirm receipt reversal' : 'Decline correction'} label={selected.approve ? 'Reverse receipt' : 'Decline request'}
      busy={loading} error={error} onClose={() => { setError(''); setSelected(undefined) }} onConfirm={() => void (async () => {
        if (!reason.trim()) { setError('Enter a reason for the decision.'); return }
        setLoading(true)
        setError('')
        try {
          const event = await decideReceiptCorrection(selected.id, selected.approve, reason.trim())
          setDecisions((items) => ({ ...items, [selected.id]: event.details }))
          setSelected(undefined)
        } catch (failure) { setError((failure as Error).message) }
        finally { setLoading(false) }
      })()}>
      <label>Decision reason<textarea className={formControl} value={reason} maxLength={500} disabled={loading} onChange={(event) => setReason(event.target.value)} /></label>
    </ConfirmAction>}
  </details>
}

function readCashDetails(details: string): string {
  try {
    const value = JSON.parse(details) as { expected?: string; received?: string; difference?: string; note?: string }
    return value.expected && value.received && value.difference
      ? 'Expected ' + formatCurrency(Number(value.expected)) + ' / Counted ' + formatCurrency(Number(value.received)) +
        ' / Difference ' + formatCurrency(Number(value.difference)) + ' / ' + (value.note ?? '')
      : details
  } catch { return details }
}
