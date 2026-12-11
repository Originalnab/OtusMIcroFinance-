import { useEffect, useState } from 'react'
import { fetchCollections, fetchCustomerLoans, fetchCustomerRecord, fetchCustomerSavings, type CashReceipt, type CustomerData, type LoanData, type SavingsAccountData } from '../../services/api'
import { getSession } from '../../services/session'

export function useCustomerRecords() {
  const [records, setRecords] = useState<{
    customer: CustomerData; accounts: SavingsAccountData[]; loans: LoanData[]; receipts: CashReceipt[]
  }>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    getSession().then(({ user }) => {
      if (!user.customer_id) throw new Error('Your sign-in has no customer record. Contact the branch.')
      return Promise.all([
        fetchCustomerRecord(user.customer_id), fetchCustomerSavings(user.customer_id),
        fetchCustomerLoans(user.customer_id), fetchCollections(),
      ])
    }).then(([customer, accounts, loans, receipts]) => {
      if (active) {
        setRecords({ customer, accounts, loans, receipts })
        setError('')
      }
    }).catch((failure: Error) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [revision])
  return { records, error, reload: () => setRevision((value) => value + 1) }
}

export function CustomerRecordsPending({ error, reload }: { error: string; reload: () => void }) {
  return error
    ? <div role="alert" className="rounded-xl border bg-white p-4 text-sm"><p>{error}</p><button type="button" className="mt-2 font-semibold text-[#075B38] underline" onClick={reload}>Try again</button></div>
    : <p role="status" className="text-sm text-[#526458]">Loading your account...</p>
}
