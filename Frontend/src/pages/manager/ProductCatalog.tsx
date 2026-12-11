import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/common/StatusBadge'
import { formControl, primaryAction, secondaryAction, tableSurface, WorkspaceDialog } from '../../components/common/Workspace'
import { LoanQuoteSummary } from '../../components/common/LoanQuoteSummary'
import { scheduleLoanRate, fetchProductHistory, previewLoanProduct, type AuditEventData, repaymentFrequencyLabel, type FinancialProductData, type LoanQuote } from '../../services/api'
import { formatCurrency, formatDate } from '../../services/formatters'

const typeLabels = { savings: 'Savings', individual_loan: 'Individual loan', group_loan: 'Group loan' }
const statuses = { active: 'Active', draft: 'Draft', inactive: 'Disabled', archived: 'Archived' }

function productType(product: FinancialProductData) {
  return product.category === 'savings' ? 'savings' : product.is_group_loan ? 'group_loan' : product.category
}

function termLabel(product: FinancialProductData) {
  if (product.category === 'savings') return `${product.cycle_days ?? 31}-day cycle`
  const terms = product.repayment_options?.map((item) => item.term_months).sort((a, b) => a - b)
  if (terms?.length) return `${terms.join(', ')} months`
  return product.min_tenure_months === product.max_tenure_months
    ? `${product.min_tenure_months} months`
    : `${product.min_tenure_months} to ${product.max_tenure_months} months`
}

function range(min: number, max: number) {
  return min === max ? formatCurrency(min) : `${formatCurrency(min)} to ${formatCurrency(max)}`
}

function ProductStatus({ product }: { product: FinancialProductData }) {
  return <StatusBadge status={product.status === 'inactive' ? 'disabled' : product.status} label={statuses[product.status]} />
}

export function ProductCatalog({ products, loading, error, changingId, actionError, onClearError, role, onReload, onNew, onEdit, onToggle, onDelete }: {
  products: FinancialProductData[]
  loading: boolean
  error: string
  changingId: string | null
  actionError: string
  onClearError: () => void
  role: 'manager' | 'admin'
  onReload: () => void
  onNew: () => void
  onEdit: (product: FinancialProductData) => void
  onToggle: (product: FinancialProductData) => Promise<boolean | undefined>
  onDelete: (product: FinancialProductData) => void
}) {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [detailId, setDetailId] = useState('')
  const [confirmation, setConfirmation] = useState<'delete' | 'status' | null>(null)
  const selected = products.find((product) => product.id === detailId)
  const query = search.trim().toLowerCase()
  const filtered = products.filter((product) =>
    (!query || `${product.name} ${product.code}`.toLowerCase().includes(query)) &&
    (!type || productType(product) === type) && (!status || product.status === status))
  const assignmentLink = (product: FinancialProductData) => `/${role}/assignments?product=${encodeURIComponent(product.id)}`

  return <section aria-label="Product catalog" className="space-y-3">
    <div className="grid items-end gap-3 sm:grid-cols-[minmax(12rem,1fr)_minmax(8rem,12rem)_minmax(8rem,12rem)_auto]">
      <label className="space-y-1 text-sm font-medium">Search products
        <input type="search" className={formControl} placeholder="Name or product code" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <label className="space-y-1 text-sm font-medium">Type
        <select className={formControl} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">All types</option>
          {Object.entries(typeLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-sm font-medium">Status
        <select className={formControl} value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <button type="button" className={primaryAction} onClick={onNew}>New product</button>
    </div>
    {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <span>{error}</span><button type="button" className={secondaryAction} onClick={onReload}>Try again</button>
    </div>}
    {!loading && !error && <p className="text-sm text-text-muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'product' : 'products'}</p>}
    {loading ? <p role="status" className="rounded-xl border bg-white p-4 text-sm">Loading products...</p> : filtered.length ? <>
      <div className={`${tableSurface} hidden md:block`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border-hairline bg-subtle text-text-muted"><tr>
            <th scope="col" className="px-4 py-3 font-semibold">Product</th><th scope="col" className="px-3 py-3 font-semibold">Type</th>
            <th scope="col" className="px-3 py-3 text-right font-semibold">Amount range</th>
            <th scope="col" className="px-3 py-3 font-semibold">Term</th><th scope="col" className="px-3 py-3 font-semibold">Status</th>
            <th scope="col" className="px-3 py-3"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody className="divide-y divide-border-hairline">
            {filtered.map((product) => <tr key={product.id} className="hover:bg-canvas">
              <th scope="row" className="px-4 py-3 font-medium">
                <button type="button" className="text-left font-semibold text-otus-800 hover:underline" onClick={() => { setDetailId(product.id); setConfirmation(null); onClearError() }}>{product.name}</button>
                <span className="mt-0.5 block font-mono text-xs text-text-muted">{product.code}</span>
              </th>
              <td className="px-3 py-3">{typeLabels[productType(product)]}</td>
              <td className="px-3 py-3 text-right tabular-nums">{range(product.min_amount, product.max_amount)}</td>
              <td className="px-3 py-3">{termLabel(product)}</td>
              <td className="px-3 py-3"><ProductStatus product={product} /></td>
              <td className="px-3 py-3 text-right">{product.category !== 'savings' && product.status === 'active' &&
                <Link className="font-semibold text-otus-800 underline-offset-2 hover:underline" to={assignmentLink(product)}>Assign<span className="sr-only"> {product.name}</span></Link>}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-border-hairline rounded-xl border border-border-hairline bg-white md:hidden">
        {filtered.map((product) => <li key={product.id} className="space-y-2 p-4 text-sm">
          <div className="flex items-start justify-between gap-2">
            <button type="button" className="text-left font-semibold text-otus-800 underline-offset-2 hover:underline"
              onClick={() => { setDetailId(product.id); setConfirmation(null); onClearError() }}>{product.name}</button>
            <ProductStatus product={product} />
          </div>
          <p className="text-text-muted">{typeLabels[productType(product)]} <span className="font-mono text-xs">{product.code}</span></p>
          <p className="tabular-nums">{range(product.min_amount, product.max_amount)} · {termLabel(product)}</p>
          {product.category !== 'savings' && product.status === 'active' &&
            <Link className="inline-block py-2 font-semibold text-otus-800 underline" to={assignmentLink(product)}>Assign product</Link>}
        </li>)}
      </ul>
    </> : !error && <div className="rounded-xl border border-border-hairline bg-white p-6 text-sm">
      <p className="font-semibold">{products.length ? 'No products match these filters.' : 'No products yet.'}</p>
      {products.length ? <button type="button" className="mt-2 font-semibold text-otus-800 underline" onClick={() => { setSearch(''); setType(''); setStatus('') }}>Clear filters</button>
        : <p className="mt-1 text-text-muted">Use New product to add a product draft.</p>}
    </div>}
    {selected && <WorkspaceDialog title={selected.name} onClose={() => setDetailId('')} busy={!!changingId}>
      <div className="space-y-4 p-5 text-sm">
        {actionError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{actionError}</p>}
        <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-text-muted">{selected.code}</span><ProductStatus product={selected} /></div>
        {selected.description && <p>{selected.description}</p>}
        <dl className="grid grid-cols-2 gap-4 border-y border-border-hairline py-4">
          <div><dt className="text-text-muted">Type</dt><dd className="font-medium">{typeLabels[productType(selected)]}</dd></div>
          <div><dt className="text-text-muted">Amount range</dt><dd className="font-medium tabular-nums">{range(selected.min_amount, selected.max_amount)}</dd></div>
          <div><dt className="text-text-muted">{selected.category === 'savings' ? 'Savings cycle' : 'Repayment term'}</dt><dd className="font-medium">{termLabel(selected)}</dd></div>
          <div><dt className="text-text-muted">Interest</dt><dd className="font-medium">{selected.interest_calc_method === 'fixed' ? formatCurrency(selected.fixed_interest_amount ?? 0) : `${selected.interest_rate}% ${selected.category === 'savings' ? 'yearly' : 'monthly'}`}</dd></div>
          {selected.category !== 'savings' && <>
            <div><dt className="text-text-muted">Default payment frequency</dt><dd className="font-medium">{repaymentFrequencyLabel(selected.repayment_frequency)}</dd></div>
            <div><dt className="text-text-muted">Processing fee</dt><dd className="font-medium">{selected.processing_fee_pct}%</dd></div>
          </>}
        </dl>
        {!!selected.repayment_options?.length && <details>
          <summary className="cursor-pointer font-semibold">Repayment options</summary>
          <ul className="mt-2 divide-y divide-border-hairline">{selected.repayment_options.map((option) =>
            <li className="py-2" key={option.term_months}>{option.term_months} months, {repaymentFrequencyLabel(option.repayment_frequency || selected.repayment_frequency)}
              {option.interest_rate != null && `, ${option.interest_rate}% monthly`}
              {option.fixed_interest_amount != null && `, ${formatCurrency(option.fixed_interest_amount)} fixed interest`}</li>
          )}</ul>
        </details>}
        {selected.category !== 'savings' && <ProductPreview key={selected.id} product={selected} />}
        {selected.category !== 'savings' && selected.interest_calc_method !== 'fixed' && selected.status !== 'archived' &&
          <ScheduleRate key={selected.id} product={selected} />}
        <ProductHistory key={selected.id} productId={selected.id} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryAction} disabled={!!changingId} onClick={() => { setDetailId(''); onEdit(selected) }}>Edit product</button>
          {selected.status !== 'archived' && <button type="button" disabled={!!changingId}
            className={selected.status === 'draft' ? primaryAction : secondaryAction} onClick={() => setConfirmation('status')}>
            {selected.status === 'draft' ? 'Publish' : selected.status === 'active' ? 'Disable product' : 'Enable product'}
          </button>}
          {selected.category !== 'savings' && selected.status === 'active' && <Link className={primaryAction} to={assignmentLink(selected)}>Assign product</Link>}
          {selected.status !== 'active' && <button type="button" className="px-2 text-sm font-semibold text-red-700 underline" onClick={() => setConfirmation('delete')}>Delete product</button>}
        </div>
        {confirmation === 'status' && <div className="space-y-3 rounded-lg border bg-subtle p-3">
          <p>{selected.status === 'draft' ? 'Publish' : selected.status === 'active' ? 'Disable' : 'Enable'} {selected.name}?</p>
          <div className="flex gap-2">
            <button type="button" className={secondaryAction} disabled={!!changingId} onClick={() => setConfirmation(null)}>Cancel</button>
            <button type="button" className={primaryAction} disabled={!!changingId} onClick={async () => { if (await onToggle(selected)) setConfirmation(null) }}>Confirm</button>
          </div>
        </div>}
        {confirmation === 'delete' && <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <p>Delete {selected.name} from the catalog?</p>
          <div className="flex gap-3">
            <button type="button" className="font-semibold text-red-800 underline" disabled={!!changingId} onClick={() => onDelete(selected)}>Confirm deletion</button>
            <button type="button" className="underline" onClick={() => setConfirmation(null)}>Cancel</button>
          </div>
        </div>}
      </div>
    </WorkspaceDialog>}
  </section>
}

function ProductPreview({ product }: { product: FinancialProductData }) {
  const options = product.repayment_options?.map((option) => option.term_months) ??
    Array.from({ length: product.max_tenure_months - product.min_tenure_months + 1 }, (_, index) => product.min_tenure_months + index)
  const [amount, setAmount] = useState(String(product.min_amount))
  const [months, setMonths] = useState(options[0] ?? product.min_tenure_months)
  const [quote, setQuote] = useState<LoanQuote>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return <details className="space-y-3 rounded-lg border p-3">
    <summary className="cursor-pointer font-semibold">Preview a sample loan</summary>
    <form className="space-y-3" onSubmit={async (event) => {
      event.preventDefault()
      setBusy(true)
      setError('')
      setQuote(undefined)
      try { setQuote(await previewLoanProduct(product.id, Number(amount), months)) }
      catch (failure) { setError((failure as Error).message) }
      finally { setBusy(false) }
    }}>
      <fieldset className="grid gap-2 sm:grid-cols-2" disabled={busy}>
        <label>Loan amount (GHS)<input className={formControl} type="number" step="0.01" min={product.min_amount}
          max={product.max_amount} required value={amount} onChange={(event) => { setAmount(event.target.value); setQuote(undefined); setError('') }} /></label>
        <label>Time to repay<select className={formControl} value={months} onChange={(event) => { setMonths(Number(event.target.value)); setQuote(undefined); setError('') }}>
          {options.map((term) => <option key={term} value={term}>{term} months</option>)}
        </select></label>
      </fieldset>
      <button className={secondaryAction} disabled={busy}>{busy ? 'Calculating...' : 'Calculate sample'}</button>
    </form>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {quote && <LoanQuoteSummary quote={quote} />}
  </details>
}

function ProductHistory({ productId }: { productId: string }) {
  const [records, setRecords] = useState<AuditEventData[]>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const load = async () => {
    setLoading(true)
    setError('')
    try { setRecords(await fetchProductHistory(productId)) }
    catch (failure) { setError((failure as Error).message) }
    finally { setLoading(false) }
  }
  return <details className="space-y-3 rounded-lg border p-3">
    <summary className="cursor-pointer font-semibold">Product change history</summary>
    <p className="text-text-muted">Saved changes take effect immediately. Existing loan offers keep their agreed terms.</p>
    <button type="button" className={secondaryAction} disabled={loading} onClick={() => void load()}>{loading ? 'Loading...' : records ? 'Refresh history' : 'Load history'}</button>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {records && (records.length ? <ul className="space-y-3">{records.map((record) =>
      <li key={record.id} className="space-y-1 border-t pt-2">
        <p className="font-medium">{formatDate(record.timestamp, true)} / {record.actor_name}</p>
        <p>{record.action.replaceAll('_', ' ').toLowerCase()}</p>
        <p className="break-words text-text-muted">{readProductChange(record.details)}</p>
      </li>)}</ul> : <p>No changes recorded.</p>)}
  </details>
}

function readProductChange(details: string) {
  try {
    const fields = JSON.parse(details) as Record<string, { before: unknown; after: unknown }>
    return Object.entries(fields).map(([name, value]) =>
      name.replaceAll('_', ' ') + ': ' + JSON.stringify(value.before) + ' to ' + JSON.stringify(value.after)).join(' / ')
  } catch { return details }
}

function ScheduleRate({ product }: { product: FinancialProductData }) {
  const [saved, setSaved] = useState(product)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  return <details className="space-y-3 rounded-lg border p-3">
    <summary className="cursor-pointer font-semibold">Schedule a base rate</summary>
    <p className="text-sm text-text-muted">Applies to new quotes on the effective date in Ghana. Term-specific rates and saved offers keep their own pricing.</p>
    {saved.pricing_effective_on && <p>{saved.scheduled_interest_rate}% monthly from {saved.pricing_effective_on}</p>}
    <form className="space-y-2" onSubmit={async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      setPending(true)
      setMessage('')
      setError('')
      try {
        setSaved(await scheduleLoanRate(product.id, Number(form.get('rate')), String(form.get('date'))))
        setMessage('Base rate scheduled.')
      } catch (failure) { setError((failure as Error).message) }
      finally { setPending(false) }
    }}>
      <fieldset className="grid gap-2 sm:grid-cols-2" disabled={pending}>
        <label>Monthly base rate (%)<input className={formControl} type="number" name="rate" min="0" step="any" required /></label>
        <label>Effective date<input className={formControl} type="date" name="date" required /></label>
      </fieldset>
      <button className={secondaryAction} disabled={pending}>{pending ? 'Saving...' : 'Save scheduled rate'}</button>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </form>
  </details>
}
