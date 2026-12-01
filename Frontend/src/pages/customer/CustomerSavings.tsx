import React, { useState } from 'react'
import { INITIAL_SAVINGS_PLANS, INITIAL_TRANSACTIONS } from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { useToast } from '../../context/ToastContext'
import { createSavingsDeposit } from '../../services/api'
import {
  PaystackContributionModal,
  ContributionSuccessPayload,
} from '../../components/savings/PaystackContributionModal'
import {
  Wallet,
  Info,
  Coins,
  FileText,
  Download,
  Target,
  Calendar,
  X,
} from 'lucide-react'

interface HistoryEntry {
  id: string
  date: string
  description: string
  amount: number
  balance: number
  status: 'posted' | 'pending_reconciliation'
}

export const CustomerSavings: React.FC = () => {
  const toast = useToast()
  const [plans, setPlans] = useState(INITIAL_SAVINGS_PLANS)
  const [selectedPlan, setSelectedPlan] = useState(plans[0])
  const [historyFilter, setHistoryFilter] = useState<'30d' | 'all'>('30d')
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
  const [isPlanDetailsOpen, setIsPlanDetailsOpen] = useState(false)

  // Build initial contribution history from mock susu deposits
  const initialHistory: HistoryEntry[] = INITIAL_TRANSACTIONS.filter(
    (t) => t.type === 'susu_deposit'
  ).map((t, idx, arr) => {
    const runningOffset = arr
      .slice(0, idx)
      .reduce((sum, prev) => sum + prev.amount, 0)
    return {
      id: t.id,
      date: formatDate(t.timestamp),
      description: 'Susu Contribution',
      amount: t.amount,
      balance: selectedPlan.confirmedBalance - runningOffset,
      status: t.status === 'posted' ? 'posted' : 'pending_reconciliation',
    }
  })

  const [history, setHistory] = useState<HistoryEntry[]>(initialHistory)

  const progressPct = Math.min(
    100,
    Math.round((selectedPlan.confirmedBalance / selectedPlan.targetAmount) * 100)
  )

  const handlePaystackSuccess = ({
    reference,
    amount,
    network,
  }: ContributionSuccessPayload) => {
    const newConfirmedBalance = selectedPlan.confirmedBalance + amount
    const updated = plans.map((p) =>
      p.id === selectedPlan.id
        ? { ...p, confirmedBalance: newConfirmedBalance }
        : p
    )
    setPlans(updated)
    setSelectedPlan(updated.find((p) => p.id === selectedPlan.id)!)

    const netLabel =
      network === 'mtn' ? 'MTN MoMo' : network === 'telecel' ? 'Telecel Cash' : 'AT Money'

    setHistory((prev) => [
      {
        id: `tx-psk-${Date.now()}`,
        date: 'Today',
        description: `Susu Contribution • ${netLabel} (${reference})`,
        amount,
        balance: newConfirmedBalance,
        status: 'posted',
      },
      ...prev,
    ])

    createSavingsDeposit({
      customer_id: 'c0000001-0001-0001-0001-000000000001',
      account_id: 's0000001-0001-0001-0001-000000000001',
      amount,
      teller_name: 'Paystack MoMo',
      location: 'Online Self-Service',
    }).catch((err) => console.warn('Savings deposit sync note:', err))

    toast.success('Contribution Received!', `GH₵ ${amount.toFixed(2)} recorded to savings via ${netLabel}.`)
  }

  const handleDownloadStatement = () => {
    const rows = [
      ['Date', 'Description', 'Amount (GHS)', 'Balance (GHS)'],
      ...history.map((h) => [
        h.date,
        h.description,
        `+${h.amount.toFixed(2)}`,
        h.balance.toFixed(2),
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `OTUS_Savings_Statement_${selectedPlan.accountNumber}.csv`
    a.click()
    URL.revokeObjectURL(url)

    toast.info('Statement Downloaded', `Statement for ${selectedPlan.accountNumber} saved as CSV.`)
  }

  const visibleHistory = historyFilter === '30d' ? history.slice(0, 5) : history

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#053524] tracking-tight">
          My Savings
        </h1>
        <p className="text-xs sm:text-sm text-[#526458] mt-1">
          Manage your susu plan, track your contributions, and grow your savings with OTUS Micro Finance.
        </p>
      </div>

      {/* 2. Hero Row: Green Savings Balance Banner + 3 Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Deep Green Gradient Balance Hero Card */}
        <div className="lg:col-span-7 bg-gradient-to-r from-[#05462A] via-[#075B38] to-[#0D783D] rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden shadow-sm flex items-center gap-4 sm:gap-5">
          {/* Luminous bottom-right wave accent */}
          <svg
            viewBox="0 0 260 120"
            className="absolute right-0 bottom-0 h-full w-64 pointer-events-none opacity-45"
            preserveAspectRatio="none"
          >
            <path d="M40,120 Q110,45 190,85 T260,30 L260,120 Z" fill="#73C91B" fillOpacity="0.35" />
            <path d="M90,120 Q150,70 220,95 T260,65 L260,120 Z" fill="#A6EC4E" fillOpacity="0.25" />
          </svg>

          {/* Wallet Icon Badge */}
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/15 flex items-center justify-center shrink-0 relative z-10">
            <Wallet className="w-7 h-7 text-[#9FF266]" />
          </div>

          {/* Balance Text */}
          <div className="relative z-10 min-w-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm text-[#D6F5E0] font-medium">
              <span>Current Savings Balance</span>
              <span
                title={`Pending reconciliation: ${formatCurrency(selectedPlan.pendingBalance)}`}
                className="cursor-help opacity-80 hover:opacity-100"
              >
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums mt-0.5">
              {formatCurrency(selectedPlan.confirmedBalance)}
            </div>
            {selectedPlan.pendingBalance > 0 && (
              <p className="text-[11px] text-[#B7EBC6] mt-0.5">
                +{formatCurrency(selectedPlan.pendingBalance)} pending branch reconciliation
              </p>
            )}
          </div>
        </div>

        {/* Right: 3 Quick Action Tiles */}
        <div className="lg:col-span-5 bg-[#F2FAF5] rounded-2xl border border-[#DCEEE2] grid grid-cols-3 divide-x divide-[#DCEEE2] overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setIsDepositModalOpen(true)}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
          >
            <Coins className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              Make<br />Contribution
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsPlanDetailsOpen(true)}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
          >
            <FileText className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              View<br />Plan Details
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadStatement}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
          >
            <Download className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              Download<br />Statement
            </span>
          </button>
        </div>
      </div>

      {/* 3. My Susu Plan Card */}
      <div className="bg-[#F4FAF6] rounded-2xl border border-[#DCEEE2] p-5 space-y-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#14251B] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#075B38]" />
            My Susu Plan
          </h2>
          <span className="text-[11px] font-mono text-[#526458]">{selectedPlan.accountNumber}</span>
        </div>

        {/* 4-column Plan Specs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] block">Susu Plan</span>
            <span className="text-sm sm:text-base font-bold text-[#14251B] block leading-snug">
              {selectedPlan.productName}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DCF5E2] text-[#075B38] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#169C58]" />
              Active
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[#075B38]" />
              Contribution Amount
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#14251B] tabular-nums block">
              {formatCurrency(selectedPlan.dailyContribution)}
            </span>
            <span className="text-[11px] text-[#526458] block">(Daily)</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#075B38]" />
              Next Contribution Date
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#14251B] block">
              {formatDate(selectedPlan.endDate)}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[#075B38]" />
              Plan Target
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#14251B] tabular-nums block">
              {formatCurrency(selectedPlan.targetAmount)}
            </span>
          </div>
        </div>

        {/* Contribution Progress Bar */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
            <span className="font-bold text-[#14251B]">Contribution Progress</span>
            <span className="font-semibold text-[#14251B] tabular-nums">
              {formatCurrency(selectedPlan.confirmedBalance)} of {formatCurrency(selectedPlan.targetAmount)} ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-5 rounded-full bg-[#DCEEE2] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#075B38] to-[#169C58] flex items-center justify-center text-[11px] font-bold text-white transition-all duration-500"
              style={{ width: `${Math.max(progressPct, 12)}%` }}
            >
              {progressPct}%
            </div>
          </div>
        </div>
      </div>

      {/* 4. Contribution History Table Card */}
      <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-[#EFF4F0]">
          <h2 className="text-base font-bold text-[#14251B] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#075B38]" />
            Contribution History
          </h2>

          <select
            value={historyFilter}
            onChange={(e) => setHistoryFilter(e.target.value as '30d' | 'all')}
            className="px-3 py-1.5 text-xs font-semibold border border-[#DDE7DF] rounded-xl bg-white text-[#14251B] focus:outline-none focus:ring-2 focus:ring-[#075B38] cursor-pointer"
          >
            <option value="30d">Last 30 Days</option>
            <option value="all">All Contributions</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-[13px]">
            <thead className="bg-[#F8FAF9] text-[#14251B] font-bold border-b border-[#DDE7DF]">
              <tr>
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Description</th>
                <th className="py-3 px-5 text-right">Amount (GH₵)</th>
                <th className="py-3 px-5 text-right">Balance (GH₵)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF4F0]">
              {visibleHistory.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAF9] transition-colors">
                  <td className="py-3 px-5 text-[#14251B] whitespace-nowrap">{row.date}</td>
                  <td className="py-3 px-5 text-[#14251B]">{row.description}</td>
                  <td className="py-3 px-5 text-right font-bold text-[#169C58] tabular-nums whitespace-nowrap">
                    +{row.amount.toFixed(2)}
                  </td>
                  <td className="py-3 px-5 text-right font-semibold text-[#14251B] tabular-nums whitespace-nowrap">
                    {row.balance.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paystack Mobile Money Contribution Modal */}
      <PaystackContributionModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        planId={selectedPlan.id}
        planName={selectedPlan.productName}
        defaultAmount={selectedPlan.dailyContribution}
        onSuccess={handlePaystackSuccess}
      />

      {/* Plan Details Modal */}
      {isPlanDetailsOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFF4F0] pb-3">
              <h3 className="font-bold text-[#14251B] text-base">
                {selectedPlan.productName} — 30-Day Calendar
              </h3>
              <button
                onClick={() => setIsPlanDetailsOpen(false)}
                className="text-[#526458] hover:text-[#14251B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {selectedPlan.schedules.map((s) => {
                let cls = 'bg-[#F8FAF9] text-[#526458] border-[#DDE7DF]'
                if (s.status === 'paid') cls = 'bg-[#DCF5E2] text-[#075B38] border-[#B7EBC6] font-bold'
                else if (s.status === 'pending') cls = 'bg-[#FEF3C7] text-[#8A5100] border-[#FDE68A] font-bold'
                return (
                  <div key={s.id} className={`p-2 rounded-lg border text-center ${cls}`}>
                    <div className="text-[10px] opacity-75">Day</div>
                    <div className="text-xs font-bold">{s.dayIndex}</div>
                  </div>
                )
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsPlanDetailsOpen(false)}
                className="px-4 py-2 bg-[#075B38] text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
