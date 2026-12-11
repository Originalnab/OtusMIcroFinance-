import { LoanQuoteSummary } from '../../components/common/LoanQuoteSummary'
import { WorkspaceHeader, WorkspaceDialog, formControl, primaryAction, secondaryAction, tableSurface } from '../../components/common/Workspace'
import { PageHero } from '../../components/common/PageHero'
import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  createSavingsDeposit,
  requestReceiptCorrection,
  fetchCustomers, fetchSavingsAccounts, fetchLoanApplications, fetchCollections,
  type CustomerData, type SavingsAccountData, type LoanApplicationData, type CashReceipt,
  createLoanApplication,
  fetchProducts,
  fetchLoanQuote,
  repaymentFrequencyLabel,
  type LoanQuote,
  FinancialProductData,
} from '../../services/api'
import {
  Users,
  PiggyBank,
  Banknote,
  ReceiptText,
  Search,
  CheckCircle2,
  Clock,
  Plus,
  Building2,
  Phone,
  UserCheck,
  Briefcase,
  Printer,
  FileCheck,
  X,
  CreditCard,
  ShieldCheck,
} from 'lucide-react'
import { Transaction, LoanApplication } from '../../types'

export const StaffDashboard: React.FC = () => {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  // Derive active view from pathname
  // Routes: /staff/dashboard, /staff/customers, /staff/savings, /staff/loans, /staff/transactions
  const getViewFromPath = (path: string): 'queue' | 'customers' | 'savings' | 'loans' | 'transactions' => {
    if (path.includes('/staff/customers')) return 'customers'
    if (path.includes('/staff/savings')) return 'savings'
    if (path.includes('/staff/loans')) return 'loans'
    if (path.includes('/staff/transactions')) return 'transactions'
    return 'queue'
  }

  const [activeTab, setActiveTab] = useState<'queue' | 'customers' | 'savings' | 'loans' | 'transactions'>(() =>
    getViewFromPath(location.pathname)
  )

  useEffect(() => {
    setActiveTab(getViewFromPath(location.pathname))
  }, [location.pathname])

  const handleTabChange = (tab: 'queue' | 'customers' | 'savings' | 'loans' | 'transactions') => {
    setActiveTab(tab)
    const routeMap = {
      queue: '/staff/dashboard',
      customers: '/staff/customers',
      savings: '/staff/savings',
      loans: '/staff/loans',
      transactions: '/staff/transactions',
    }
    navigate(routeMap[tab])
  }

  // Customer and receipt search
  const [customerSearch, setCustomerSearch] = useState('')
  const [intake, setIntake] = useState<'deposit' | 'loan' | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerData>()
  const [selectedApplication, setSelectedApplication] = useState<LoanApplicationData>()
  const [receiptSearch, setReceiptSearch] = useState('')
  const [receiptDate, setReceiptDate] = useState('')
  const [receiptType, setReceiptType] = useState('')
  const [correctionBusy, setCorrectionBusy] = useState(false)
  const [correctionSent, setCorrectionSent] = useState(false)
  const [selectedTx, setSelectedTx] = useState<CashReceipt | null>(null)
  const [depositAmount, setDepositAmount] = useState('')
  const [people, setPeople] = useState<CustomerData[]>([])
  const [accounts, setAccounts] = useState<SavingsAccountData[]>([])
  const [depositCustomerId, setDepositCustomerId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [borrowerId, setBorrowerId] = useState('')
  const [monthlyIncome, setMonthlyIncome] = useState('')
  const [reviewDeposit, setReviewDeposit] = useState(false)
  const [depositPending, setDepositPending] = useState(false)
  const [depositKey, setDepositKey] = useState(() => crypto.randomUUID())
  const [depositReceipt, setDepositReceipt] = useState<Awaited<ReturnType<typeof createSavingsDeposit>>>()
  const [liveApplications, setLiveApplications] = useState<LoanApplicationData[]>([])
  const [liveReceipts, setLiveReceipts] = useState<CashReceipt[]>([])
  const matchingReceipts = liveReceipts.filter((receipt) =>
    (!receiptDate || receipt.timestamp.slice(0, 10) === receiptDate) &&
    (!receiptType || receipt.collection_type === receiptType) &&
    (receipt.reference + ' ' + receipt.customer_name).toLowerCase().includes(receiptSearch.trim().toLowerCase()))
  const [workError, setWorkError] = useState('')
  const [lookup, setLookup] = useState('')
  const depositAccounts = accounts.filter((account) => account.customer_id === depositCustomerId && account.status === 'active')
  const depositTarget = people.find((person) => person.id === depositCustomerId)
  const borrower = people.find((person) => person.id === borrowerId)
  useEffect(() => {
    let active = true
    Promise.all([fetchCustomers(), fetchSavingsAccounts(), fetchLoanApplications(), fetchCollections()])
      .then(([customers, savings, loans, receipts]) => {
        if (active) {
          setPeople(customers); setAccounts(savings); setLiveApplications(loans); setLiveReceipts(receipts)
        }
      })
      .catch((error: Error) => { if (active) setWorkError(error.message) })
    return () => { active = false }
  }, [])

  const [newLoanSuccess, setNewLoanSuccess] = useState<string | false>(false)
  const [loanRequested, setLoanRequested] = useState(3000)
  const [loanTermMonths, setLoanTermMonths] = useState(6)
  const [loanPurposeInput, setLoanPurposeInput] = useState('')
  const [availableProducts, setAvailableProducts] = useState<FinancialProductData[]>([])
  const [selectedLoanProduct, setSelectedLoanProduct] = useState('')
  const selectedProduct = availableProducts.find((product) => product.id === selectedLoanProduct)
  const [staffQuote, setStaffQuote] = useState<LoanQuote | null>(null)
  const [quoteError, setQuoteError] = useState('')
  const [sendingLoan, setSendingLoan] = useState(false)
  const currentQuote = staffQuote?.product_id === selectedLoanProduct &&
    staffQuote.principal === loanRequested && staffQuote.term_months === loanTermMonths ? staffQuote : null

  useEffect(() => {
    setStaffQuote(null)
    setQuoteError('')
    if (!selectedLoanProduct || loanRequested <= 0 || !Number.isInteger(loanTermMonths) || loanTermMonths <= 0) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchLoanQuote(selectedLoanProduct, loanRequested, loanTermMonths, controller.signal, true)
        .then(setStaffQuote)
        .catch((error: Error) => {
          if (!controller.signal.aborted) setQuoteError(error.message)
        })
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [selectedLoanProduct, loanRequested, loanTermMonths])

  useEffect(() => {
    fetchProducts({ status: 'active' })
      .then((prods) => {
        if (prods && prods.length > 0) {
          setAvailableProducts(prods)
          const loanProd = prods.find((p) => p.category !== 'savings')
          if (loanProd) {
            setSelectedLoanProduct(loanProd.id)
            setLoanTermMonths(loanProd.repayment_options?.[0]?.term_months ?? loanProd.min_tenure_months)
          }
        }
      })
      .catch((err) => console.warn('Could not fetch active products for staff intake:', err))
  }, [])

  const filteredStaffCustomers = people.filter((customer) =>
    `${customer.full_name} ${customer.account_number} ${customer.phone}`.toLowerCase().includes(customerSearch.trim().toLowerCase())
  )

  return (
    <div className="space-y-6">
      {activeTab === 'queue' ? <PageHero image="07-customer-service" title="Teller workspace" caption="Find customers and review recent cash receipts." /> : <WorkspaceHeader {...{
        customers: { title: 'Find a customer', caption: 'Find the customer before starting a deposit or loan application.' },
        savings: { title: 'Savings counter', caption: 'Record a cash deposit and confirm the receipt.' },
        loans: { title: 'Loan applications', caption: 'Quote a loan and send it for manager review.' },
        transactions: { title: 'Branch cash receipts', caption: 'Review savings deposits and loan repayments.' },
      }[activeTab]} />}
      <div className="rounded-xl border border-[#DDE7DF] bg-white p-3">
        {/* View Switcher Pills */}
        <div className="flex items-center gap-1 bg-[#F8FAF9] p-1 rounded-xl border border-[#DDE7DF] overflow-x-auto">
          {[
            { id: 'queue', label: 'Work Queue' },
            { id: 'customers', label: 'Customer Directory' },
            { id: 'savings', label: 'Savings Counter' },
            { id: 'loans', label: 'Loan Intake' },
            { id: 'transactions', label: 'Cash Ledger' },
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

      {activeTab === 'queue' && <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">Branch customers<strong className="block text-lg">{people.length}</strong></div>
        <div className="rounded-xl border bg-white p-4">Savings accounts<strong className="block text-lg">{accounts.length}</strong></div>
        <div className="rounded-xl border bg-white p-4">Loans under review<strong className="block text-lg">{liveApplications.filter((item) => item.status === 'under_review').length}</strong></div>
      </div>

      }

      {/* 3. Tab: Work Queue */}
      {activeTab === 'queue' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
                Recent Teller Counter Transactions
              </h2>
              <p className="text-xs text-[#526458]">Real-time branch cash receipts & disbursements</p>
            </div>
            <button
              onClick={() => { setDepositReceipt(undefined); setDepositAmount(''); setDepositKey(crypto.randomUUID()); setIntake('deposit'); handleTabChange('savings') }}
              className="px-3.5 py-1.5 bg-[#075B38] hover:bg-[#06472F] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Record deposit
            </button>
          </div>

          <div className={tableSurface}>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F0]">
                {liveReceipts.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]"><button type="button" className="underline" onClick={() => setSelectedTx(t)}>{t.reference}</button></td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{t.customer_name}</td>
                    <td className="py-3 px-3 text-[#526458] capitalize">{t.collection_type === 'repayment' ? 'Loan repayment' : 'Savings deposit'}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedTx(t)}
                        className="px-2.5 py-1 bg-[#F0FAF3] hover:bg-[#DCF5E2] text-[#075B38] border border-[#B7EBC6] rounded-md font-semibold text-xs cursor-pointer"
                      >
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Tab: Customer Directory */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
                Customer directory
              </h2>
              <p className="text-xs text-[#526458]">Search by name, account number, or phone.</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#526458]" />
              <input
                type="text"
                placeholder="Search name, account, or phone"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredStaffCustomers.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-[#DDE7DF] bg-[#F8FAF9] space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-[#14251B]">{c.full_name}</h3>
                      <span className="font-mono text-[11px] text-[#526458] block">{c.account_number}</span>
                    </div>
                    <StatusBadge status={c.kyc_status} />
                  </div>

                  <div className="space-y-1 text-xs text-[#526458] mt-3 pt-2 border-t border-[#DDE7DF]">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#075B38]" />
                      <span>{c.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-[#075B38]" />
                      <span className="font-mono text-[11px]">{c.ghana_card_number}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-[#075B38]" />
                      <span className="truncate">{c.occupation}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#DDE7DF] flex items-center justify-between">
                  <span className="text-[11px] text-[#075B38] font-bold">{c.business_location}</span>
                  <button
                    onClick={() => { setSelectedCustomer(c) }}
                    className="px-2.5 py-1 bg-[#075B38] text-white rounded-lg text-xs font-bold cursor-pointer hover:bg-[#06472F]"
                  >
                    View customer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedCustomer && <WorkspaceDialog title={selectedCustomer.full_name} onClose={() => setSelectedCustomer(undefined)}>
        <div className="space-y-3 p-5 text-sm">
          <p>Account {selectedCustomer.account_number}</p><p>Phone {selectedCustomer.phone}</p>
          <StatusBadge status={selectedCustomer.kyc_status} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryAction} onClick={() => {
              setDepositCustomerId(selectedCustomer.id); setAccountId(''); setDepositAmount(''); setDepositKey(crypto.randomUUID())
              setDepositReceipt(undefined); setSelectedCustomer(undefined); setIntake('deposit'); handleTabChange('savings')
            }}>Record deposit</button>
            <button type="button" className={secondaryAction} onClick={() => {
              setBorrowerId(selectedCustomer.id); setNewLoanSuccess(false); setSelectedCustomer(undefined); setIntake('loan'); handleTabChange('loans')
            }}>Start loan application</button>
          </div>
        </div>
      </WorkspaceDialog>}
      {selectedApplication && <WorkspaceDialog title={selectedApplication.application_number} onClose={() => setSelectedApplication(undefined)}>
        <div className="space-y-3 p-5 text-sm">
          <StatusBadge status={selectedApplication.status} />
          <dl className="grid grid-cols-2 gap-2">
            <dt>Borrower</dt><dd>{selectedApplication.customer_name}</dd>
            <dt>Loan product</dt><dd>{selectedApplication.product_name}</dd>
            <dt>Amount requested</dt><dd>{formatCurrency(selectedApplication.amount_requested)}</dd>
            <dt>Time to repay</dt><dd>{selectedApplication.term_months} months</dd>
            <dt>Purpose</dt><dd>{selectedApplication.purpose}</dd>
          </dl>
        </div>
      </WorkspaceDialog>}
      {workError && <p role="alert" className="text-sm text-red-700">{workError}</p>}
      {/* 5. Tab: Savings Counter */}
      {activeTab === 'savings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B] flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-[#075B38]" />
              Record a savings deposit
            </h2>
            <p className="text-xs text-[#526458]">Select the customer and account, then enter the cash received.</p>

            {workError && <p role="alert" className="text-sm text-red-700">{workError}</p>}
            <button type="button" className={primaryAction} onClick={() => { setDepositReceipt(undefined); setDepositAmount(''); setDepositKey(crypto.randomUUID()); setIntake('deposit') }}>Record a savings deposit</button>
            {intake === 'deposit' && <WorkspaceDialog title="Record a savings deposit" busy={depositPending} confirmDiscard={!depositReceipt} onClose={() => { setReviewDeposit(false); setIntake(null) }}>
              <div className="space-y-3 p-5">{depositReceipt ? (
              <div className="rounded-xl bg-[#F0FAF3] p-4 text-sm" role="status">
                <h3 className="font-bold">Deposit recorded</h3>
                <p>{formatCurrency(depositReceipt.amount)} received for {depositTarget?.full_name}.</p>
                <p>Receipt {depositReceipt.reference}</p>
                <p>Current balance {formatCurrency(depositReceipt.confirmed_balance)}</p>
                <button type="button" className="mt-3 rounded-lg border px-3 py-2 font-semibold" onClick={() => {
                  setDepositReceipt(undefined); setDepositAmount(''); setDepositKey(crypto.randomUUID())
                }}>New deposit</button>
              </div>
            ) : (
              <form className="space-y-3 text-sm" onSubmit={async (event) => {
                event.preventDefault()
                if (!depositCustomerId || !accountId || depositPending) return
                if (!reviewDeposit) { setReviewDeposit(true); return }
                setDepositPending(true)
                try {
                  const receipt = await createSavingsDeposit({
                    customer_id: depositCustomerId, account_id: accountId, amount: Number(depositAmount), request_id: depositKey,
                  })
                  setReviewDeposit(false)
                  setDepositReceipt(receipt)
                  toast.success('Deposit recorded', receipt.reference)
                  setAccounts((items) => items.map((item) => item.id === accountId ? { ...item, confirmed_balance: receipt.confirmed_balance } : item))
                  fetchCollections().then(setLiveReceipts).catch((error: Error) => setWorkError(error.message))
                } catch (error) {
                  toast.error('Deposit could not be recorded', (error as Error).message)
                } finally { setDepositPending(false) }
              }}>
                <fieldset className="space-y-3" hidden={reviewDeposit} disabled={depositPending || reviewDeposit}>
                  <label className="block">Find customer
                    <input className="block w-full rounded-lg border p-2" type="search" value={lookup} onChange={(event) => setLookup(event.target.value)} placeholder="Search by name or account" />
                  </label>
                  <label className="block">Customer
                    <select required className="block w-full rounded-lg border p-2" value={depositCustomerId}
                      onChange={(event) => { setDepositCustomerId(event.target.value); setAccountId(''); setDepositKey(crypto.randomUUID()) }}>
                      <option value="">Select customer</option>
                      {people.filter((person) => person.id === depositCustomerId || `${person.full_name} ${person.account_number}`.toLowerCase().includes(lookup.trim().toLowerCase()))
                        .map((person) => <option key={person.id} value={person.id}>{person.full_name} ({person.account_number})</option>)}
                    </select>
                  </label>
                  <label className="block">Savings account
                    <select required className="block w-full rounded-lg border p-2" value={accountId}
                      onChange={(event) => { setAccountId(event.target.value); setDepositKey(crypto.randomUUID()) }}>
                      <option value="">Select account</option>
                      {depositAccounts.map((account) => <option key={account.id} value={account.id}>{account.account_number} ({account.product_name})</option>)}
                    </select>
                  </label>
                  {depositCustomerId && !depositAccounts.length && <p>No active savings accounts for this customer.</p>}
                  <label className="block">Cash received (GHS)
                    <input className="block w-full rounded-lg border p-2" type="number" required min="0.01" step="0.01" value={depositAmount}
                      onChange={(event) => { setDepositAmount(event.target.value); setDepositKey(crypto.randomUUID()) }} />
                  </label>
                  <button className="rounded-lg bg-[#075B38] px-4 py-2 font-bold text-white disabled:opacity-50"
                    disabled={!accountId || !Number(depositAmount)}>Review deposit</button>
                </fieldset>
                {reviewDeposit && <section className="space-y-3" aria-label="Confirm deposit">
                  <p>Record <strong>{formatCurrency(Number(depositAmount))}</strong> for <strong>{depositTarget?.full_name}</strong>?</p>
                  <p>Account {depositAccounts.find((account) => account.id === accountId)?.account_number}</p>
                  <div className="flex gap-2">
                    <button type="button" autoFocus disabled={depositPending} className={secondaryAction} onClick={() => setReviewDeposit(false)}>Edit deposit</button>
                    <button type="submit" disabled={depositPending} className={primaryAction}>{depositPending ? 'Recording...' : 'Confirm deposit'}</button>
                  </div>
                </section>}
              </form>
            )}</div>
            </WorkspaceDialog>}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B]">Active Branch Susu Plans</h2>
            <div className="space-y-3">
              {accounts.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-[#EFF4F0] bg-[#F8FAF9] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#14251B]">{p.product_name}</h4>
                      <span className="text-[11px] text-[#526458] font-mono">{p.account_number}</span>
                    </div>
                    <span className="text-sm font-extrabold text-[#075B38] tabular-nums">
                      {formatCurrency(p.confirmed_balance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#526458] pt-1 border-t">
                    <span>Daily Rate: {formatCurrency(p.daily_contribution)}</span>
                    <span>Target: {formatCurrency(p.target_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. Tab: Loan Intake */}
      {activeTab === 'loans' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B] flex items-center gap-2">
              <Banknote className="w-5 h-5 text-[#075B38]" />
              Counter Loan Application Intake
            </h2>
            <p className="text-xs text-[#526458]">Submit borrower request for manager review</p>

            <button type="button" className={primaryAction} onClick={() => { setNewLoanSuccess(false); setIntake('loan') }}>New loan application</button>
            {intake === 'loan' && <WorkspaceDialog title="New loan application" busy={sendingLoan} confirmDiscard={!newLoanSuccess} onClose={() => setIntake(null)}>
              <div className="space-y-3 p-5">{newLoanSuccess ? (
              <div className="p-6 text-center space-y-2 bg-[#F0FAF3] border border-[#B7EBC6] rounded-xl text-[#075B38]">
                <CheckCircle2 className="w-10 h-10 mx-auto" />
                <h4 className="font-bold text-sm">Application submitted</h4>
                <p className="text-xs text-[#526458]">
                  Reference {newLoanSuccess}. Sent to the branch manager for review.
                </p>
                <button
                  onClick={() => setNewLoanSuccess(false)}
                  className="mt-2 px-4 py-1.5 bg-[#075B38] text-white text-xs font-bold rounded-lg"
                >
                  New Application
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!currentQuote || !borrower || !monthlyIncome || sendingLoan) return
                  setSendingLoan(true)
                  try {
                    const saved = await createLoanApplication({
                      customer_id: borrower.id,
                      customer_name: borrower.full_name,
                      customer_phone: borrower.phone,
                      amount_requested: loanRequested,
                      term_months: loanTermMonths,
                      purpose: loanPurposeInput.trim(),
                      monthly_income_estimate: Number(monthlyIncome),
                      product_id: selectedLoanProduct,
                      expected_quote: currentQuote,
                    })
                    setLiveApplications((items) => [saved, ...items])
                    setNewLoanSuccess(saved.application_number)
                    toast.success(
                      'Loan Application Queued!',
                      `GH₵ ${loanRequested.toFixed(2)} application forwarded to Branch Manager for manager review.`
                    )
                  } catch (error) {
                    toast.error('Application could not be submitted', (error as Error).message)
                    setStaffQuote(null)
                    fetchLoanQuote(selectedLoanProduct, loanRequested, loanTermMonths, undefined, true).then(setStaffQuote)
                      .catch((quoteFailure: Error) => setQuoteError(quoteFailure.message))
                    return
                  } finally {
                    setSendingLoan(false)
                  }
                  setLoanPurposeInput('')
                  setMonthlyIncome('')
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-semibold">Borrower
                    <select required className="block w-full rounded-lg border p-2" value={borrowerId} onChange={(event) => setBorrowerId(event.target.value)}>
                      <option value="">Select borrower</option>
                      {people.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}
                    </select>
                  </label>
                  <label className="mt-2 block font-semibold">Monthly income (GHS)
                    <input required type="number" min="0" step="0.01" className="block w-full rounded-lg border p-2"
                      value={monthlyIncome} onChange={(event) => setMonthlyIncome(event.target.value)} />
                  </label>
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Loan Product</label>
                  <select
                    value={selectedLoanProduct}
                    onChange={(event) => {
                      const product = availableProducts.find((item) => item.id === event.target.value)
                      if (!product) return
                      setSelectedLoanProduct(product.id)
                      setLoanTermMonths(product.repayment_options?.[0]?.term_months ?? product.min_tenure_months)
                    }}
                    className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] text-xs font-semibold"
                  >
                    {availableProducts.filter((p) => p.category !== 'savings').length > 0 ? (
                      availableProducts
                        .filter((p) => p.category !== 'savings')
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.is_group_loan ? 'Group Solidarity' : 'Individual'} &bull; {p.interest_calc_method === 'fixed' ? formatCurrency(p.fixed_interest_amount ?? 0) : `${p.interest_rate}% monthly`})
                          </option>
                        ))
                    ) : (
                      <option value="">No active loan products</option>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#14251B] block mb-1">Requested (GH₵)</label>
                    <input
                      type="number"
                      value={loanRequested}
                      onChange={(e) => setLoanRequested(parseFloat(e.target.value) || 0)}
                      min={0.01}
                      step={0.01}
                      className="w-full p-2.5 border rounded-xl text-sm font-bold text-[#14251B]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#14251B] block mb-1">Term (Months)</label>
                    {selectedProduct?.repayment_options?.length ? (
                      <select value={loanTermMonths} onChange={(event) => setLoanTermMonths(Number(event.target.value))}
                        className="w-full rounded-xl border p-2">
                        {selectedProduct.repayment_options.map((option) => <option key={option.term_months} value={option.term_months}>
                          {option.term_months} months, {repaymentFrequencyLabel(option.repayment_frequency ?? selectedProduct.repayment_frequency)}
                        </option>)}
                      </select>
                    ) : (
                      <input type="number" required min={selectedProduct?.min_tenure_months ?? 1} max={selectedProduct?.max_tenure_months ?? 120}
                        value={loanTermMonths} onChange={(event) => setLoanTermMonths(Number(event.target.value))}
                        className="w-full rounded-xl border p-2" />
                    )}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Loan purpose</label>
                  <textarea
                    required
                    rows={2}
                    value={loanPurposeInput}
                    onChange={(e) => setLoanPurposeInput(e.target.value)}
                    className="w-full p-2.5 border rounded-xl bg-[#F8FAF9]"
                  />
                </div>

                {quoteError && <p role="alert" className="text-red-700">{quoteError}</p>}
                {currentQuote && <LoanQuoteSummary quote={currentQuote} />}
                <button
                  type="submit"
                  disabled={!currentQuote || !borrower || !monthlyIncome || sendingLoan}
                  className="w-full py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Forward to Manager for Approval
                </button>
              </form>
            )}</div>
            </WorkspaceDialog>}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B]">Submitted applications</h2>
            <div className="space-y-3">
              {liveApplications.map((app) => (
                <div key={app.id} className="p-4 rounded-xl border border-[#EFF4F0] bg-[#F8FAF9] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#14251B]">{app.customer_name}</h4>
                      <span className="text-[11px] text-[#526458] font-mono">{app.application_number}</span>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#526458] pt-1 border-t">
                    <button type="button" className="font-semibold text-otus-800 underline" onClick={() => setSelectedApplication(app)}>View details</button>
                    <span>Requested: <strong>{formatCurrency(app.amount_requested)}</strong></span>
                    <span>Trade: {app.business_type}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cash ledger */}
      {activeTab === 'transactions' && <div className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3 text-sm">
        <label>Find receipt<input className={formControl} type="search" value={receiptSearch} onChange={(event) => setReceiptSearch(event.target.value)} placeholder="Reference or customer" /></label>
        <label>Date<input className={formControl} type="date" value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} /></label>
        <label>Payment type<select className={formControl} value={receiptType} onChange={(event) => setReceiptType(event.target.value)}>
          <option value="">All payments</option><option value="susu">Savings deposits</option><option value="repayment">Loan repayments</option>
        </select></label>
      </div>}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#14251B]">Branch cash receipts</h2>
              <p className="text-xs text-[#526458]">Saved savings deposits and loan repayments</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 border border-[#DDE7DF] hover:bg-[#F8FAF9] text-[#14251B] rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Ledger
            </button>
          </div>

          <div className={tableSurface}>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
                <tr>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F0]">
                {!matchingReceipts.length && <tr><td colSpan={6} className="p-3 text-sm text-text-muted">No receipts match these filters.</td></tr>}
                {matchingReceipts.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAF9]">
                    <td className="py-3 px-3 whitespace-nowrap text-[#526458]">
                      {formatDate(t.timestamp, true)}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">{t.reference}</td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{t.customer_name}</td>
                    <td className="py-3 px-3 text-[#526458] capitalize">{t.collection_type === 'repayment' ? 'Loan repayment' : 'Savings deposit'}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#14251B] tabular-nums">
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <StatusBadge status={t.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {selectedTx && (
        <WorkspaceDialog title="Cash receipt" busy={correctionBusy} confirmDiscard onClose={() => { setCorrectionSent(false); setSelectedTx(null) }}>
          <div className="receipt-print space-y-4 p-5">
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-[#F8FAF9] rounded-xl space-y-1">
                <span className="text-[#526458] block">Reference</span>
                <span className="font-mono font-bold text-sm text-[#075B38]">{selectedTx.reference}</span>
                <span className="text-[#526458] block mt-1">Customer</span>
                <span className="font-bold text-[#14251B]">{selectedTx.customer_name}</span>
                <span className="text-[#526458] block mt-1">Recorded</span>
                <span>{formatDate(selectedTx.timestamp, true)}</span>
                <span className="text-[#526458] block mt-1">Amount</span>
                <span className="text-lg font-black text-[#14251B]">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex justify-end gap-2 pt-2 print:hidden">
                <button
                  onClick={() => { setCorrectionSent(false); setSelectedTx(null) }}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#075B38] text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>
          </div>
          <details className="m-5 space-y-2 rounded-lg border p-3 print:hidden">
            <summary className="cursor-pointer text-sm font-semibold">Request a receipt correction</summary>
            {correctionSent ? <p role="status" className="text-sm">Correction request recorded for manager follow-up.</p> :
              <form className="space-y-2 text-sm" onSubmit={async (event) => {
                event.preventDefault()
                if (correctionBusy) return
                const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
                if (!reason) return
                setCorrectionBusy(true)
                try {
                  await requestReceiptCorrection(selectedTx.id, reason)
                  setCorrectionSent(true)
                  toast.success('Correction requested', selectedTx.reference)
                } catch (failure) { toast.error('Could not request correction', (failure as Error).message) }
                finally { setCorrectionBusy(false) }
              }}>
                <label>Reason<textarea name="reason" className={formControl} required maxLength={500} disabled={correctionBusy} /></label>
                <button className={secondaryAction} disabled={correctionBusy}>{correctionBusy ? 'Sending...' : 'Send correction request'}</button>
              </form>}
          </details>
        </WorkspaceDialog>
      )}
    </div>
  )
}
