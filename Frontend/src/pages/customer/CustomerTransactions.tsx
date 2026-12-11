import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerTransactions() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <h1 className="text-2xl font-bold">My transactions</h1>
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <section className="overflow-x-auto rounded-xl border bg-white p-4">
      {!records.receipts.length ? <p>No transactions yet.</p> : <table className="w-full text-left text-sm">
        <thead><tr><th>Date</th><th>Receipt</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody className="divide-y">{records.receipts.map((receipt) => <tr key={receipt.id}>
          <td className="py-2">{formatDate(receipt.timestamp)}</td><td>{receipt.reference}</td>
          <td>{receipt.collection_type === 'repayment' ? 'Loan repayment' : 'Savings deposit'}</td><td>{formatCurrency(receipt.amount)}</td>
          <td><StatusBadge status={receipt.status} label={receipt.status === 'pending_reconciliation' ? 'Awaiting cash handover' : receipt.status === 'reconciled' ? 'Cash received' : undefined} /></td>
        </tr>)}</tbody>
      </table>}
    </section>}
  </main>
}
