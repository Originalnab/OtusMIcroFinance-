import { WorkspaceHeader } from '../../components/common/Workspace'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/common/StatusBadge'
import { CustomerRecordsPending, useCustomerRecords } from './customerRecords'

export function CustomerKYC() {
  const { records, error, reload } = useCustomerRecords()
  return <main className="space-y-4">
    <WorkspaceHeader title="Identity verification" caption="Check your identity status and see what to bring to the branch." />
    {!records ? <CustomerRecordsPending error={error} reload={reload} /> : <section className="space-y-3 rounded-xl border bg-white p-4">
      <StatusBadge status={records.customer.kyc_status} label={records.customer.kyc_status === 'verified_manual' ? 'Verified by the branch' : undefined} />
      <p className="text-sm">{records.customer.kyc_status.startsWith('verified') ? 'Your identity has been verified.' : 'Bring your Ghana Card to the branch so staff can verify your identity.'}</p>
      <Link to="/customer/profile" className="text-sm font-semibold text-[#075B38] underline">View contact details</Link>
    </section>}
  </main>
}
