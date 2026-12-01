import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  INITIAL_CUSTOMER_PROFILE,
  INITIAL_SAVINGS_PLANS,
  INITIAL_LOANS,
  INITIAL_TRANSACTIONS,
} from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import {
  PiggyBank,
  Banknote,
  TrendingUp,
  Search,
  Plus,
  Phone,
  CreditCard,
  User,
  Calendar,
  MapPin,
  Briefcase,
  Building2,
  ChevronRight,
  Edit3,
  ExternalLink,
  CheckCircle2,
  X,
  LayoutDashboard,
} from 'lucide-react'

export const CustomerDashboard: React.FC = () => {
  const navigate = useNavigate()
  const customer = INITIAL_CUSTOMER_PROFILE
  const activeLoan = INITIAL_LOANS[0]

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'posted' | 'pending_reconciliation'>('all')
  const [profileTab, setProfileTab] = useState<'overview' | 'savings' | 'loans' | 'details'>('overview')
  const [selectedTxId, setSelectedTxId] = useState<string>(INITIAL_TRANSACTIONS[0]?.id ?? '')
  const [showProfilePanel, setShowProfilePanel] = useState(true)

  const totalConfirmedSavings = INITIAL_SAVINGS_PLANS.reduce((acc, p) => acc + p.confirmedBalance, 0)
  const totalPendingSavings = INITIAL_SAVINGS_PLANS.reduce((acc, p) => acc + p.pendingBalance, 0)

  const filteredTx = INITIAL_TRANSACTIONS.filter((tx) => {
    const matchesStatus = statusFilter === 'all' || tx.status === statusFilter
    const q = searchQuery.trim().toLowerCase()
    const matchesQuery =
      !q ||
      tx.reference.toLowerCase().includes(q) ||
      tx.description.toLowerCase().includes(q) ||
      tx.type.toLowerCase().includes(q)
    return matchesStatus && matchesQuery
  })

  return (
    <div className="space-y-5">
      {/* 1. Page Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F8EE] border border-[#C6EBD1] flex items-center justify-center text-[#075B38]">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B] leading-tight">
              Customer Dashboard
            </h1>
            <p className="text-xs text-[#526458]">
              Manage your savings, active loans, and recent branch transactions.
            </p>
          </div>
        </div>

        {!showProfilePanel && (
          <button
            onClick={() => setShowProfilePanel(true)}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white border border-[#DDE7DF] text-xs font-bold text-[#075B38] hover:bg-[#F0FAF3] cursor-pointer"
          >
            Show Customer Profile
          </button>
        )}
      </div>

      {/* 2. Top 4 KPI Summary Cards (matches reference screenshot style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
            <PiggyBank className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#526458] font-medium">Confirmed Savings</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#14251B] tabular-nums">
                {formatCurrency(totalConfirmedSavings)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#526458] font-medium">Pending Reconcile</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#14251B] tabular-nums">
                {formatCurrency(totalPendingSavings)}
              </span>
              <span className="text-[11px] font-semibold text-[#8A5100]">2 entries</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#526458] font-medium">Outstanding Loan</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#14251B] tabular-nums">
                {formatCurrency(activeLoan.outstandingBalance)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE7DF] px-4 py-3.5 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-2xl bg-[#F0FAF3] text-[#169C58] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#526458] font-medium">Next Loan Payment</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-[#14251B] tabular-nums">
                {formatCurrency(958.33)}
              </span>
              <span className="text-[11px] font-semibold text-[#169C58]">Due 30 Nov</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Split View: Left Transactions Table + Right Customer Profile Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Activity & Accounts Table */}
        <div
          className={`${
            showProfilePanel ? 'xl:col-span-8' : 'xl:col-span-12'
          } bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs overflow-hidden`}
        >
          {/* Card Header */}
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#14251B]">
              Transactions ({filteredTx.length})
            </h2>
            <div className="flex items-center gap-2">
              <Link
                to="/customer/savings"
                className="px-3.5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Contribute Susu
              </Link>
            </div>
          </div>

          {/* Search & Status Filter */}
          <div className="px-5 pb-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A9D92] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by reference, type, or description..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] text-[#14251B] placeholder:text-[#8A9D92] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#526458]">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-3 py-2 text-xs font-medium border border-[#DDE7DF] rounded-xl bg-white text-[#14251B] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
              >
                <option value="all">All Statuses</option>
                <option value="posted">Posted</option>
                <option value="pending_reconciliation">Pending Reconcile</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-y border-[#DDE7DF]">
                <tr>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F0]">
                {filteredTx.map((tx) => {
                  const isSelected = tx.id === selectedTxId
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTxId(tx.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#F0FAF3]' : 'hover:bg-[#F8FAF9]'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#14251B] whitespace-nowrap">
                        {tx.reference}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#14251B]">{tx.description}</div>
                        <div className="text-[11px] text-[#526458] capitalize">
                          {tx.type.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#14251B] tabular-nums whitespace-nowrap">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3 px-4 text-[#526458] whitespace-nowrap">
                        {formatDate(tx.timestamp)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <ChevronRight className="w-4 h-4 text-[#8A9D92] inline" />
                      </td>
                    </tr>
                  )
                })}
                {filteredTx.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[#526458]">
                      No matching transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer / Pagination */}
          <div className="px-5 py-3.5 border-t border-[#DDE7DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#526458]">
            <span>
              Showing 1–{filteredTx.length} of {INITIAL_TRANSACTIONS.length} transactions
            </span>
            <div className="flex items-center gap-1.5">
              <Link
                to="/customer/transactions"
                className="px-3 py-1.5 rounded-lg border border-[#DDE7DF] bg-white hover:bg-[#F8FAF9] font-semibold text-[#075B38]"
              >
                View Full Ledger
              </Link>
              <span className="px-2.5 py-1.5 rounded-lg bg-[#075B38] text-white font-bold">1</span>
            </div>
          </div>
        </div>

        {/* Right: Persistent Customer Profile Panel (matches right panel in screenshot) */}
        {showProfilePanel && (
          <div className="xl:col-span-4 bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-4">
            {/* Panel Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#14251B]">Customer Profile</h2>
              <button
                onClick={() => setShowProfilePanel(false)}
                className="p-1 text-[#8A9D92] hover:text-[#14251B] rounded-lg cursor-pointer"
                aria-label="Close Profile Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Identity Summary */}
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/hero/ghanaian_market_trader.png"
                alt={customer.fullName}
                className="w-16 h-16 rounded-full object-cover border-2 border-[#C6EBD1] shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-bold text-[#14251B] truncate">{customer.fullName}</h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#E8F8EE] text-[#075B38]">
                    {customer.accountNumber}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCF5E2] text-[#075B38]">
                    Active
                  </span>
                </div>
                <div className="text-[11px] text-[#526458] flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-[#075B38]" />
                  <span>{customer.phone}</span>
                </div>
                <div className="text-[11px] text-[#526458] flex items-center gap-1.5 font-mono">
                  <CreditCard className="w-3 h-3 text-[#075B38]" />
                  <span>{customer.ghanaCardNumber}</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-[#DDE7DF] flex items-center gap-4 text-xs font-semibold">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'savings', label: 'Savings' },
                  { id: 'loans', label: 'Loans' },
                  { id: 'details', label: 'Account Details' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setProfileTab(t.id)}
                  className={`pb-2.5 cursor-pointer transition-colors whitespace-nowrap ${
                    profileTab === t.id
                      ? 'text-[#075B38] border-b-2 border-[#169C58] font-bold'
                      : 'text-[#526458] hover:text-[#14251B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {profileTab === 'overview' && (
              <div className="space-y-4">
                {/* Dual Mint KPI Cards */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#F0FAF3] border border-[#DCF5E2] rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#526458] font-medium">
                      <PiggyBank className="w-3.5 h-3.5 text-[#169C58]" />
                      <span>Total Savings</span>
                    </div>
                    <div className="text-sm font-extrabold text-[#14251B] mt-1 tabular-nums">
                      {formatCurrency(totalConfirmedSavings)}
                    </div>
                  </div>
                  <div className="bg-[#F0FAF3] border border-[#DCF5E2] rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#526458] font-medium">
                      <Banknote className="w-3.5 h-3.5 text-[#169C58]" />
                      <span>Outstanding Loan</span>
                    </div>
                    <div className="text-sm font-extrabold text-[#14251B] mt-1 tabular-nums">
                      {formatCurrency(activeLoan.outstandingBalance)}
                    </div>
                  </div>
                </div>

                {/* Account Summary */}
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold text-[#14251B]">Account Summary</h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-[#F2F6F3]">
                      <span className="text-[#526458] flex items-center gap-1.5">
                        <PiggyBank className="w-3.5 h-3.5 text-[#075B38]" /> Savings Accounts
                      </span>
                      <span className="font-bold text-[#075B38]">
                        {INITIAL_SAVINGS_PLANS.length} active
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-[#F2F6F3]">
                      <span className="text-[#526458] flex items-center gap-1.5">
                        <Banknote className="w-3.5 h-3.5 text-[#075B38]" /> Loan Accounts
                      </span>
                      <span className="font-bold text-[#075B38]">
                        {INITIAL_LOANS.length} active
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-[#526458] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#075B38]" /> Customer Since
                      </span>
                      <span className="font-semibold text-[#14251B]">
                        {formatDate(customer.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold text-[#14251B]">Personal Information</h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                        <User className="w-3.5 h-3.5 text-[#8A9D92]" /> Full Name
                      </span>
                      <span className="font-semibold text-[#14251B] text-right truncate">
                        {customer.fullName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                        <Calendar className="w-3.5 h-3.5 text-[#8A9D92]" /> Date of Birth
                      </span>
                      <span className="font-semibold text-[#14251B] text-right">
                        {formatDate(customer.dateOfBirth)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                        <MapPin className="w-3.5 h-3.5 text-[#8A9D92]" /> Address
                      </span>
                      <span className="font-semibold text-[#14251B] text-right truncate">
                        {customer.residentialAddress}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                        <Briefcase className="w-3.5 h-3.5 text-[#8A9D92]" /> Occupation
                      </span>
                      <span className="font-semibold text-[#14251B] text-right truncate">
                        {customer.occupation}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526458] flex items-center gap-1.5 shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-[#8A9D92]" /> Branch
                      </span>
                      <span className="font-semibold text-[#14251B] text-right truncate">
                        {customer.branchName}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {profileTab === 'savings' && (
              <div className="space-y-2.5 text-xs">
                {INITIAL_SAVINGS_PLANS.map((plan) => (
                  <div key={plan.id} className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#14251B]">{plan.productName}</span>
                      <span className="font-mono text-[10px] text-[#075B38]">{plan.accountNumber}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#526458]">
                      <span>Confirmed Balance</span>
                      <span className="font-bold text-[#075B38]">{formatCurrency(plan.confirmedBalance)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'loans' && (
              <div className="space-y-2.5 text-xs">
                {INITIAL_LOANS.map((loan) => (
                  <div key={loan.id} className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#14251B]">{loan.productName}</span>
                      <StatusBadge status={loan.status} />
                    </div>
                    <div className="flex items-center justify-between text-[#526458]">
                      <span>Remaining Balance</span>
                      <span className="font-bold text-[#14251B]">{formatCurrency(loan.outstandingBalance)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'details' && (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#526458]">Ghana Card</span>
                    <span className="font-mono font-semibold text-[#14251B]">{customer.ghanaCardNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526458]">GPS Address</span>
                    <span className="font-mono font-semibold text-[#14251B]">{customer.gpsAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526458]">Field Officer</span>
                    <span className="font-semibold text-[#14251B]">{customer.assignedOfficerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526458]">Next of Kin</span>
                    <span className="font-semibold text-[#14251B]">{customer.nextOfKinName}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => navigate('/customer/profile')}
                className="py-2.5 px-3 rounded-xl border border-[#B7EBC6] bg-[#F0FAF3] hover:bg-[#DCF5E2] text-[#075B38] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Profile
              </button>
              <button
                onClick={() => navigate('/customer/profile')}
                className="py-2.5 px-3 rounded-xl bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View Full Profile
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
