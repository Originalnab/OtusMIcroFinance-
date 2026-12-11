import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHero } from '../../components/common/PageHero'
import { primaryAction, secondaryAction } from '../../components/common/Workspace'
import { fetchLoanApplications, type LoanApplicationData } from '../../services/api'
import { formatCurrency } from '../../services/formatters'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerDashboard() {
  const { records, error, reload } = useCustomerRecords()
  const [offers, setOffers] = useState<LoanApplicationData[]>([])
  const customerId = records?.customer.id
  useEffect(() => {
    if (!customerId) return
    let active = true
    fetchLoanApplications('offer_ready', customerId).then((items) => { if (active) setOffers(items) })
      .catch(() => { if (active) setOffers([]) })
    return () => { active = false }
  }, [customerId])
  const offerCount = offers.filter((offer) => offer.customer_id === customerId).length
  return <main className="space-y-4">
    <PageHero image="01-welcome" title={records ? `Welcome, ${records.customer.full_name}` : 'My account'} caption="See your savings and loans at a glance." />
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/customer/savings" className="rounded-xl border border-border-hairline bg-white p-4 hover:border-otus-300">
          <span className="text-sm text-text-muted">Savings balance</span>
          <strong className="block text-2xl font-semibold tabular-nums text-otus-800">{formatCurrency(records.accounts.reduce((sum, account) => sum + account.confirmed_balance, 0))}</strong>
        </Link>
        <Link to="/customer/loans" className="rounded-xl border border-border-hairline bg-white p-4 hover:border-otus-300">
          <span className="text-sm text-text-muted">Outstanding loans</span>
          <strong className="block text-2xl font-semibold tabular-nums text-otus-800">{formatCurrency(records.loans.reduce((sum, loan) => sum + loan.outstanding_balance, 0))}</strong>
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link className={primaryAction} to={offerCount ? '/customer/loans#loan-applications' : '/customer/loans'}>
          {offerCount ? `Review ${offerCount} loan ${offerCount === 1 ? 'offer' : 'offers'}` : 'View loans'}
        </Link>
        {!records.customer.kyc_status.startsWith('verified') && <Link className={secondaryAction} to="/customer/kyc">Check identity verification</Link>}
        <Link className={secondaryAction} to="/customer/transactions">View transactions</Link>
      </div>
    </>}
  </main>
}
