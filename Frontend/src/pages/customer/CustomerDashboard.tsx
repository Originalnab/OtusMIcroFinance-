import { Link } from 'react-router-dom'
import { formatCurrency } from '../../services/formatters'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerDashboard() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <h1 className="text-2xl font-bold">{records ? `Welcome, ${records.customer.full_name}` : 'My account'}</h1>
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/customer/savings" className="rounded-xl border bg-white p-4">Savings balance<strong className="block text-xl text-[#075B38]">{formatCurrency(records.accounts.reduce((sum, a) => sum + a.confirmed_balance, 0))}</strong></Link>
        <Link to="/customer/loans" className="rounded-xl border bg-white p-4">Outstanding loans<strong className="block text-xl text-[#075B38]">{formatCurrency(records.loans.reduce((sum, l) => sum + l.outstanding_balance, 0))}</strong></Link>
      </div>
      <Link className="inline-block rounded-xl bg-[#075B38] px-4 py-2 text-sm font-bold text-white" to="/customer/loans">View loans and offers</Link>
    </>}
  </main>
}
