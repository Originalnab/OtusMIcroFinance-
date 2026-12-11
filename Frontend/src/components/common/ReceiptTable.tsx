import { StatusBadge } from './StatusBadge'
import { useState } from 'react'
import { WorkspaceDialog, secondaryAction, tableSurface } from './Workspace'
import { formatCurrency, formatDate } from '../../services/formatters'

type Receipt = {
  handover_reference?: string | null
  id: string
  reference: string
  customer_name: string
  amount: number
  timestamp: string
  collection_type: string
  status: string
}

export function ReceiptTable({ receipts, emptyText = 'No receipts yet.', showCustomer = false }: {
  receipts: Receipt[]
  emptyText?: string
  showCustomer?: boolean
}) {
  const [selected, setSelected] = useState<Receipt>()
  if (!receipts.length) return <p className="rounded-xl border border-border-hairline bg-white p-4 text-sm text-text-muted">{emptyText}</p>

  return <><div className={tableSurface}>
    <table className="w-full text-left text-sm">
      <thead className="border-b border-border-hairline bg-subtle text-text-muted"><tr>
        <th scope="col" className="px-3 py-2 font-semibold">Date</th>
        <th scope="col" className="px-3 py-2 font-semibold">Receipt</th>
        {showCustomer && <th scope="col" className="px-3 py-2 font-semibold">Customer</th>}
        <th scope="col" className="px-3 py-2 font-semibold">Type</th>
        <th scope="col" className="px-3 py-2 text-right font-semibold">Amount</th>
        <th scope="col" className="px-3 py-2 font-semibold">Status</th>
      </tr></thead>
      <tbody className="divide-y divide-border-hairline">{receipts.map((receipt) => <tr key={receipt.id}>
        <td className="whitespace-nowrap px-3 py-3">{formatDate(receipt.timestamp)}</td>
        <th scope="row" className="px-3 py-3 font-mono text-xs font-medium"><button type="button" className="text-otus-800 underline" onClick={() => setSelected(receipt)}>{receipt.reference}</button></th>
        {showCustomer && <td className="px-3 py-3">{receipt.customer_name}</td>}
        <td className="px-3 py-3">{receipt.collection_type === 'repayment' ? 'Loan repayment' : 'Savings deposit'}</td>
        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{formatCurrency(receipt.amount)}</td>
        <td className="whitespace-nowrap px-3 py-3"><StatusBadge status={receipt.status}
          label={receipt.status === 'pending_reconciliation' ? 'Awaiting cash handover' : receipt.status === 'reconciled' ? 'Cash received' : undefined} /></td>
      </tr>)}</tbody>
    </table>
  </div>
  {selected && <WorkspaceDialog title="Cash receipt" onClose={() => setSelected(undefined)}>
    <div className="receipt-print space-y-4 p-5 text-sm">
      <h3 className="font-semibold">Cash receipt {selected.reference}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-2">
        {showCustomer && <><dt>Customer</dt><dd>{selected.customer_name}</dd></>}
        {selected.handover_reference && <><dt>Handover reference</dt><dd>{selected.handover_reference}</dd></>}
        <dt>Recorded</dt><dd>{formatDate(selected.timestamp, true)}</dd>
        <dt>Type</dt><dd>{selected.collection_type === 'repayment' ? 'Loan repayment' : 'Savings deposit'}</dd>
        <dt>Amount</dt><dd>{formatCurrency(selected.amount)}</dd>
        <dt>Status</dt><dd><StatusBadge status={selected.status} label={selected.status === 'pending_reconciliation' ? 'Awaiting cash handover' : selected.status === 'reconciled' ? 'Cash received' : undefined} /></dd>
      </dl>
      <button type="button" className={secondaryAction + ' print:hidden'} onClick={() => window.print()}>Print receipt</button>
    </div>
  </WorkspaceDialog>}
  </>
}
