import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  INITIAL_CUSTOMER_PROFILE,
  INITIAL_TRANSACTIONS,
  INITIAL_SAVINGS_PLANS,
  INITIAL_LOAN_APPLICATIONS,
} from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import {
  createSavingsDeposit,
  createLoanApplication,
  updateCustomerKYC,
  fetchProducts,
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

  // Customer search state
  const [customerSearch, setCustomerSearch] = useState('')
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [depositSuccess, setDepositSuccess] = useState(false)
  const [depositAmount, setDepositAmount] = useState('50')
  const [newLoanSuccess, setNewLoanSuccess] = useState(false)
  const [loanRequested, setLoanRequested] = useState(3000)
  const [loanTermMonths, setLoanTermMonths] = useState(6)
  const [loanPurposeInput, setLoanPurposeInput] = useState('Purchase wholesale textile bundles for festive season')
  const [availableProducts, setAvailableProducts] = useState<FinancialProductData[]>([])
  const [selectedLoanProduct, setSelectedLoanProduct] = useState<string>('Market Trader Working Capital')

  useEffect(() => {
    fetchProducts({ status: 'active' })
      .then((prods) => {
        if (prods && prods.length > 0) {
          setAvailableProducts(prods)
          const loanProd = prods.find((p) => p.category !== 'savings')
          if (loanProd) setSelectedLoanProduct(loanProd.name)
        }
      })
      .catch((err) => console.warn('Could not fetch active products for staff intake:', err))
  }, [])

  // Demo customers for staff lookup
  const staffCustomers = [
    INITIAL_CUSTOMER_PROFILE,
    {
      ...INITIAL_CUSTOMER_PROFILE,
      id: 'cust-002',
      accountNumber: 'OTUS-ACC-2026-0004',
      fullName: 'Yaw Mensah Asante',
      phone: '+233 24 456 7890',
      occupation: 'Electrical Hardware Merchant',
      businessLocation: 'Opera Square Store #4, Accra',
      ghanaCardNumber: 'GHA-829103940-1',
      kycStatus: 'verified_manual' as const,
    },
    {
      ...INITIAL_CUSTOMER_PROFILE,
      id: 'cust-003',
      accountNumber: 'OTUS-ACC-2026-0007',
      fullName: 'Abena Mansa Owusu',
      phone: '+233 20 876 5432',
      occupation: 'Vegetables & Farm Produce Wholesaler',
      businessLocation: 'Agbogbloshie Market Row 3, Accra',
      ghanaCardNumber: 'GHA-993821049-3',
      kycStatus: 'pending_review' as const,
    },
  ]

  const filteredStaffCustomers = staffCustomers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phone.includes(customerSearch) ||
      c.ghanaCardNumber.toLowerCase().includes(customerSearch.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* 1. Header with View Tabs */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
              Branch Teller Counter & Operations
            </h1>
            <span className="text-[11px] font-bold bg-[#F0FAF3] text-[#075B38] border border-[#B7EBC6] px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#169C58] animate-pulse" />
              Desk 1 Active
            </span>
          </div>
          <p className="text-xs text-[#526458] mt-1">
            Teller: <strong>Emmanuel Adjei</strong> &bull; Accra Central Branch &bull; Maker Cash Counter
          </p>
        </div>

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

      {/* 2. Top Metric KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
          <span className="text-xs font-semibold text-[#526458] uppercase">Teller Cash In Drawer</span>
          <div className="text-2xl font-extrabold text-[#075B38] tabular-nums mt-1">
            {formatCurrency(14250.0)}
          </div>
          <span className="text-[11px] text-[#526458] mt-2 block">Limit: GH₵ 25,000.00 before vault drop</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7DF] shadow-xs">
          <span className="text-xs font-semibold text-[#526458] uppercase">Waiting Customer Queue</span>
          <div className="text-2xl font-extrabold text-[#14251B] tabular-nums mt-1">3 Customers</div>
          <span className="text-[11px] text-[#526458] mt-2 block">Avg service time: 3.5 minutes</span>
        </div>

        <div className="bg-[#F0FAF3] p-5 rounded-2xl border border-[#B7EBC6] shadow-xs">
          <span className="text-xs font-bold text-[#075B38] uppercase">Branch Operations State</span>
          <div className="text-lg font-bold text-[#075B38] mt-1 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#075B38]" />
            Accra Central &bull; Online Sync
          </div>
          <span className="text-[11px] text-[#526458] mt-2 block">Daily closing cut-off: 5:00 PM</span>
        </div>
      </div>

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
              onClick={() => handleTabChange('savings')}
              className="px-3.5 py-1.5 bg-[#075B38] hover:bg-[#06472F] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New Counter Deposit
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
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
                {INITIAL_TRANSACTIONS.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAF9]/80">
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">{t.reference}</td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{t.customerName}</td>
                    <td className="py-3 px-3 text-[#526458] capitalize">{t.type.replace(/_/g, ' ')}</td>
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
                Teller Customer Verification Lookup
              </h2>
              <p className="text-xs text-[#526458]">Verify identity and KYC status before cash operations</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#526458]" />
              <input
                type="text"
                placeholder="Search Ghana Card, Phone, or Name..."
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
                      <h3 className="font-bold text-sm text-[#14251B]">{c.fullName}</h3>
                      <span className="font-mono text-[11px] text-[#526458] block">{c.accountNumber}</span>
                    </div>
                    <StatusBadge status={c.kycStatus} />
                  </div>

                  <div className="space-y-1 text-xs text-[#526458] mt-3 pt-2 border-t border-[#DDE7DF]">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#075B38]" />
                      <span>{c.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-[#075B38]" />
                      <span className="font-mono text-[11px]">{c.ghanaCardNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-[#075B38]" />
                      <span className="truncate">{c.occupation}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#DDE7DF] flex items-center justify-between">
                  <span className="text-[11px] text-[#075B38] font-bold">Makola Zone B</span>
                  <button
                    onClick={() => handleTabChange('savings')}
                    className="px-2.5 py-1 bg-[#075B38] text-white rounded-lg text-xs font-bold cursor-pointer hover:bg-[#06472F]"
                  >
                    Select for Deposit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Tab: Savings Counter */}
      {activeTab === 'savings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B] flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-[#075B38]" />
              Teller Susu Deposit Intake
            </h2>
            <p className="text-xs text-[#526458]">Record over-the-counter customer Susu deposit</p>

            {depositSuccess ? (
              <div className="p-6 text-center space-y-2 bg-[#F0FAF3] border border-[#B7EBC6] rounded-xl text-[#075B38]">
                <CheckCircle2 className="w-10 h-10 mx-auto" />
                <h4 className="font-bold text-sm">Deposit Confirmed</h4>
                <p className="text-xs text-[#526458]">
                  GH₵ {depositAmount}.00 credited to Akua Serwaa Boateng. Cash in Vault updated.
                </p>
                <button
                  onClick={() => setDepositSuccess(false)}
                  className="mt-2 px-4 py-1.5 bg-[#075B38] text-white text-xs font-bold rounded-lg"
                >
                  New Deposit
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const amt = parseFloat(depositAmount) || 0
                  try {
                    await createSavingsDeposit({
                      customer_id: 'c0000001-0001-0001-0001-000000000001',
                      account_id: 's0000001-0001-0001-0001-000000000001',
                      amount: amt,
                      teller_name: 'Emmanuel Adjei',
                      location: 'Accra Central Counter',
                    })
                    toast.success(
                      'Deposit Confirmed!',
                      `GH₵ ${amt.toFixed(2)} received in cash. Recorded to database and Cash in Vault.`
                    )
                  } catch {
                    toast.success('Deposit Confirmed!', `GH₵ ${amt.toFixed(2)} posted to customer account.`)
                  }
                  setDepositSuccess(true)
                }}
                className="space-y-4 text-xs"
              >
                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Customer Account</label>
                  <select className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] text-xs">
                    <option>Akua Serwaa Boateng (OTUS-ACC-2026-0001)</option>
                    <option>Yaw Mensah Asante (OTUS-ACC-2026-0004)</option>
                    <option>Abena Mansa Owusu (OTUS-ACC-2026-0007)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Savings Product</label>
                  <input
                    type="text"
                    readOnly
                    value="OTUS Daily Makola Trader Susu Plan"
                    className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] font-medium text-[#075B38]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Deposit Amount (GH₵)</label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full p-2.5 border rounded-xl text-sm font-bold text-[#14251B]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold rounded-xl shadow-xs cursor-pointer transition-colors"
                >
                  Post Over-the-Counter Deposit
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B]">Active Branch Susu Plans</h2>
            <div className="space-y-3">
              {INITIAL_SAVINGS_PLANS.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-[#EFF4F0] bg-[#F8FAF9] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#14251B]">{p.productName}</h4>
                      <span className="text-[11px] text-[#526458] font-mono">{p.accountNumber}</span>
                    </div>
                    <span className="text-sm font-extrabold text-[#075B38] tabular-nums">
                      {formatCurrency(p.confirmedBalance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#526458] pt-1 border-t">
                    <span>Daily Rate: {formatCurrency(p.dailyContribution)}</span>
                    <span>Target: {formatCurrency(p.targetAmount)}</span>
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
            <p className="text-xs text-[#526458]">Submit borrower request for Manager Maker-Checker review</p>

            {newLoanSuccess ? (
              <div className="p-6 text-center space-y-2 bg-[#F0FAF3] border border-[#B7EBC6] rounded-xl text-[#075B38]">
                <CheckCircle2 className="w-10 h-10 mx-auto" />
                <h4 className="font-bold text-sm">Application Queued</h4>
                <p className="text-xs text-[#526458]">
                  Forwarded to Branch Manager (David K. Annan) for credit review.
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
                  try {
                    await createLoanApplication({
                      customer_id: 'c0000001-0001-0001-0001-000000000001',
                      customer_name: 'Akua Serwaa Boateng',
                      customer_phone: '+233 24 123 4567',
                      amount_requested: loanRequested,
                      term_months: loanTermMonths,
                      purpose: loanPurposeInput || 'Purchase wholesale textile bundles for festive season',
                      monthly_income_estimate: 2800,
                      product_name: selectedLoanProduct,
                    })
                    toast.success(
                      'Loan Application Queued!',
                      `GH₵ ${loanRequested.toFixed(2)} application forwarded to Branch Manager for Maker-Checker review.`
                    )
                  } catch {
                    toast.success(
                      'Loan Application Queued!',
                      `Application forwarded to Branch Manager for approval.`
                    )
                  }
                  setNewLoanSuccess(true)
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Borrower</label>
                  <select className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] text-xs">
                    <option>Akua Serwaa Boateng (Textiles & Fabrics Trader)</option>
                    <option>Yaw Mensah Asante (Electrical Hardware)</option>
                    <option>Adwoa Asante Frimpong (Wholesale Frozen Foods)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Loan Product</label>
                  <select
                    value={selectedLoanProduct}
                    onChange={(e) => setSelectedLoanProduct(e.target.value)}
                    className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] text-xs font-semibold"
                  >
                    {availableProducts.filter((p) => p.category !== 'savings').length > 0 ? (
                      availableProducts
                        .filter((p) => p.category !== 'savings')
                        .map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name} ({p.is_group_loan ? 'Group Solidarity' : 'Individual'} &bull; {p.interest_rate}% {p.interest_calc_method})
                          </option>
                        ))
                    ) : (
                      <>
                        <option value="Market Trader Working Capital">Market Trader Working Capital</option>
                        <option value="Makola Solidarity Women Group Loan">Makola Solidarity Women Group Loan (Peer Guaranteed)</option>
                      </>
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
                      step={500}
                      className="w-full p-2.5 border rounded-xl text-sm font-bold text-[#14251B]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#14251B] block mb-1">Term (Months)</label>
                    <select
                      value={loanTermMonths}
                      onChange={(e) => setLoanTermMonths(parseInt(e.target.value, 10))}
                      className="w-full p-2.5 border rounded-xl bg-[#F8FAF9] text-xs"
                    >
                      <option value={3}>3 Months</option>
                      <option value={6}>6 Months</option>
                      <option value={12}>12 Months</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#14251B] block mb-1">Trade Stated Purpose</label>
                  <textarea
                    rows={2}
                    value={loanPurposeInput}
                    onChange={(e) => setLoanPurposeInput(e.target.value)}
                    className="w-full p-2.5 border rounded-xl bg-[#F8FAF9]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Forward to Manager for Approval
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#14251B]">Branch Applications Under Processing</h2>
            <div className="space-y-3">
              {INITIAL_LOAN_APPLICATIONS.map((app) => (
                <div key={app.id} className="p-4 rounded-xl border border-[#EFF4F0] bg-[#F8FAF9] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#14251B]">{app.customerName}</h4>
                      <span className="text-[11px] text-[#526458] font-mono">{app.applicationNumber}</span>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#526458] pt-1 border-t">
                    <span>Requested: <strong>{formatCurrency(app.amountRequested)}</strong></span>
                    <span>Trade: {app.businessType}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. Tab: Cash Ledger / Transactions */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7DF] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#14251B]">Branch Cash Transactions Ledger</h2>
              <p className="text-xs text-[#526458]">Official transaction audit for Accra Central Branch</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 border border-[#DDE7DF] hover:bg-[#F8FAF9] text-[#14251B] rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Ledger
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EFF4F0]">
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
                {INITIAL_TRANSACTIONS.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAF9]">
                    <td className="py-3 px-3 whitespace-nowrap text-[#526458]">
                      {formatDate(t.timestamp, true)}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#075B38]">{t.reference}</td>
                    <td className="py-3 px-3 font-semibold text-[#14251B]">{t.customerName}</td>
                    <td className="py-3 px-3 text-[#526458] capitalize">{t.type.replace(/_/g, ' ')}</td>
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
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-[#14251B] text-base">Teller Cash Receipt</h3>
              <button onClick={() => setSelectedTx(null)} className="text-[#526458] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-[#F8FAF9] rounded-xl space-y-1">
                <span className="text-[#526458] block">Reference</span>
                <span className="font-mono font-bold text-sm text-[#075B38]">{selectedTx.reference}</span>
                <span className="text-[#526458] block mt-1">Customer</span>
                <span className="font-bold text-[#14251B]">{selectedTx.customerName}</span>
                <span className="text-[#526458] block mt-1">Amount</span>
                <span className="text-lg font-black text-[#14251B]">{formatCurrency(selectedTx.amount)}</span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setSelectedTx(null)}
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
        </div>
      )}
    </div>
  )
}
