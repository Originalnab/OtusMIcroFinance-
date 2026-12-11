import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { fetchAuditEvents, fetchGovernanceStats, fetchUsers, type AuditEventData, type UserData } from '../../services/api'
import { formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'

const accessSummary = [
  ['Customer', 'View own accounts, review offers, and apply for loans'],
  ['Teller', 'Look up branch customers, take deposits, and submit loan applications'],
  ['Field officer', 'View assigned customers and record field receipts'],
  ['Manager', 'Review loans, record disbursement, and confirm cash handovers'],
  ['Admin', 'Manage branch customers, staff, products, and assignments'],
  ['Super Admin', 'View institution activity and audit history'],
]

export function SuperAdminPages() {
  const path = useLocation().pathname
  const [data, setData] = useState<{ users: UserData[]; audit: AuditEventData[]; stats: Awaited<ReturnType<typeof fetchGovernanceStats>> }>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    Promise.all([fetchUsers(), fetchAuditEvents(), fetchGovernanceStats()])
      .then(([users, audit, stats]) => { if (active) { setData({ users, audit, stats }); setError('') } })
      .catch((failure: Error) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [revision])
  const heading = path.endsWith('/audit') ? 'Audit history' : path.endsWith('/roles') ? 'Roles and access' : path.endsWith('/settings') ? 'Institution settings' : path.endsWith('/privileged-users') ? 'Staff access' : 'Institution overview'
  return <main className="space-y-4">
    <header className="flex items-center justify-between"><h1 className="text-2xl font-bold">{heading}</h1>
      <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setRevision((value) => value + 1)}>Refresh</button></header>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {path.endsWith('/roles') || path.endsWith('/settings') ? <section className="space-y-2 rounded-xl border bg-white p-4">
      {path.endsWith('/roles') ? accessSummary.map(([name, access]) => <p className="border-b py-2 text-sm" key={name}><strong>{name}</strong> | {access}</p>)
        : <p>Institution rules are managed in server configuration.</p>}
    </section> : !data ? !error && <p>Loading institution records...</p> : <section className="space-y-3 rounded-xl border bg-white p-4">
      {path.endsWith('/audit') ? <>
        {!data.audit.length && <p>No audit entries yet.</p>}
        {data.audit.slice(0, 100).map((item) => <article className="border-b py-2 text-sm" key={item.id}>
          <strong>{item.action.replaceAll('_', ' ')}</strong> | {item.actor_name} | {formatDate(item.timestamp, true)}
          <p>{item.details}</p><p className="text-xs text-[#526458]">Reference {item.correlation_id}</p>
        </article>)}
      </> : path.endsWith('/privileged-users') ? data.users.filter((user) => user.role !== 'customer').map((user) => <p className="flex flex-wrap items-center gap-2 border-b py-2 text-sm" key={user.id}>
        <strong>{user.full_name}</strong> | {user.identifier} | {user.role.replaceAll('_', ' ')}
        <StatusBadge status={user.is_active ? 'active' : 'suspended'} label={user.is_active ? 'Enabled' : 'Disabled'} />
      </p>) : <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt>Customers</dt><dd className="font-bold">{data.stats.active_clients}</dd></div>
        <div><dt>Open loans</dt><dd className="font-bold">{data.stats.active_loans}</dd></div>
        <div><dt>Recorded receipts</dt><dd className="font-bold">{data.stats.total_collections}</dd></div>
        <div><dt>Audit entries</dt><dd className="font-bold">{data.stats.audit_events_count}</dd></div>
      </dl>}
    </section>}
  </main>
}
