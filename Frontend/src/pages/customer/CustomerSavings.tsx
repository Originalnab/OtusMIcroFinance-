import { WorkspaceHeader } from '../../components/common/Workspace'
import { ReceiptTable } from '../../components/common/ReceiptTable'
import { formatCurrency } from '../../services/formatters'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerSavings() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <WorkspaceHeader title="My savings" caption="Check your balance and deposit receipts." />
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      {!records.accounts.length && <p className="rounded-xl border border-border-hairline bg-white p-4 text-sm">No savings accounts yet. Ask your branch about opening one.</p>}
      {records.accounts.map((account) => {
        const deposits = records.receipts.filter((receipt) => receipt.account_id === account.id && receipt.collection_type === 'susu')
        const pending = deposits.filter((receipt) => receipt.status === 'pending_reconciliation')
        return <section className="space-y-3" key={account.id}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-hairline bg-white p-4">
          <div><h2 className="font-semibold">{account.product_name}</h2><p className="font-mono text-xs text-text-muted">{account.account_number}</p></div>
          <div><p className="text-sm text-text-muted">Confirmed balance</p><strong className="text-xl font-semibold tabular-nums text-otus-800">{formatCurrency(account.confirmed_balance)}</strong></div>
        </div>
        {pending.length > 0 && <p className="rounded-lg bg-subtle p-3 text-sm">{formatCurrency(pending.reduce((sum, receipt) => sum + receipt.amount, 0))} awaiting cash handover. Your confirmed balance updates after the branch receives the cash.</p>}
        <ReceiptTable receipts={deposits}
          emptyText="No deposit receipts for this account yet." />
      </section>
      })}
      <p className="text-sm text-text-muted">To deposit cash, visit your branch or contact your assigned field officer.</p>
    </>}
  </main>
}
