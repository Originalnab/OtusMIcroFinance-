import React, { useState } from 'react'
import { INITIAL_TRANSACTIONS } from '../../data/mockData'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { BrandLogo } from '../../components/common/BrandLogo'
import {
  ReceiptText,
  Search,
  Filter,
  Printer,
  Download,
  X,
  CheckCircle2,
} from 'lucide-react'
import { Transaction } from '../../types'

export const CustomerTransactions: React.FC = () => {
  const [filterType, setFilterType] = useState('all')
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)

  const filtered = INITIAL_TRANSACTIONS.filter((tx) => {
    if (filterType === 'all') return true
    return tx.type === filterType
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7DF] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#14251B]">
            Financial Transactions Ledger
          </h1>
          <p className="text-xs text-[#526458] mt-1">
            Immutable log of all deposits, loan repayments, and disbursements.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['all', 'susu_deposit', 'loan_repayment'].map((f) => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap cursor-pointer transition-colors ${
                filterType === f
                  ? 'bg-[#075B38] text-white'
                  : 'bg-[#F8FAF9] text-[#526458] border border-[#DDE7DF] hover:bg-[#F1F5F2]'
              }`}
            >
              {f.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAF9] text-[#526458] font-semibold border-b border-[#DDE7DF]">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Transaction Ref</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE7DF]">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#F8FAF9]/80 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap text-[#526458]">
                    {formatDate(tx.timestamp, true)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] font-bold text-[#075B38]">
                    {tx.reference}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#14251B]">
                    {tx.description}
                  </td>
                  <td className="py-3.5 px-4 text-[#526458] capitalize">
                    {tx.channel.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-[#14251B] tabular-nums whitespace-nowrap">
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => setSelectedTx(tx)}
                      className="p-1.5 text-[#075B38] hover:bg-[#F0FAF3] rounded-md transition-colors cursor-pointer"
                      title="View Official Receipt"
                    >
                      <ReceiptText className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <BrandLogo size="sm" />
              <button
                onClick={() => setSelectedTx(null)}
                className="text-[#526458] hover:text-[#14251B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center py-2 border-b border-dashed border-[#DDE7DF]">
              <span className="text-[11px] font-bold text-[#075B38] uppercase tracking-wider block">
                {selectedTx.status === 'posted' ? 'Official Transaction Receipt' : 'Provisional Acknowledgment'}
              </span>
              <div className="text-2xl font-black text-[#14251B] tabular-nums mt-1">
                {formatCurrency(selectedTx.amount)}
              </div>
              <div className="mt-1">
                <StatusBadge status={selectedTx.status} />
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#526458]">Receipt Number:</span>
                <span className="font-mono font-bold text-[#14251B]">{selectedTx.reference}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#526458]">Payer:</span>
                <span className="font-semibold text-[#14251B]">{selectedTx.customerName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#526458]">Account:</span>
                <span className="font-mono text-[#14251B]">{selectedTx.accountId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#526458]">Date & Time:</span>
                <span>{formatDate(selectedTx.timestamp, true)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#526458]">Branch:</span>
                <span>Accra Central Branch</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#526458]">Service Officer:</span>
                <span>{selectedTx.recordedBy}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#F8FAF9] border border-[#DDE7DF] text-[11px] text-[#526458] text-center">
              Reconciled to general ledger per Bank of Ghana standard procedures. Retain for your records.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 border rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-gray-50"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setSelectedTx(null)}
                className="px-5 py-2 bg-[#075B38] text-white font-bold text-xs rounded-xl shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
