import { useState } from 'react'
import { type LoanCollectionsReport } from '../../services/api'
import { formatCurrency, formatDate } from '../../services/formatters'
import { formControl, secondaryAction, tableSurface } from './Workspace'

export function CollectionsReport({ report }: { report: LoanCollectionsReport }) {
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const rows = report.installments.filter((row) =>
    (filter !== 'today' || row.due_date === report.as_of) &&
    (filter !== 'overdue' || row.days_overdue > 0) &&
    (filter !== 'upcoming' || row.due_date > report.as_of) &&
    (row.customer_name + ' ' + row.loan_number).toLowerCase().includes(search.trim().toLowerCase()))
  const download = () => {
    const fields = [['Loan', 'Customer', 'Due date', 'Days overdue', 'Amount due (GHS)'],
      ...rows.map((row) => [row.loan_number, row.customer_name, row.due_date, row.days_overdue, row.amount_due])]
    const csv = fields.map((row) => row.map(encodeCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'otus-branch-collections-' + report.as_of + '.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="space-y-4">
    <p className="text-sm text-text-muted">Branch totals as of {formatDate(report.as_of)}</p>
    <dl className="grid grid-cols-2 gap-3 rounded-xl sm:grid-cols-3 bg-subtle p-3 text-sm">
      <div><dt>Due today</dt><dd className="font-semibold">{formatCurrency(report.due_today)}</dd></div>
      <div><dt>Overdue</dt><dd className="font-semibold">{formatCurrency(report.overdue)}</dd></div>
      {report.through && <div><dt>Upcoming through {formatDate(report.through)}</dt><dd className="font-semibold">{formatCurrency(report.upcoming)}</dd></div>}
    </dl>
    {report.loans_without_schedule > 0 && <p className="text-sm">{report.loans_without_schedule} open loans have no dated schedule.</p>}
    <div className="grid gap-3 sm:grid-cols-2 text-sm">
      <label>Find a payment<input className={formControl} type="search" placeholder="Customer or loan number" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <label>Payment status<select className={formControl} value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="">All payments in this report</option><option value="today">Due today</option><option value="overdue">Overdue</option>{report.through && <option value="upcoming">Upcoming</option>}
      </select></label>
    </div>
    {rows.length > 0 && <button type="button" className={secondaryAction} onClick={download}>Download filtered report</button>}
    {rows.length ? <div className={tableSurface}><table className="w-full text-left text-sm">
      <thead className="bg-subtle"><tr><th className="p-2">Loan</th><th className="p-2">Customer</th><th className="p-2">Due date</th><th className="p-2">Days overdue</th><th className="p-2 text-right">Amount due</th></tr></thead>
      <tbody className="divide-y">{rows.map((row) => <tr key={row.loan_id + row.due_date}>
        <th scope="row" className="p-2 font-medium">{row.loan_number}</th><td className="p-2">{row.customer_name}</td><td className="p-2 whitespace-nowrap">{formatDate(row.due_date)}</td>
        <td className="p-2">{row.days_overdue}</td><td className="p-2 text-right whitespace-nowrap">{formatCurrency(row.amount_due)}</td>
      </tr>)}</tbody>
    </table></div> : <p role="status" className="text-sm">No payments match these filters.</p>}
  </div>
}

function encodeCell(value: string | number) {
  const text = String(value)
  const safe = typeof value === 'string' && (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}
