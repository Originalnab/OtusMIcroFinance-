import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { StatusBadge } from '../../components/common/StatusBadge'
import { createCustomer, createUser, fetchCustomers, fetchUsers, fetchLoanCollectionsReport, updateCustomer, updateCustomerKYC, toggleUserActive, type CustomerData, type UserData } from '../../services/api'
import { formatCurrency } from '../../services/formatters'
import { ManagerDashboard } from '../manager/ManagerPages'

const field = 'block w-full rounded-lg border border-[#DDE7DF] p-2 text-sm'
const action = 'rounded-lg bg-[#075B38] px-3 py-2 text-sm font-bold text-white disabled:opacity-50'

export function AdminPages() {
  const path = useLocation().pathname
  const [people, setPeople] = useState<CustomerData[]>([])
  const [users, setUsers] = useState<UserData[]>([])
  const [report, setReport] = useState<Awaited<ReturnType<typeof fetchLoanCollectionsReport>>>()
  const [customer, setCustomer] = useState<CustomerData>()
  const [form, setForm] = useState<'customer' | 'staff' | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  useEffect(() => {
    let active = true
    setError('')
    if (path === '/admin/customers' || path === '/admin/staff') {
      Promise.all([fetchCustomers(), fetchUsers()])
        .then(([customers, staff]) => { if (active) { setPeople(customers); setUsers(staff) } })
        .catch((failure: Error) => { if (active) setError(failure.message) })
    } else if (path === '/admin/reports') {
      fetchLoanCollectionsReport().then((next) => { if (active) setReport(next) })
        .catch((failure: Error) => { if (active) setError(failure.message) })
    }
    return () => { active = false }
  }, [path])

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('')
    try { await work() }
    catch (failure) { setError((failure as Error).message) }
    finally { setBusy(false) }
  }
  const replace = (record: CustomerData) => {
    setPeople((items) => items.map((item) => item.id === record.id ? record : item))
    setCustomer(record)
  }

  if (path === '/admin/products') return <ManagerDashboard productsOnly />
  const showStaff = path === '/admin/staff'
  return <main className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">{showStaff ? 'Staff accounts' : path.endsWith('/reports') ? 'Branch reports' : 'Customers'}</h1>
      {!path.endsWith('/reports') && <button type="button" className={action} onClick={() => { setForm(showStaff ? 'staff' : 'customer'); setError('') }}>
        {showStaff ? 'Add staff account' : 'Register customer'}
      </button>}
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-[#F0FAF3] p-3 text-sm">{notice}</p>}
    {form && <form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const read = (key: string) => String(data.get(key) ?? '').trim()
      void run(async () => {
        if (form === 'customer') {
          const saved = await createCustomer({
            full_name: read('name'), phone: read('phone'), occupation: read('occupation'),
            ghana_card_number: read('card'), residential_address: read('address'),
            assigned_officer_id: read('officer') || undefined,
          })
          setPeople((items) => [saved, ...items]); setCustomer(saved); setNotice('Customer registered and ready for identity review.')
        } else {
          const saved = await createUser({ full_name: read('name'), identifier: read('identifier'), role: read('role') })
          setUsers((items) => [saved, ...items]); setNotice('Staff record created. Set up sign-in credentials before the person uses OTUS.')
        }
        setForm(null)
      })
    }}>
      <fieldset disabled={busy} className="space-y-2">
        <legend className="font-bold">{form === 'staff' ? 'New staff account' : 'New customer'}</legend>
        <label className="block">Full name<input className={field} required name="name" /></label>
        {form === 'staff' ? <>
          <label className="block">Sign-in email<input className={field} type="email" required name="identifier" /></label>
          <label className="block">Role<select className={field} name="role"><option value="staff">Teller</option><option value="field_officer">Field officer</option><option value="manager">Manager</option></select></label>
        </> : <>
          <label className="block">Phone<input className={field} required type="tel" name="phone" /></label>
          <label className="block">Ghana Card number<input className={field} required name="card" /></label>
          <label className="block">Occupation<input className={field} required name="occupation" /></label>
          <label className="block">Address<input className={field} required name="address" /></label>
          <label className="block">Field officer<select className={field} name="officer"><option value="">Unassigned</option>
            {users.filter((user) => user.role === 'field_officer' && user.is_active).map((user) => <option key={user.id} value={user.id}>{user.full_name}</option>)}
          </select></label>
        </>}
        <div className="flex gap-2"><button className={action}>{busy ? 'Saving...' : 'Save'}</button>
          <button type="button" className="rounded-lg border px-3 py-2" onClick={() => setForm(null)}>Cancel</button></div>
      </fieldset>
    </form>}
    {path.endsWith('/reports') ? <section className="space-y-3 rounded-xl border bg-white p-4">
      <h2 className="font-bold">Loan payments due</h2>
      {report ? <>
        <p>Due today: {formatCurrency(report.due_today)} | Overdue: {formatCurrency(report.overdue)}</p>
        <p className="text-sm text-[#526458]">{report.loans_without_schedule} loans have no dated schedule.</p>
        {report.installments.map((item) => <p className="border-t py-2 text-sm" key={item.loan_id + item.due_date}>
          {item.customer_name} | {item.due_date} | {formatCurrency(item.amount_due)}
        </p>)}
      </> : !error && <p>Loading report...</p>}
    </section> : showStaff ? <section className="space-y-2 rounded-xl border bg-white p-4">
      {users.filter((user) => user.role !== 'customer').map((user) => <div key={user.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm">
        <span>{user.full_name} | {user.identifier} | {user.role === 'staff' ? 'Teller' : user.role.replaceAll('_', ' ')}</span>
        <StatusBadge status={user.is_active ? 'active' : 'suspended'} label={user.is_active ? 'Enabled' : 'Disabled'} />
        {user.role !== 'admin' && <button disabled={busy} className="font-semibold text-[#075B38] underline" type="button" onClick={() => run(async () => {
          const saved = await toggleUserActive(user.id)
          setUsers((items) => items.map((item) => item.id === user.id ? { ...item, is_active: saved.is_active } : item))
          setNotice('Staff access updated.')
        })}>{user.is_active ? 'Disable access' : 'Enable access'}</button>}
      </div>)}
    </section> : <>
      <section className="space-y-2 rounded-xl border bg-white p-4">
        <input type="search" aria-label="Find customer" placeholder="Search by name or account" className={field} value={query} onChange={(event) => setQuery(event.target.value)} />
        {people.filter((item) => `${item.full_name} ${item.account_number}`.toLowerCase().includes(query.trim().toLowerCase())).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm">
          <span>{item.full_name} | {item.account_number}</span><StatusBadge status={item.kyc_status} />
          <button className="font-semibold text-[#075B38] underline" type="button" onClick={() => setCustomer(item)}>View customer</button>
        </div>)}
      </section>
      {customer && <section className="space-y-3 rounded-xl border bg-white p-4">
        <h2 className="font-bold">{customer.full_name}</h2>
        <StatusBadge status={customer.kyc_status} />
        <form key={customer.id} className="space-y-2" onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          void run(async () => {
            const result = await updateCustomer(customer.id, { phone: String(data.get('phone')), residential_address: String(data.get('address')), assigned_officer_id: String(data.get('officer')) || null })
            replace({ ...customer, ...result }); setNotice('Customer details saved.')
          })
        }}>
          <label className="block">Phone<input className={field} type="tel" name="phone" required defaultValue={customer.phone} /></label>
          <label className="block">Address<input className={field} name="address" defaultValue={customer.residential_address} /></label>
          <label className="block">Field officer<select className={field} name="officer" defaultValue={customer.assigned_officer_id ?? ''}>
            <option value="">Unassigned</option>
            {users.filter((user) => user.role === 'field_officer' && (user.is_active || user.id === customer.assigned_officer_id))
              .map((user) => <option key={user.id} value={user.id}>{user.full_name}</option>)}
          </select></label>
          <button disabled={busy} className={action}>Save customer details</button>
        </form>
        <div className="flex flex-wrap gap-3">
          <Link className="font-semibold text-[#075B38] underline" to={`/admin/assignments?customer=${encodeURIComponent(customer.id)}`}>Assign loan product</Link>
          {customer.kyc_status !== 'verified_manual' && <button type="button" disabled={busy} className="font-semibold text-[#075B38] underline" onClick={() => run(async () => {
            const result = await updateCustomerKYC(customer.id, 'verified_manual', 'Identity checked at the branch')
            replace({ ...customer, kyc_status: result.kyc_status }); setNotice('Identity verification recorded.')
          })}>Confirm identity checked</button>}
        </div>
      </section>}
    </>}
  </main>
}
