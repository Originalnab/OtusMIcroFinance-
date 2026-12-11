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
  const [saved, setSaved] = useState(false)
  return <form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={async (event) => {
    event.preventDefault()
    setSaving(true); setError(''); setSaved(false)
    try { await updateCustomer(customer.id, { phone, residential_address: address }); setSaved(true) }
    catch (failure) { setError((failure as Error).message) }
    finally { setSaving(false) }
  }}>
    <h2 className="font-bold">Contact details</h2>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {saved && <p role="status" className="text-sm text-[#075B38]">Contact details saved.</p>}
    <label className="block">Phone<input className="block w-full rounded-lg border p-2" type="tel" required value={phone} disabled={saving} onChange={(event) => { setPhone(event.target.value); setSaved(false) }} /></label>
    <label className="block">Address<input className="block w-full rounded-lg border p-2" value={address} disabled={saving} onChange={(event) => { setAddress(event.target.value); setSaved(false) }} /></label>
    <button disabled={saving} className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-semibold text-white">{saving ? 'Saving...' : 'Save contact details'}</button>
  </form>
}

export function CustomerProfile() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <h1 className="text-2xl font-bold">My profile</h1>
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <>
      <div className="space-y-2 rounded-xl border bg-white p-4">
        <p className="font-bold">{records.customer.full_name}</p><p>{records.customer.account_number}</p>
        <StatusBadge status={records.customer.kyc_status} />
        <Link className="ml-2 text-sm font-semibold text-[#075B38] underline" to="/customer/kyc">Identity verification</Link>
      </div>
      <ContactDetails customer={records.customer} key={records.customer.id} />
    </>}
  </main>
}
