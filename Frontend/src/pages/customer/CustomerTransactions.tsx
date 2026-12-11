import { useState } from 'react'
import { WorkspaceHeader, formControl } from '../../components/common/Workspace'
import { ReceiptTable } from '../../components/common/ReceiptTable'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerTransactions() {
  const { records, error, reload } = useCustomerRecords()
  const [type, setType] = useState('')
  const [search, setSearch] = useState('')
  const [account, setAccount] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const receipts = records?.receipts.filter((receipt) =>
    (!type || receipt.collection_type === type) && (!account || receipt.account_id === account) &&
    (!from || receipt.timestamp.slice(0, 10) >= from) && (!to || receipt.timestamp.slice(0, 10) <= to) && receipt.reference.toLowerCase().includes(search.trim().toLowerCase())) ?? []
  return <main className="space-y-4">
    <WorkspaceHeader title="My transactions" caption="Find savings deposits and loan repayment receipts." />
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">Search receipt reference
          <input className={formControl} type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className="space-y-1 text-sm font-medium">Transaction type
          <select className={formControl} value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All transactions</option><option value="susu">Savings deposits</option><option value="repayment">Loan repayments</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">Savings account
          <select className={formControl} value={account} onChange={(event) => setAccount(event.target.value)}>
            <option value="">All accounts</option>
            {records.accounts.map((item) => <option value={item.id} key={item.id}>{item.account_number}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-sm font-medium">From<input className={formControl} type="date" max={to || undefined} value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="space-y-1 text-sm font-medium">To<input className={formControl} type="date" min={from || undefined} value={to} onChange={(event) => setTo(event.target.value)} /></label>
        </div>
      </div>
      <ReceiptTable receipts={receipts} emptyText={records.receipts.length ? 'No transactions match these filters.' : 'No transactions yet.'} />
    </>}
  </main>
}
