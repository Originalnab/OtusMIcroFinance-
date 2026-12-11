import { useEffect, useState } from 'react'
import { WorkspaceHeader, secondaryAction } from '../../components/common/Workspace'
import { ReceiptTable } from '../../components/common/ReceiptTable'
import { formatCurrency, formatDate } from '../../services/formatters'
import { fetchFieldDailySummary, type DailySummary } from '../../services/fieldApi'

export function FieldSummary() {
  const [summary, setSummary] = useState<DailySummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSummary = async () => {
    setLoading(true)
    setError('')
    try { setSummary(await fetchFieldDailySummary()) }
    catch (failure) { setError((failure as Error).message) }
    finally { setLoading(false) }
  }

  useEffect(() => { void loadSummary() }, [])
  const receipts = summary?.receipts ?? []
  const awaiting = receipts.filter((receipt) => receipt.status === 'pending_reconciliation')
  const received = receipts.filter((receipt) => receipt.status === 'reconciled' || receipt.status === 'posted')
  const total = (items: typeof receipts) => items.reduce((sum, receipt) => sum + receipt.amount, 0)

  return <main className="space-y-4">
    <WorkspaceHeader title="Daily cash handover"
      caption={summary ? `Receipts for ${formatDate(summary.date)}. The branch confirms cash after counting it.` : 'Review receipts recorded today.'}>
      <button type="button" className={secondaryAction} disabled={loading} onClick={loadSummary}>{loading ? 'Refreshing...' : 'Refresh receipts'}</button>
    </WorkspaceHeader>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {summary && <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border-hairline bg-white p-4">
          <dt className="text-sm text-text-muted">Awaiting cash handover</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">{formatCurrency(total(awaiting))}</dd>
          <dd className="text-sm text-text-muted">{awaiting.length} receipts</dd>
        </div>
        <div className="rounded-xl border border-border-hairline bg-white p-4">
          <dt className="text-sm text-text-muted">Cash received by branch</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums text-otus-800">{formatCurrency(total(received))}</dd>
          <dd className="text-sm text-text-muted">{received.length} receipts</dd>
        </div>
      </dl>
      {!receipts.length && <p className="text-sm">No receipts recorded today.</p>}
      {awaiting.length > 0 && <section className="space-y-2"><h2 className="font-semibold">Receipts awaiting handover</h2><ReceiptTable receipts={awaiting} showCustomer /></section>}
      {received.length > 0 && <section className="space-y-2"><h2 className="font-semibold">Receipts received by branch</h2><ReceiptTable receipts={received} showCustomer /></section>}
      {receipts.some((receipt) => !awaiting.includes(receipt) && !received.includes(receipt)) && <section className="space-y-2"><h2 className="font-semibold">Other receipts</h2><ReceiptTable receipts={receipts.filter((receipt) => !awaiting.includes(receipt) && !received.includes(receipt))} showCustomer /></section>}
    </>}
    {!summary && loading && <p role="status" className="text-sm">Loading today’s receipts...</p>}
  </main>
}
