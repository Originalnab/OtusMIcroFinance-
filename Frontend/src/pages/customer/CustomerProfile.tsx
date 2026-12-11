import { WorkspaceHeader, WorkspaceDialog, secondaryAction } from '../../components/common/Workspace'
import { useToast } from '../../context/ToastContext'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { updateCustomer, type CustomerData } from '../../services/api'
import { StatusBadge } from '../../components/common/StatusBadge'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

function ContactDetails({ customer }: { customer: CustomerData }) {
  const [phone, setPhone] = useState(customer.phone)
  const [address, setAddress] = useState(customer.residential_address ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [contact, setContact] = useState({ phone, address })
  const toast = useToast()
  return <><section className="space-y-2 rounded-xl border bg-white p-4">
    <h2 className="font-semibold">Contact details</h2>
    <p>Phone: {contact.phone}</p><p>Address: {contact.address || 'No address on file'}</p>
    <button type="button" className={secondaryAction} onClick={() => { setError(''); setEditing(true) }}>Edit contact details</button>
  </section>
  {editing && <WorkspaceDialog title="Edit contact details" busy={saving} confirmDiscard onClose={() => { setPhone(contact.phone); setAddress(contact.address); setEditing(false) }}><form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={async (event) => {
    event.preventDefault()
    setSaving(true); setError('')
    try { await updateCustomer(customer.id, { phone, residential_address: address }); setContact({ phone, address }); setEditing(false); toast.success('Contact details saved') }
    catch (failure) { setError((failure as Error).message) }
    finally { setSaving(false) }
  }}>
    <h2 className="font-bold">Contact details</h2>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <label className="block">Phone<input className="block w-full rounded-lg border p-2" type="tel" required value={phone} disabled={saving} onChange={(event) => { setPhone(event.target.value) }} /></label>
    <label className="block">Address<input className="block w-full rounded-lg border p-2" value={address} disabled={saving} onChange={(event) => { setAddress(event.target.value) }} /></label>
    <button disabled={saving} className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-semibold text-white">{saving ? 'Saving...' : 'Save contact details'}</button>
  </form></WorkspaceDialog>}</>
}

export function CustomerProfile() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <WorkspaceHeader title="My profile" caption="Review your account and keep your contact details current." />
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      <div className="space-y-2 rounded-xl border bg-white p-4">
        <p className="font-bold">{records.customer.full_name}</p><p>{records.customer.account_number}</p>
        <StatusBadge status={records.customer.kyc_status} />
        <Link className="ml-2 text-sm font-semibold text-[#075B38] underline" to="/customer/kyc">Identity verification</Link>
      </div>
      <p className="text-sm text-text-muted">For help changing your sign-in details, contact the branch through <Link className="font-semibold underline" to="/account-recovery">account recovery</Link>.</p>
      <ContactDetails customer={records.customer} key={records.customer.id} />
    </>}
  </main>
}
