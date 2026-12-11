import { WorkspaceHeader, WorkspaceDialog, formControl, secondaryAction, tableSurface } from '../../components/common/Workspace'
import { PageHero } from '../../components/common/PageHero'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { fetchAuditEvents, fetchGovernanceStats, fetchPermissions, fetchUsers, type AuditEventData, type UserData } from '../../services/api'
import { formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'

const roleColumns = [
  ['customer', 'Customer'], ['staff', 'Teller'], ['field_officer', 'Field Officer'],
  ['manager', 'Manager'], ['admin', 'Admin'], ['super_admin', 'Super Admin'],
]

export function SuperAdminPages() {
  const path = useLocation().pathname
  const [data, setData] = useState<{ users: UserData[]; audit: AuditEventData[]; stats: Awaited<ReturnType<typeof fetchGovernanceStats>> }>()
  const [error, setError] = useState('')
  const [permissions, setPermissions] = useState<Awaited<ReturnType<typeof fetchPermissions>>>()
  const [permissionError, setPermissionError] = useState('')
  const [revision, setRevision] = useState(0)
  const [staffRole, setStaffRole] = useState('')
  const [staffStatus, setStaffStatus] = useState('')
  const [search, setSearch] = useState('')
  const [eventDetail, setEventDetail] = useState<AuditEventData>()
  const [staffDetail, setStaffDetail] = useState<UserData>()
  const [target, setTarget] = useState('')
  const [auditDate, setAuditDate] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([fetchUsers(), fetchAuditEvents(), fetchGovernanceStats()])
      .then(([users, audit, stats]) => { if (active) { setData({ users, audit, stats }); setError('') } })
      .catch((failure: Error) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [revision])
  useEffect(() => {
    if (!path.endsWith('/roles')) return
    let active = true
    setPermissionError('')
    fetchPermissions().then((rows) => { if (active) setPermissions(rows) })
      .catch((failure: Error) => { if (active) setPermissionError(failure.message) })
    return () => { active = false }
  }, [path, revision])
  const heading = path.endsWith('/audit') ? 'Audit history' : path.endsWith('/roles') ? 'Roles and access' : path.endsWith('/settings') ? 'Institution settings' : path.endsWith('/privileged-users') ? 'Staff access' : 'Institution overview'
  useEffect(() => { setSearch(''); setAuditDate(''); setTarget(''); setStaffRole(''); setStaffStatus('') }, [path])
  const query = search.trim().toLowerCase()
  const filteredAudit = data?.audit.filter((item) => (!target || item.target_id === target) && (!auditDate || item.timestamp.slice(0, 10) === auditDate) &&
    `${item.actor_name} ${item.action.replaceAll('_', ' ')} ${item.correlation_id} ${item.target_entity} ${item.target_id} ${item.details}`.toLowerCase().includes(query)) ?? []
  const filteredStaff = data?.users.filter((user) => user.role !== 'customer' && (!staffRole || user.role === staffRole) &&
    (!staffStatus || user.is_active === (staffStatus === 'enabled')) &&
    `${user.full_name} ${user.identifier} ${user.role.replaceAll('_', ' ')}`.toLowerCase().includes(query)) ?? []
  return <main className="space-y-4">
    {path.endsWith('/dashboard') ? <PageHero image="10-governance" title={heading} caption="Review institution activity and audit records." /> :
      <WorkspaceHeader title={heading} caption={path.endsWith('/audit') ? 'Filter recorded changes by actor, action, or date.' : path.endsWith('/roles') ? 'See what each role can access.' : path.endsWith('/settings') ? 'Review how institution settings are managed.' : 'Review staff accounts and access status.'}>
        <button type="button" className={secondaryAction} onClick={() => setRevision((value) => value + 1)}>Refresh</button>
      </WorkspaceHeader>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {path.endsWith('/roles') || path.endsWith('/settings') ? <section className="space-y-2 rounded-xl border bg-white p-4">
      {path.endsWith('/roles') ? (permissionError ? <p role="alert" className="text-red-700">{permissionError}</p> : !permissions ? <p>Loading permissions...</p> :
        <div className={tableSurface}><table className="w-full min-w-[46rem] text-sm">
          <thead><tr><th className="p-3 text-left">Action</th>{roleColumns.map(([role, label]) => <th key={role} className="p-3">{label}</th>)}</tr></thead>
          <tbody className="divide-y">{permissions.map((row) => <tr key={row.action}>
            <th scope="row" className="p-3 text-left font-medium">{row.action}</th>
            {roleColumns.map(([role]) => <td key={role} className="p-3 text-center">{row.roles.includes(role) ? 'Allowed' : 'Restricted'}</td>)}
          </tr>)}</tbody>
        </table></div>)
        : <p>Institution rules are managed in server configuration.</p>}
    </section> : !data ? !error && <p>Loading institution records...</p> : <section className="space-y-3 rounded-xl border bg-white p-4">
      {path.endsWith('/audit') ? <>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Search audit history<input className={formControl} type="search" value={search}
            placeholder="Actor, action, reference, or details" onChange={(event) => setSearch(event.target.value)} /></label>
          <label className="text-sm font-medium">Date<input className={formControl} type="date" value={auditDate}
            onChange={(event) => setAuditDate(event.target.value)} /></label>
        </div>
        {target && <button type="button" className={secondaryAction} onClick={() => setTarget('')}>Clear related-record filter</button>}
        <div className={tableSurface}><table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="bg-subtle"><tr><th className="p-3">Date and time</th><th className="p-3">Actor</th><th className="p-3">Action</th></tr></thead>
          <tbody className="divide-y divide-border-hairline">
            {filteredAudit.slice(0, 100).map((item) => <tr key={item.id}>
              <td className="whitespace-nowrap p-3 tabular-nums">{formatDate(item.timestamp, true)}</td>
              <td className="p-3">{item.actor_name}</td><td className="p-3"><button type="button" className="font-medium text-otus-800 underline" onClick={() => setEventDetail(item)}>{item.action.replaceAll('_', ' ').toLowerCase()}</button></td>
            </tr>)}
          </tbody></table>
          {!filteredAudit.length && <p className="p-4 text-sm">No entries match the selected filters.</p>}
        </div>
        {filteredAudit.length > 100 && <p className="text-sm text-text-muted">Showing the latest 100 matches. Narrow the search to find older entries.</p>}
      </> : path.endsWith('/privileged-users') ? <>
        <label className="text-sm font-medium">Find staff<input className={formControl} type="search" placeholder="Name, email, or role"
          value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <label>Role<select className={formControl} value={staffRole} onChange={(event) => setStaffRole(event.target.value)}>
            <option value="">All roles</option><option value="staff">Teller</option><option value="field_officer">Field Officer</option><option value="manager">Manager</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option>
          </select></label>
          <label>Access<select className={formControl} value={staffStatus} onChange={(event) => setStaffStatus(event.target.value)}>
            <option value="">All statuses</option><option value="enabled">Enabled</option><option value="disabled">Disabled</option>
          </select></label>
        </div>
        <div className={tableSurface}><table className="w-full text-left text-sm">
          <thead className="bg-subtle"><tr><th className="p-3">Staff member</th><th className="p-3">Role</th><th className="p-3">Access</th></tr></thead>
          <tbody className="divide-y divide-border-hairline">{filteredStaff.map((user) => <tr key={user.id}>
            <th scope="row" className="p-3 text-left font-semibold"><button type="button" className="text-otus-800 underline" onClick={() => setStaffDetail(user)}>{user.full_name}</button><span className="block text-xs font-normal text-text-muted">{user.identifier}</span></th>
            <td className="p-3">{user.role === 'staff' ? 'Teller' : user.role.replaceAll('_', ' ')}</td>
            <td className="p-3"><StatusBadge status={user.is_active ? 'active' : 'suspended'} label={user.is_active ? 'Enabled' : 'Disabled'} /></td>
          </tr>)}</tbody>
        </table>{!filteredStaff.length && <p className="p-4 text-sm">No staff match the search.</p>}</div>
      </> : <>
      {data.stats.as_of && <p className="text-sm text-text-muted">Institution totals as of {data.stats.as_of}</p>}
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt>Customers</dt><dd className="font-bold">{data.stats.active_clients}</dd></div>
        <div><dt>Open loans</dt><dd className="font-bold">{data.stats.active_loans}</dd></div>
        <div><dt>Recorded receipts</dt><dd className="font-bold">{data.stats.total_collections}</dd></div>
        <div><dt>Audit entries</dt><dd className="font-bold">{data.stats.audit_events_count}</dd></div>
      </dl>
      {!!data.stats.branches?.length && <details className="space-y-2 rounded-lg border p-3">
        <summary className="cursor-pointer font-semibold">View totals by branch</summary>
        <ul className="divide-y">{data.stats.branches.map((branch) => <li key={branch.id} className="space-y-1 py-2 text-sm">
          <strong>{branch.name}</strong><p>{branch.customers} customers / {branch.open_loans} open loans / {branch.receipts} receipts</p>
        </li>)}</ul>
      </details>}
      </>}
    </section>}
    {eventDetail && <WorkspaceDialog title="Audit entry" onClose={() => setEventDetail(undefined)}>
      <dl className="grid grid-cols-[auto_1fr] gap-3 break-words p-5 text-sm">
        <dt>Action</dt><dd>{eventDetail.action.replaceAll('_', ' ').toLowerCase()}</dd>
        <dt>Actor</dt><dd>{eventDetail.actor_name}</dd>
        <dt>Recorded</dt><dd>{formatDate(eventDetail.timestamp, true)}</dd>
        <dt>Details</dt><dd>{eventDetail.details}</dd>
        <dt>Reference</dt><dd className="font-mono">{eventDetail.correlation_id}</dd>
        {eventDetail.target_id && <><dt>Record</dt><dd>{eventDetail.target_entity} / {eventDetail.target_id}</dd>
          <dd className="col-span-2"><button type="button" className={secondaryAction} onClick={() => {
            setSearch(''); setAuditDate(''); setTarget(eventDetail.target_id); setEventDetail(undefined)
          }}>Show related events</button></dd></>}
      </dl>
    </WorkspaceDialog>}
    {staffDetail && <WorkspaceDialog title={staffDetail.full_name} onClose={() => setStaffDetail(undefined)}>
      <dl className="grid grid-cols-[auto_1fr] gap-3 break-words p-5 text-sm">
        <dt>Sign-in email</dt><dd>{staffDetail.identifier}</dd>
        <dt>Role</dt><dd>{staffDetail.role === 'staff' ? 'Teller' : staffDetail.role.replaceAll('_', ' ')}</dd>
        <dt>Access</dt><dd><StatusBadge status={staffDetail.is_active ? 'active' : 'suspended'} label={staffDetail.is_active ? 'Enabled' : 'Disabled'} /></dd>
      </dl>
    </WorkspaceDialog>}
  </main>
}
