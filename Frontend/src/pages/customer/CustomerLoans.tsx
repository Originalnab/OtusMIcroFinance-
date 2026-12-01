import React, { useState } from 'react'
import { INITIAL_LOANS, INITIAL_LOAN_APPLICATIONS } from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { createLoanApplication, repayLoan } from '../../services/api'
import {
  PaystackContributionModal,
  ContributionSuccessPayload,
} from '../../components/savings/PaystackContributionModal'
import { LoanApplication } from '../../types'
import {
  Banknote,
  Info,
  Coins,
  PlusCircle,
  Download,
  Calendar,
  Calculator,
  CheckCircle2,
  FileText,
  X,
} from 'lucide-react'

export const CustomerLoans: React.FC = () => {
  const toast = useToast()
  const [loans, setLoans] = useState(INITIAL_LOANS)
  const [activeLoan, setActiveLoan] = useState(loans[0])
  const [applications, setApplications] = useState<LoanApplication[]>(INITIAL_LOAN_APPLICATIONS)
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'paid' | 'upcoming'>('all')

  const [isRepayModalOpen, setIsRepayModalOpen] = useState(false)
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [loanAmount, setLoanAmount] = useState('3000')
  const [loanTerm, setLoanTerm] = useState('6')
  const [loanPurpose, setLoanPurpose] = useState('')
  const [applySuccess, setApplySuccess] = useState(false)

  // Calculator values
  const amount = parseFloat(loanAmount) || 0
  const months = parseInt(loanTerm, 10) || 6
  const interestRate = 0.15
  const totalInterest = amount * interestRate
  const totalRepayable = amount + totalInterest
  const monthlyInstalment = months > 0 ? totalRepayable / months : 0

  const nextUpcoming = activeLoan.instalments.find((i) => i.status === 'upcoming')
  const progressPct = Math.min(
    100,
    Math.round((activeLoan.totalPaid / activeLoan.totalRepayable) * 100)
  )

  const filteredInstalments = activeLoan.instalments.filter((inst) =>
    scheduleFilter === 'all' ? true : inst.status === scheduleFilter
  )

  const handleRepaySuccess = ({ amount: paidAmt }: ContributionSuccessPayload) => {
    const updatedLoans = loans.map((loan) => {
      if (loan.id !== activeLoan.id) return loan

      let markedOne = false
      const updatedInstalments = loan.instalments.map((inst) => {
        if (!markedOne && inst.status === 'upcoming') {
          markedOne = true
          return {
            ...inst,
            paidAmount: paidAmt,
            status: 'paid' as const,
            paidDate: new Date().toISOString(),
          }
        }
        return inst
      })

      const newTotalPaid = Math.min(loan.totalRepayable, loan.totalPaid + paidAmt)
      const newOutstanding = Math.max(0, loan.outstandingBalance - paidAmt)

      return {
        ...loan,
        totalPaid: newTotalPaid,
        outstandingBalance: newOutstanding,
        status: newOutstanding === 0 ? ('fully_paid' as const) : loan.status,
        instalments: updatedInstalments,
      }
    })

    setLoans(updatedLoans)
    setActiveLoan(updatedLoans.find((l) => l.id === activeLoan.id)!)

    repayLoan(activeLoan.id, {
      amount: paidAmt,
      payer_name: activeLoan.customerName,
      payer_phone: '+233 24 123 4567',
      payment_method: 'paystack_momo',
    }).catch((err) =>
      console.warn('Loan repay sync note:', err)
    )
    toast.success('Repayment Recorded!', `GH₵ ${paidAmt.toFixed(2)} received and applied to loan ${activeLoan.loanNumber}.`)
  }

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newApp: LoanApplication = {
      id: `app-${Date.now()}`,
      applicationNumber: `APP-2026-${Math.floor(100 + Math.random() * 899)}`,
      customerId: activeLoan.customerId,
      customerName: activeLoan.customerName,
      customerPhone: '+233 24 123 4567',
      productName: 'Market Trader Working Capital Loan',
      amountRequested: amount,
      termMonths: months,
      purpose: loanPurpose || 'Working capital restocking',
      monthlyIncomeEstimate: Math.round(monthlyInstalment * 3.5),
      businessType: 'Retail & Market Trading',
      status: 'submitted',
      submittedAt: new Date().toISOString(),
    }
    setApplications((prev) => [newApp, ...prev])
    setApplySuccess(true)

    createLoanApplication({
      customer_id: 'c0000001-0001-0001-0001-000000000001',
      customer_name: activeLoan.customerName,
      customer_phone: '+233 24 123 4567',
      amount_requested: amount,
      term_months: months,
      purpose: loanPurpose || 'Working capital restocking',
      monthly_income_estimate: Math.round(monthlyInstalment * 3.5),
      product_name: 'Market Trader Working Capital Loan',
    }).catch((err) => console.warn('Loan application sync note:', err))

    toast.success('Application Submitted!', 'Loan request queued for Branch Manager review.')

    setTimeout(() => {
      setApplySuccess(false)
      setIsApplyModalOpen(false)
      setLoanPurpose('')
    }, 1500)
  }

  const handleDownloadSchedule = () => {
    const rows = [
      ['Instalment #', 'Due Date', 'Principal (GHS)', 'Interest (GHS)', 'Total Due (GHS)', 'Status'],
      ...activeLoan.instalments.map((i) => [
        String(i.instalmentNumber),
        formatDate(i.dueDate),
        i.principalAmount.toFixed(2),
        i.interestAmount.toFixed(2),
        i.totalDue.toFixed(2),
        i.status,
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `OTUS_Loan_Schedule_${activeLoan.loanNumber}.csv`
    a.click()
    URL.revokeObjectURL(url)

    toast.info('Schedule Downloaded', `Repayment schedule for ${activeLoan.loanNumber} saved as CSV.`)
  }

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#053524] tracking-tight">
          My Loans
        </h1>
        <p className="text-xs sm:text-sm text-[#526458] mt-1">
          Track your active credit facility, make Mobile Money repayments, and apply for business financing.
        </p>
      </div>

      {/* 2. Hero Row: Green Loan Balance Banner + 3 Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Deep Green Gradient Balance Hero */}
        <div className="lg:col-span-7 bg-gradient-to-r from-[#05462A] via-[#075B38] to-[#0D783D] rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden shadow-sm flex items-center gap-4 sm:gap-5">
          <svg
            viewBox="0 0 260 120"
            className="absolute right-0 bottom-0 h-full w-64 pointer-events-none opacity-45"
            preserveAspectRatio="none"
          >
            <path d="M40,120 Q110,45 190,85 T260,30 L260,120 Z" fill="#73C91B" fillOpacity="0.35" />
            <path d="M90,120 Q150,70 220,95 T260,65 L260,120 Z" fill="#A6EC4E" fillOpacity="0.25" />
          </svg>

          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/15 flex items-center justify-center shrink-0 relative z-10">
            <Banknote className="w-7 h-7 text-[#9FF266]" />
          </div>

          <div className="relative z-10 min-w-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm text-[#D6F5E0] font-medium">
              <span>Outstanding Loan Balance</span>
              <span
                title={`Loan ID: ${activeLoan.loanNumber}`}
                className="cursor-help opacity-80 hover:opacity-100"
              >
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums mt-0.5">
              {formatCurrency(activeLoan.outstandingBalance)}
            </div>
            {nextUpcoming ? (
              <p className="text-[11px] text-[#B7EBC6] mt-0.5">
                Next instalment: <strong>{formatCurrency(nextUpcoming.totalDue)}</strong> due {formatDate(nextUpcoming.dueDate)}
              </p>
            ) : (
              <p className="text-[11px] text-[#B7EBC6] mt-0.5">
                All instalments settled on this facility
              </p>
            )}
          </div>
        </div>

        {/* Right: 3 Quick Action Tiles */}
        <div className="lg:col-span-5 bg-[#F2FAF5] rounded-2xl border border-[#DCEEE2] grid grid-cols-3 divide-x divide-[#DCEEE2] overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setIsRepayModalOpen(true)}
            disabled={activeLoan.outstandingBalance <= 0}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] disabled:opacity-50 transition-colors cursor-pointer text-center"
          >
            <Coins className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              Pay<br />Instalment
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsApplyModalOpen(true)}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
          >
            <PlusCircle className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              Apply for<br />Loan
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSchedule}
            className="py-4 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#E6F5EC] transition-colors cursor-pointer text-center"
          >
            <Download className="w-6 h-6 text-[#075B38]" />
            <span className="text-xs font-semibold text-[#14251B] leading-tight">
              Download<br />Schedule
            </span>
          </button>
        </div>
      </div>

      {/* 3. Active Loan Facility & Repayment Progress Card */}
      <div className="bg-[#F4FAF6] rounded-2xl border border-[#DCEEE2] p-5 space-y-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#14251B] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#075B38]" />
            Active Loan Facility
          </h2>
          <span className="text-[11px] font-mono text-[#526458]">{activeLoan.loanNumber}</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] block">Loan Product</span>
            <span className="text-sm sm:text-base font-bold text-[#14251B] block leading-snug">
              {activeLoan.productName}
            </span>
            <StatusBadge status={activeLoan.status} />
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] block">Principal Disbursed</span>
            <span className="text-sm sm:text-base font-extrabold text-[#14251B] tabular-nums block">
              {formatCurrency(activeLoan.principal)}
            </span>
            <span className="text-[11px] text-[#526458] block">
              {activeLoan.interestRatePercentage}% flat ({activeLoan.termMonths} mos)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] block">Total Paid to Date</span>
            <span className="text-sm sm:text-base font-extrabold text-[#075B38] tabular-nums block">
              {formatCurrency(activeLoan.totalPaid)}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#526458] block">Maturity Date</span>
            <span className="text-sm sm:text-base font-extrabold text-[#14251B] block">
              {formatDate(activeLoan.maturityDate)}
            </span>
          </div>
        </div>

        {/* Repayment Progress Bar */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
            <span className="font-bold text-[#14251B]">Repayment Progress</span>
            <span className="font-semibold text-[#14251B] tabular-nums">
              {formatCurrency(activeLoan.totalPaid)} of {formatCurrency(activeLoan.totalRepayable)} ({progressPct}%)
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

      {/* 4. My Loan Applications Pipeline */}
      <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
            My Loan Applications ({applications.length})
          </h2>
          <button
            type="button"
            onClick={() => setIsApplyModalOpen(true)}
            className="text-xs font-bold text-[#075B38] hover:underline cursor-pointer"
          >
            + New Application
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#075B38]">
                    {app.applicationNumber}
                  </span>
                  <StatusBadge status={app.status} />
                </div>
                <p className="text-xs font-bold text-[#14251B] truncate">{app.purpose}</p>
                <p className="text-[11px] text-[#526458]">
                  {app.termMonths} Months &bull; Submitted {formatDate(app.submittedAt)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-sm font-extrabold text-[#14251B] tabular-nums block">
                  {formatCurrency(app.amountRequested)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Repayment Schedule Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs overflow-hidden">
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFF4F0]">
          <h2 className="text-base font-bold text-[#14251B] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#075B38]" />
            Repayment Schedule &amp; Instalments
          </h2>

          <div className="flex items-center gap-1.5 bg-[#F8FAF9] p-1 rounded-xl border border-[#DDE7DF] self-start sm:self-auto">
            {(['all', 'paid', 'upcoming'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setScheduleFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  scheduleFilter === f
                    ? 'bg-[#075B38] text-white'
                    : 'text-[#526458] hover:text-[#14251B]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-[13px]">
            <thead className="bg-[#F8FAF9] text-[#14251B] font-bold border-b border-[#DDE7DF]">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Principal (GH₵)</th>
                <th className="py-3 px-4 text-right">Interest (GH₵)</th>
                <th className="py-3 px-4 text-right">Total Due (GH₵)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF4F0]">
              {filteredInstalments.map((inst) => {
                const isNextDue = nextUpcoming?.id === inst.id
                return (
                  <tr
                    key={inst.id}
                    className={isNextDue ? 'bg-[#F0FAF3]' : 'hover:bg-[#F8FAF9] transition-colors'}
                  >
                    <td className="py-3 px-4 font-bold text-[#14251B]">{inst.instalmentNumber}</td>
                    <td className="py-3 px-4 text-[#526458] whitespace-nowrap">
                      {formatDate(inst.dueDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#526458] tabular-nums">
                      {inst.principalAmount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#526458] tabular-nums">
                      {inst.interestAmount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#14251B] tabular-nums">
                      {inst.totalDue.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <StatusBadge status={inst.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isNextDue ? (
                        <button
                          type="button"
                          onClick={() => setIsRepayModalOpen(true)}
                          className="px-3 py-1 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-[11px] rounded-lg cursor-pointer"
                        >
                          Pay Now
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8A9D92]">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paystack Mobile Money Repayment Modal */}
      <PaystackContributionModal
        isOpen={isRepayModalOpen}
        onClose={() => setIsRepayModalOpen(false)}
        planId={activeLoan.id}
        planName={`${activeLoan.productName} (${activeLoan.loanNumber})`}
        defaultAmount={nextUpcoming ? Math.round(nextUpcoming.totalDue) : 958}
        amountLabel="Repayment Amount (GH₵)"
        successTitle="Loan Repayment Verified"
        successMessage="Your Mobile Money repayment has been verified and applied to your loan balance."
        onSuccess={handleRepaySuccess}
      />

      {/* Apply Loan Modal with Real-time Calculator */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFF4F0] pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#075B38]" />
                <h3 className="font-bold text-[#14251B] text-base">Apply for Business Loan</h3>
              </div>
              <button
                onClick={() => setIsApplyModalOpen(false)}
                className="text-[#526458] hover:text-[#14251B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {applySuccess ? (
              <div className="py-8 text-center space-y-3 text-[#075B38]">
                <CheckCircle2 className="w-12 h-12 mx-auto" />
                <h4 className="font-bold text-base">Application Submitted Successfully</h4>
                <p className="text-xs text-[#526458] max-w-sm mx-auto">
                  Your application for {formatCurrency(amount)} has been added to your applications tracker for Accra Central Branch review.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Loan Amount (GH₵)
                    </label>
                    <input
                      type="number"
                      min="500"
                      max="20000"
                      step="500"
                      required
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(e.target.value)}
                      className="w-full text-sm font-bold px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Term (Months)
                    </label>
                    <select
                      value={loanTerm}
                      onChange={(e) => setLoanTerm(e.target.value)}
                      className="w-full text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                    >
                      <option value="3">3 Months</option>
                      <option value="6">6 Months</option>
                      <option value="12">12 Months</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">
                    Business Purpose
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Restocking goods for Makola store"
                    value={loanPurpose}
                    onChange={(e) => setLoanPurpose(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6] text-xs space-y-1.5">
                  <div className="flex justify-between text-[#526458]">
                    <span>Indicative Monthly Instalment:</span>
                    <strong className="text-[#075B38] font-bold text-sm">
                      {formatCurrency(monthlyInstalment)} / mo
                    </strong>
                  </div>
                  <div className="flex justify-between text-[#526458]">
                    <span>Total Interest (15% flat):</span>
                    <span>{formatCurrency(totalInterest)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#14251B] pt-1 border-t border-[#B7EBC6]/60">
                    <span>Total Repayable:</span>
                    <span>{formatCurrency(totalRepayable)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsApplyModalOpen(false)}
                    className="px-4 py-2 border border-[#DDE7DF] rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                  >
                    Submit Application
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
