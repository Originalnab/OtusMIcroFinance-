import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerSavings() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <h1 className="text-2xl font-bold">My savings</h1>
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      {!records.accounts.length && <p>You have no savings accounts. Ask your branch to open one.</p>}
      {records.accounts.map((account) => <section className="space-y-3 rounded-xl border bg-white p-4" key={account.id}>
        <h2 className="font-bold">{account.product_name}</h2>
        <p className="text-sm">{account.account_number}</p>
        <p>Balance <strong className="text-[#075B38]">{formatCurrency(account.confirmed_balance)}</strong></p>
        <h3 className="text-sm font-semibold">Deposit receipts</h3>
        {records.receipts.filter((receipt) => receipt.account_id === account.id && receipt.collection_type === 'susu').map((receipt) =>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t py-2 text-sm" key={receipt.id}>
            <span>{formatDate(receipt.timestamp)} | {receipt.reference}</span><strong>{formatCurrency(receipt.amount)}</strong>
            <StatusBadge status={receipt.status} label={receipt.status === 'pending_reconciliation' ? 'Awaiting cash handover' : receipt.status === 'reconciled' ? 'Cash received' : undefined} />
          </div>)}
        {!records.receipts.some((receipt) => receipt.account_id === account.id && receipt.collection_type === 'susu') && <p className="text-sm">No receipts for this account yet.</p>}
      </section>)}
      <p className="text-sm text-[#526458]">To deposit cash, visit your branch or contact your assigned field officer.</p>
    </>}
  </main>
}
