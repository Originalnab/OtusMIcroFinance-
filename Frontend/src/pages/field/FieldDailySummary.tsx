import React, { useState, useEffect } from 'react'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { ShieldCheck, CheckCircle2, RefreshCw, Coins, Banknote, Clock } from 'lucide-react'
import { fetchFieldDailySummary, DailySummary } from '../../services/fieldApi'

export const FieldSummary: React.FC = () => {
  const toast = useToast()
  const [summary, setSummary] = useState<DailySummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [handedOver, setHandedOver] = useState(false)

  const loadSummary = async () => {
    try {
      setLoading(true)
      const data = await fetchFieldDailySummary()
      setSummary(data)
    } catch (err) {
      console.warn('Failed to fetch daily summary:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSummary()
  }, [])

  const total = summary?.total_collected ?? 0
  const receipts = summary?.receipts ?? []

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
              Daily Cash Handover Summary
            </h1>
            <button
              onClick={loadSummary}
              title="Refresh from Database"
              className="p-1 rounded-lg text-[#075B38] hover:bg-[#F0FAF3] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-xs text-[#526458] mt-1">
            Reconciliation voucher for Accra Central Branch Manager (David K. Annan).
          </p>
        </div>

        <span className="text-xs font-mono bg-[#F8FAF9] border border-[#DDE7DF] px-3 py-1.5 rounded-lg text-[#14251B]">
          Date: {formatDate(new Date().toISOString())}
        </span>
      </div>

      {/* Summary Voucher Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6]">
            <span className="text-xs text-[#526458] block">Total Collections</span>
            <span className="text-2xl font-extrabold text-[#075B38] tabular-nums mt-1 block">
              {formatCurrency(total)}
            </span>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-[#075B38]">
              <span>Susu: {formatCurrency(summary?.susu_total ?? 0)}</span>
              <span>&bull;</span>
              <span>Loans: {formatCurrency(summary?.repayment_total ?? 0)}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF]">
            <span className="text-xs text-[#526458] block">Cash Receipts Count</span>
            <span className="text-2xl font-extrabold text-[#14251B] tabular-nums mt-1 block">
              {receipts.length} Receipts
            </span>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-[#526458]">
              <span>{summary?.susu_count ?? 0} Susu</span>
              <span>&bull;</span>
              <span>{summary?.repayment_count ?? 0} Loan Repayments</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FEF3C7]/40 border border-[#FDE68A]">
            <span className="text-xs text-[#8A5100] block">Voucher Status</span>
            <span className="text-lg font-bold text-[#8A5100] mt-1 block">
              {handedOver ? 'Handover Submitted' : 'Pending Physical Handover'}
            </span>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#8A5100]">
              <Clock className="w-3.5 h-3.5" />
              <span>Due at 5:00 PM Close</span>
            </div>
          </div>
        </div>

        {/* Breakdown by denomination / receipts */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#14251B]">Collection Receipts Included in Handover</h3>
          <div className="divide-y border rounded-xl overflow-hidden text-xs">
            {receipts.length === 0 ? (
              <div className="p-4 text-center text-[#526458]">No collections recorded today.</div>
            ) : (
              receipts.map((c) => (
                <div key={c.id} className="p-3 flex items-center justify-between bg-white hover:bg-[#F8FAF9]">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#14251B]">{c.customer_name}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                          c.collection_type === 'repayment'
                            ? 'bg-[#FEF3C7] text-[#8A5100]'
                            : 'bg-[#DCF5E2] text-[#075B38]'
                        }`}
                      >
                        {c.collection_type}
                      </span>
                    </div>
                    <span className="text-[#526458] text-[11px] block">
                      {c.reference} &bull; {c.location || 'Accra Central'} &bull; {formatDate(c.timestamp, true)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#14251B] tabular-nums">{formatCurrency(c.amount)}</span>
                    <div className="mt-0.5">
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Handover Action */}
        <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-[#526458] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#075B38]" />
            <span>Maker-checker reconciliation applies on physical cash count.</span>
          </div>

          {handedOver ? (
            <div className="flex items-center gap-2 text-xs font-bold text-[#075B38] bg-[#DCF5E2] px-4 py-2 rounded-xl border border-[#B7EBC6]">
              <CheckCircle2 className="w-4 h-4" />
              Handover Transferred to Manager Review
            </div>
          ) : (
            <button
              onClick={() => {
                setHandedOver(true)
                toast.success(
                  'Cash Handover Transferred',
                  `Voucher for GH₵ ${total.toFixed(2)} (${receipts.length} collections) handed over to Branch Manager.`
                )
              }}
              className="px-6 py-2.5 bg-[#075B38] hover:bg-[#06472F] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              Submit Handover to Branch Manager
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
