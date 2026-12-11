import { WorkspaceHeader, WorkspaceDialog, ConfirmAction, primaryAction, tableSurface } from '../../components/common/Workspace'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useToast } from '../../context/ToastContext'
import { StatusBadge } from '../../components/common/StatusBadge'
import { createCustomer, createUser, fetchCustomers, fetchUsers, fetchLoanCollectionsReport, setupStaffCredentials, setupCustomerCredentials, issueCustomerRecovery, updateCustomer, updateCustomerKYC, toggleUserActive, type CustomerData, type UserData } from '../../services/api'
import { CollectionsReport } from '../../components/common/CollectionsReport'
import { ManagerDashboard } from '../manager/ManagerPages'

const field = 'block w-full rounded-lg border border-[#DDE7DF] p-2 text-sm'
const action = 'rounded-lg bg-[#075B38] px-3 py-2 text-sm font-bold text-white disabled:opacity-50'

export function AdminPages() {
  const toast = useToast()
  const [recovery, setRecovery] = useState('')
  const [setup, setSetup] = useState<UserData>()
  const [access, setAccess] = useState<UserData>()
  const [verify, setVerify] = useState(false)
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
  const [staffSearch, setStaffSearch] = useState('')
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
    try { await work(); toast.success('Changes saved') }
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
    <WorkspaceHeader
      title={showStaff ? 'Staff accounts' : path.endsWith('/reports') ? 'Branch reports' : 'Customers'}
      caption={showStaff ? 'Set up staff accounts and manage branch access.' : path.endsWith('/reports') ? 'See scheduled and overdue loan payments for your branch.' : 'Register customers, update their details, and assign loan products.'}>
      {!path.endsWith('/reports') && <button type="button" className={primaryAction} onClick={() => { setForm(showStaff ? 'staff' : 'customer'); setError('') }}>
        {showStaff ? 'Add staff account' : 'Register customer'}
      </button>}
    </WorkspaceHeader>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-[#F0FAF3] p-3 text-sm">{notice}</p>}
    {form && <WorkspaceDialog title={form === 'staff' ? 'New staff account' : 'Register customer'} busy={busy} confirmDiscard onClose={() => setForm(null)}><form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={(event) => {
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
          setPeople((items) => [saved, ...items]); setNotice('Customer registered and ready for identity review.')
        } else {
          const saved = await createUser({ full_name: read('name'), identifier: read('identifier'), role: read('role'), initial_password: String(data.get('password') ?? '') })
          setUsers((items) => [saved, ...items]); setNotice('Staff account and sign-in credentials created.')
        }
        setForm(null)
      })
    }}>
      <fieldset disabled={busy} className="space-y-2">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <label className="block">Full name<input className={field} required name="name" /></label>
        {form === 'staff' ? <>
          <label className="block">Sign-in email<input className={field} type="email" required name="identifier" /></label>
          <label className="block">Initial password<input className={field} type="password" autoComplete="new-password" minLength={12} maxLength={128} required name="password" /></label>
          <label className="block">Role<select className={field} name="role"><option value="staff">Teller</option><option value="field_officer">Field officer</option><option value="manager">Manager</option></select></label>
        </> : <>
          <label className="block">Phone<input className={field} required type="tel" name="phone" /></label>
          <label className="block">Ghana Card number<input className={field} required name="card" onInput={(event) => {
            const card = event.currentTarget.value.trim().toUpperCase()
            event.currentTarget.setCustomValidity(people.some((item) => item.ghana_card_number?.toUpperCase() === card) ? 'A customer with this Ghana Card is already registered at this branch. Search the customer list to open their record.' : '')
          }} /></label>
          <label className="block">Occupation<input className={field} required name="occupation" /></label>
          <label className="block">Address<input className={field} required name="address" /></label>
          <label className="block">Field officer<select className={field} name="officer"><option value="">Unassigned</option>
            {users.filter((user) => user.role === 'field_officer' && user.is_active).map((user) => <option key={user.id} value={user.id}>{user.full_name}</option>)}
          </select></label>
        </>}
        <div className="flex gap-2"><button className={action}>{busy ? 'Saving...' : 'Save'}</button>
          </div>
      </fieldset>
    </form></WorkspaceDialog>}
    {path.endsWith('/reports') ? <section className="space-y-3 rounded-xl border bg-white p-4">
      <h2 className="font-bold">Loan payments due</h2>
      {report ? <CollectionsReport report={report} /> : !error && <p>Loading report...</p>}
    </section> : showStaff ? <section className="space-y-3">
      <input type="search" aria-label="Find staff" placeholder="Search name, email, or role" className={field}
        value={staffSearch} onChange={(event) => setStaffSearch(event.target.value)} />
      <div className={tableSurface}><table className="w-full text-left text-sm">
        <thead className="bg-subtle text-text-muted"><tr><th className="p-3">Staff member</th><th className="p-3">Role</th><th className="p-3">Access</th><th className="p-3">Action</th></tr></thead>
        <tbody className="divide-y divide-border-hairline">
          {users.filter((user) => user.role !== 'customer' && `${user.full_name} ${user.identifier} ${user.role}`.toLowerCase().includes(staffSearch.trim().toLowerCase())).map((user) => <tr key={user.id}>
            <th scope="row" className="p-3 text-left font-semibold">{user.full_name}<span className="block text-xs font-normal text-text-muted">{user.identifier}</span></th>
            <td className="p-3">{user.role === 'staff' ? 'Teller' : user.role.replaceAll('_', ' ')}</td>
            <td className="p-3"><StatusBadge status={user.is_active ? 'active' : 'suspended'} label={!user.is_active ? 'Disabled' : user.credentials_configured === false ? 'Setup pending' : 'Enabled'} /></td>
            <td className="p-3">
              {user.credentials_configured === false && ['staff', 'manager', 'field_officer'].includes(user.role) && <button type="button" className="mr-2 font-semibold text-otus-800 underline" onClick={() => { setError(''); setSetup(user) }}>Set up sign-in</button>}
              {user.role !== 'admin' && <button disabled={busy} className="font-semibold text-otus-800 underline" type="button" onClick={() => { setError(''); setAccess(user) }}>{user.is_active ? 'Disable access' : 'Enable access'}</button>}</td>
          </tr>)}
        </tbody>
      </table></div>
    </section> : <>
      <section className="space-y-3">
        <input type="search" aria-label="Find customer" placeholder="Search by name or account" className={field} value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className={tableSurface}><table className="w-full text-left text-sm">
          <thead className="bg-subtle text-text-muted"><tr><th className="p-3">Customer</th><th className="p-3">Account number</th><th className="p-3">Identity status</th></tr></thead>
          <tbody className="divide-y divide-border-hairline">
            {people.filter((item) => `${item.full_name} ${item.account_number}`.toLowerCase().includes(query.trim().toLowerCase())).map((item) => <tr key={item.id}>
              <th scope="row" className="p-3 text-left"><button className="font-semibold text-otus-800 hover:underline" type="button" onClick={() => { setRecovery(''); setCustomer(item) }}>{item.full_name}</button></th>
              <td className="p-3 font-mono text-xs">{item.account_number}</td><td className="p-3"><StatusBadge status={item.kyc_status} /></td>
            </tr>)}
          </tbody>
        </table></div>
      </section>
      {customer && <WorkspaceDialog title={customer.full_name} busy={busy} confirmDiscard={!verify} onClose={() => { if (verify) setVerify(false); else setCustomer(undefined) }}><section className="space-y-3 rounded-xl border bg-white p-4">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <StatusBadge status={customer.kyc_status} />
        <p className="text-sm">{customer.sign_in_linked ? 'Sign-in account linked' : 'Sign-in setup pending'}</p>
        <form key={customer.id} hidden={verify} className="space-y-2" onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          void run(async () => {
            const result = await updateCustomer(customer.id, { phone: String(data.get('phone')), residential_address: String(data.get('address')), assigned_officer_id: String(data.get('officer')) || null })
            replace({ ...customer, ...result }); setCustomer(undefined); setNotice('Customer details saved.')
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
        <div hidden={verify} className={verify ? 'hidden' : 'flex flex-wrap gap-3'}>
          <Link className="font-semibold text-[#075B38] underline" to={`/admin/assignments?customer=${encodeURIComponent(customer.id)}`}>Assign loan product</Link>
          {customer.kyc_status !== 'verified_manual' && <button type="button" disabled={busy} className="font-semibold text-[#075B38] underline" onClick={() => { setError(''); setVerify(true) }}>Confirm identity checked</button>}
        </div>
        {!verify && !customer.sign_in_linked && ['verified', 'verified_manual'].includes(customer.kyc_status) && <details className="space-y-2 rounded-lg border p-3">
          <summary className="cursor-pointer font-semibold">Set up customer sign-in</summary>
          <p className="text-sm">The customer will sign in with their registered phone number.</p>
          <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault()
            const password = String(new FormData(event.currentTarget).get('password') ?? '')
            void run(async () => replace(await setupCustomerCredentials(customer.id, password)))
          }}>
            <label className="block">Initial password<input className={field} type="password" required name="password" autoComplete="new-password"
              minLength={12} maxLength={128} disabled={busy} /></label>
            <button className={primaryAction} disabled={busy}>{busy ? 'Saving...' : 'Create sign-in'}</button>
          </form>
        </details>}
        {!verify && customer.sign_in_linked && ['verified', 'verified_manual'].includes(customer.kyc_status) && <details className="space-y-2 rounded-lg border p-3">
          <summary className="cursor-pointer font-semibold">Help customer recover access</summary>
          <p className="text-sm">Check the identity of the person requesting access before sharing a code. The code expires after 15 minutes.</p>
          <button type="button" className={primaryAction} disabled={busy} onClick={() => void run(async () => {
            setRecovery((await issueCustomerRecovery(customer.id)).code)
          })}>{recovery ? 'Replace recovery code' : 'Issue recovery code'}</button>
          {recovery && <p role="status" className="break-all font-mono">{recovery}</p>}
        </details>}
        {verify && <section className="space-y-3" aria-label="Confirm identity check">
          <p>Record that you checked the identity of <strong>{customer.full_name}</strong> at the branch.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus className="rounded-lg border px-3 py-2 text-sm" disabled={busy} onClick={() => setVerify(false)}>Back</button>
            <button type="button" className={action} disabled={busy} onClick={() => void run(async () => {
              const result = await updateCustomerKYC(customer.id, 'verified_manual', 'Identity checked at the branch')
              replace({ ...customer, kyc_status: result.kyc_status })
              setVerify(false)
            })}>{busy ? 'Saving...' : 'Record verification'}</button>
          </div>
        </section>}
      </section></WorkspaceDialog>}
    </>}
    {setup && <WorkspaceDialog title={'Set up sign-in for ' + setup.full_name} busy={busy} confirmDiscard onClose={() => setSetup(undefined)}>
      <form className="space-y-3 p-5" onSubmit={(event) => {
        event.preventDefault()
        const password = String(new FormData(event.currentTarget).get('password') ?? '')
        void run(async () => {
          const saved = await setupStaffCredentials(setup.id, password)
          setUsers((items) => items.map((item) => item.id === saved.id ? saved : item))
          setSetup(undefined)
        })
      }}>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <label className="block">Initial password<input className={field} required name="password" type="password"
          minLength={12} maxLength={128} autoComplete="new-password" disabled={busy} /></label>
        <button className={primaryAction} disabled={busy}>{busy ? 'Saving...' : 'Set up sign-in'}</button>
      </form>
    </WorkspaceDialog>}
    {access && <ConfirmAction title={access.is_active ? 'Disable staff access' : 'Enable staff access'} label={access.is_active ? 'Disable access' : 'Enable access'}
      busy={busy} error={error} onClose={() => setAccess(undefined)} onConfirm={() => void run(async () => {
        const saved = await toggleUserActive(access.id)
        setUsers((items) => items.map((item) => item.id === access.id ? { ...item, is_active: saved.is_active } : item))
        setAccess(undefined)
      })}><p>Change access for <strong>{access.full_name}</strong>.</p></ConfirmAction>}
  </main>
}
