import { WorkspaceHeader, WorkspaceDialog, primaryAction, tableSurface } from '../../components/common/Workspace'
import { useToast } from '../../context/ToastContext'
import { StatusBadge } from '../../components/common/StatusBadge'
import { createPortal } from 'react-dom'
import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  fetchAssignmentCustomers, fetchCustomerGroups, fetchLoanApplications, fetchLoanQuote, fetchProducts,
  repaymentFrequencyLabel, saveCustomerGroup, submitLoanAssignments,
  type AssignmentCustomer, type CustomerGroup, type FinancialProductData, type LoanApplicationData, type LoanQuote,
} from '../../services/api'
import { formatCurrency, formatDate } from '../../services/formatters'

interface Draft {
  customerId: string
  groupId?: string
  amount: string
  term: string
  income: string
  purpose: string
}

const stages = {
  under_review: 'Waiting for manager review',
  offer_ready: 'Awaiting acceptance',
  offer_accepted: 'Ready to disburse',
  disbursed: 'Disbursed',
  rejected: 'Rejected',
} as const

function availableTerms(product?: FinancialProductData) {
  if (!product) return []
  return product.repayment_options?.length
    ? [...product.repayment_options].sort((a, b) => a.term_months - b.term_months)
    : Array.from({ length: Math.max(0, Math.min(120, product.max_tenure_months) - product.min_tenure_months + 1) },
        (_, index) => ({ term_months: product.min_tenure_months + index, repayment_frequency: null }))
}

function newDraft(customerId: string): Draft {
  return { customerId, amount: '', term: '', income: '', purpose: '' }
}

function toPesewas(value: string) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(cents) && cents <= 2_147_483_647 ? cents : null
}

function shareOf(amount: number, total: number) {
  return ((amount / total) * 100).toFixed(2)
}

function ShareInput({ amount, total, onAmount, className }: {
  amount: string
  total: number
  onAmount: (amount: string) => void
  className: string
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const cents = toPesewas(amount)
  const displayed = cents === null ? '' : shareOf(cents, total)
  return <label className="text-xs font-semibold">Share (%)
    <input className={className} type="number" min="0" max="100" step="0.01" value={editing ?? displayed}
      aria-invalid={invalid} onBlur={() => { setEditing(null); setInvalid(false) }}
      onChange={(event) => {
        const value = event.target.value
        setEditing(value)
        const basisPoints = toPesewas(value)
        setInvalid(value !== '' && (basisPoints === null || basisPoints > 10000))
        if (value === '') onAmount('')
        else if (basisPoints !== null && basisPoints <= 10000) {
          onAmount((Math.round(total * basisPoints / 10000) / 100).toFixed(2))
        }
      }} />
    {invalid && <span className="text-red-700">Enter a share from 0 to 100.</span>}
  </label>
}

const wizardSteps = ['Product', 'Borrowers', 'Terms and review']

function applicationProductKey(item: LoanApplicationData) {
  return item.pricing_terms?.product_id || item.product_name
}

export function LoanAssignments() {
  const toast = useToast()
  const [params] = useSearchParams()
  const base = useLocation().pathname.startsWith('/admin') ? '/admin' : '/manager'
  const [customers, setCustomers] = useState<AssignmentCustomer[]>([])
  const [groups, setGroups] = useState<CustomerGroup[]>([])
  const [products, setProducts] = useState<FinancialProductData[]>([])
  const [applications, setApplications] = useState<LoanApplicationData[]>([])
  const [productId, setProductId] = useState(params.get('product') ?? '')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [customerSearch, setCustomerSearch] = useState('')
  const [openAssignment, setOpenAssignment] = useState<string | null>(null)
  const [groupId, setGroupId] = useState('')
  const [borrowerTab, setBorrowerTab] = useState<'customers' | 'groups'>('customers')
  const [groupError, setGroupError] = useState('')
  const groupTrigger = useRef<string | null>(null)
  const [groupDraft, setGroupDraft] = useState<CustomerGroup>()
  const [sharedAmount, setSharedAmount] = useState('')
  const [groupTotal, setGroupTotal] = useState('')
  const [splitGroupId, setSplitGroupId] = useState<string | null>(null)
  const [sharedTerm, setSharedTerm] = useState('')
  const [batchId, setBatchId] = useState(() => crypto.randomUUID())
  const [filter, setFilter] = useState('all')
  const [wizardOpen, setWizardOpen] = useState(() => params.has('product') || params.has('customer'))
  const [step, setStep] = useState(0)
  const [search, setSearch] = useState('')
  const [productFilter, setProductFilter] = useState('')
  const [wizardError, setWizardError] = useState('')
  const [loadingAssignments, setLoadingAssignments] = useState(true)
  const [batchFilter, setBatchFilter] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [groupBusy, setGroupBusy] = useState(false)
  const [quoteState, setQuoteState] = useState<{
    productId: string
    drafts: Draft[]
    rows: Record<string, { quote?: LoanQuote; error?: string }>
  }>()
  const product = products.find((item) => item.id === productId)
  const terms = availableTerms(product)
  const quotes = quoteState?.productId === productId && quoteState.drafts === drafts ? quoteState.rows : undefined

  const refreshApplications = async () => {
    setLoadingAssignments(true)
    try {
      const items = await fetchLoanApplications()
      setApplications(items.filter((item) => item.assignment_batch_id))
    } finally {
      setLoadingAssignments(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchLoanApplications().then((items) => {
      if (active) setApplications(items.filter((item) => item.assignment_batch_id))
    }).catch((failure: Error) => {
      if (active) setError(failure.message)
    }).finally(() => {
      if (active) setLoadingAssignments(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([fetchAssignmentCustomers(), fetchCustomerGroups(), fetchProducts({ status: 'active' })])
      .then(([people, namedGroups, catalog]) => {
        if (!active) return
        const loans = catalog.filter((item) => item.category !== 'savings')
        const requestedProduct = params.get('product')
        const requestedCustomer = params.get('customer')
        setCustomers(people)
        setGroups(namedGroups)
        setProducts(loans)
        if (requestedProduct || requestedCustomer) { setWizardOpen(true); setStep(0) }
        setProductId(loans.find((item) => item.id === requestedProduct)?.id ?? loans[0]?.id ?? '')
        if (requestedCustomer && people.some((item) => item.id === requestedCustomer)) setDrafts([newDraft(requestedCustomer)])
      }).catch((failure: Error) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [params])

  useEffect(() => {
    if (!productId || !drafts.length) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      const keyed = new Map<string, Promise<LoanQuote>>()
      const rows = await Promise.all(drafts.map(async (row) => {
        if (!row.amount || !row.term) return [row.customerId, {}] as const
        const key = `${row.amount}:${row.term}`
        try {
          let pending = keyed.get(key)
          if (!pending) {
            pending = fetchLoanQuote(productId, Number(row.amount), Number(row.term), controller.signal, true)
            keyed.set(key, pending)
          }
          return [row.customerId, { quote: await pending }] as const
        } catch (failure) {
          return [row.customerId, { error: (failure as Error).message }] as const
        }
      }))
      if (!controller.signal.aborted) setQuoteState({ productId, drafts, rows: Object.fromEntries(rows) })
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [productId, drafts])

  const appendCustomers = (ids: string[], sourceGroup?: string) => {
    setDrafts((items) => [
      ...items.map((item) => sourceGroup && !item.groupId && ids.includes(item.customerId) ? { ...item, groupId: sourceGroup } : item),
      ...ids.filter((id) => !items.some((item) => item.customerId === id))
      .map((id) => ({ ...newDraft(id), groupId: sourceGroup, amount: sharedAmount, term: sharedTerm || String(terms[0]?.term_months ?? '') }))])
  }

  const updateDraft = (customerId: string, changes: Partial<Draft>) => {
    setDrafts((items) => items.map((item) => item.customerId === customerId ? { ...item, ...changes } : item))
  }

  const splitTotal = toPesewas(groupTotal) ?? 0
  const draftGroupId = drafts[0]?.groupId
  const canUseSplit = !!draftGroupId && drafts.length >= 2 && drafts.every((row) => row.groupId === draftGroupId)
  const allocated = drafts.reduce((sum, row) => sum + (toPesewas(row.amount) ?? 0), 0)
  const remaining = splitTotal - allocated

  function splitEqually() {
    if (!splitTotal || !canUseSplit || splitGroupId !== draftGroupId) return
    const base = Math.floor(splitTotal / drafts.length)
    const extra = splitTotal % drafts.length
    setDrafts((rows) => rows.map((row, index) => ({
      ...row, amount: ((base + (index < extra ? 1 : 0)) / 100).toFixed(2),
    })))
  }

  const eligible = drafts.flatMap((row) => {
    const quote = quotes?.[row.customerId]?.quote
    if (!quote || !row.purpose.trim() || !row.income || Number(row.income) < 0 || !Number.isFinite(Number(row.income))) return []
    return [{
      customer_id: row.customerId, customer_name: '', customer_phone: '',
      product_id: productId, amount_requested: quote.principal, term_months: quote.term_months,
      purpose: row.purpose.trim(), group_id: row.groupId, monthly_income_estimate: Number(row.income), expected_quote: quote,
    }]
  })

  const splitReady = !splitGroupId || (canUseSplit && splitGroupId === draftGroupId &&
    splitTotal > 0 && remaining === 0 && eligible.length === drafts.length)

  const clearFilters = () => {
    setSearch('')
    setProductFilter('')
    setBatchFilter('')
    setGroupFilter('')
    setFilter('all')
  }

  const submit = async () => {
    if (busy || !eligible.length || !splitReady) return
    setBusy(true)
    setWizardError('')
    setFeedback('')
    try {
      const response = await submitLoanAssignments(batchId, eligible, splitGroupId ? splitTotal : undefined)
      const sent = new Set(response.rows.filter((row) => row.application_id).map((row) => row.customer_id))
      const problems = response.rows.filter((row) => row.error)
      if (sent.size) {
        const message = `${sent.size} submitted for review.`
        setFeedback(message)
        toast.success('Loan assignments submitted', message)
      }
      if (problems.length) setWizardError(problems.map((row) =>
        `${customers.find((item) => item.id === row.customer_id)?.name ?? 'Borrower'}: ${row.error}`).join(' | '))
      setDrafts((rows) => rows.filter((row) => !sent.has(row.customerId)))
      if (sent.size) {
        clearFilters()
        setFilter('under_review')
      }
      if (sent.size === drafts.length) {
        setBatchId(crypto.randomUUID())
        setSplitGroupId(null)
        setGroupTotal('')
        setSharedAmount('')
        setSharedTerm('')
        setStep(0)
        setWizardOpen(false)
      }
      if (sent.size) await refreshApplications().catch(() =>
        setError('Assignments were submitted, but the table could not refresh. Use Refresh progress to try again.'))
    } catch (failure) {
      setWizardError((failure as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submitGroup = async () => {
    if (!groupDraft || groupBusy) return
    setGroupBusy(true)
    setGroupError('')
    try {
      const { id, ...data } = groupDraft
      const saved = await saveCustomerGroup(data, id || undefined)
      toast.success(id ? 'Group updated' : 'Group created', saved.name)
      setGroups((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)))
      setGroupId(saved.id)
      setBorrowerTab('groups')
      setGroupDraft(undefined)
    } catch (failure) {
      setGroupError((failure as Error).message)
    } finally {
      setGroupBusy(false)
    }
  }

  const searchText = search.trim().toLowerCase()
  const productChoices = [...new Map(applications.map((item) => [applicationProductKey(item), item.product_name])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
  const scoped = applications.filter((item) =>
    (!searchText || `${item.customer_name} ${item.application_number}`.toLowerCase().includes(searchText)) &&
    (!productFilter || applicationProductKey(item) === productFilter) &&
    (!batchFilter || item.assignment_batch_id === batchFilter) &&
    (!groupFilter || item.assignment_group_id === groupFilter)
  )
  const accepted = scoped.filter((item) => ['offer_accepted', 'disbursed'].includes(item.status)).length
  const batchIds = [...new Set(applications.flatMap((item) => item.assignment_batch_id ? [item.assignment_batch_id] : []))]
  const selectedGroup = groups.find((item) => item.id === groupId)
  const visibleCustomers = customers.filter((item) =>
    `${item.name} ${item.account_number}`.toLowerCase().includes(customerSearch.trim().toLowerCase())
  )
  const selectedCustomers = new Set(drafts.map((row) => row.customerId))
  const submittedRows = scoped.filter((item) => filter === 'all' || item.status === filter)
  const field = 'block w-full rounded-lg border border-[#DDE7DF] bg-white p-2 text-sm'
  const detailBadge = 'inline-flex flex-wrap items-center gap-x-1.5 rounded-full border border-[#DDE7DF] bg-[#F4F7F5] px-3 py-1 text-xs text-[#526458]'
  const button = 'rounded-lg border border-[#DDE7DF] px-3 py-2 text-sm font-semibold disabled:opacity-50'

  return <main className="space-y-5">
    <Link to={`${base}/products`} className="text-sm font-semibold text-[#075B38]">Back to products</Link>
    <WorkspaceHeader title="Loan product assignments" caption="Create a quote or check the status of submitted assignments.">
      <button id="open-assignment-wizard" type="button" onClick={() => setWizardOpen(true)}
        className={primaryAction}>
        {drafts.length ? 'Continue assignment' : 'Assign loan product'}
      </button>
    </WorkspaceHeader>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {feedback && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm">{feedback}</p>}

    {wizardOpen && !groupDraft && <AssignmentWizard step={step} busy={busy} returnFocusId={groupTrigger.current} onClose={() => { groupTrigger.current = null; setWizardOpen(false) }}
      footer={<>
        <div className="text-sm font-semibold" aria-live="polite">
          {step === 1 && (drafts.length + ' borrowers selected')}
          {step === 2 && `${eligible.length} of ${drafts.length} borrowers ready`}
          {step === 2 && splitGroupId && !splitReady && ' | Complete the group split'}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {step > 0 && <button type="button" className={button} disabled={busy} onClick={() => { groupTrigger.current = null; setStep(step - 1) }}>Back</button>}
          {step < 2 ? <button type="button" disabled={step === 0 ? !product : !drafts.length}
            onClick={() => { groupTrigger.current = null; setStep(step + 1) }} className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Next</button>
          : <button type="button" disabled={!eligible.length || !splitReady || busy} onClick={submit}
            className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Submitting...' : 'Submit for review'}
          </button>}
        </div>
      </>}>
      {wizardError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{wizardError}</p>}
      <section hidden={step !== 0} aria-labelledby="assignment-product-title" className="space-y-2">
        <h2 id="assignment-product-title" className="font-bold">1. Choose a loan product</h2>
        <select className={field} aria-labelledby="assignment-product-title" value={productId} disabled={busy} onChange={(event) => {
          setProductId(event.target.value)
          setSharedTerm('')
          setDrafts((items) => items.map((item) => ({ ...item, term: '' })))
        }}>
          <option value="">Choose an active product</option>
          {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {product && <div className="flex flex-wrap gap-2">
          <span className={detailBadge}>Loan amount
            <strong className="text-[#14251B]">{formatCurrency(product.min_amount)}{product.max_amount !== product.min_amount && ` to ${formatCurrency(product.max_amount)}`}</strong>
          </span>
          <span className={detailBadge}>Time to repay
            <strong className="text-[#14251B]">{product.repayment_options?.length
              ? terms.map((option) => option.term_months).join(', ')
              : product.min_tenure_months === product.max_tenure_months
                ? product.min_tenure_months
                : `${product.min_tenure_months} to ${product.max_tenure_months}`} {terms.length === 1 && terms[0].term_months === 1 ? 'month' : 'months'}</strong>
          </span>
        </div>}
      </section>

      <section hidden={step !== 1} aria-labelledby="assignment-borrowers-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="assignment-borrowers-title" tabIndex={-1} className="font-bold">2. Select borrowers</h2>
          <p className="rounded-full bg-[#EAF5EE] px-3 py-1 text-sm font-medium text-[#075B38]" aria-live="polite">{drafts.length} selected</p>
        </div>
        <div className="flex flex-wrap gap-1 border-b border-[#DDE7DF]" aria-label="Borrower selection" role="group">
          {(['customers', 'groups'] as const).map((tab) => <button type="button" key={tab}
            aria-pressed={borrowerTab === tab} onClick={() => setBorrowerTab(tab)}
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${borrowerTab === tab ? 'border-[#075B38] text-[#075B38]' : 'border-transparent text-[#526458]'}`}>
            {tab === 'customers' ? 'Customers' : 'Saved groups'}
          </button>)}
        </div>
        {borrowerTab === 'customers' ? <div className="space-y-2">
          <input className={field} type="search" aria-label="Search borrowers" placeholder="Search name or account"
            value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} />
          <div className="grid max-h-52 gap-1 overflow-y-auto rounded-xl border border-[#DDE7DF] bg-[#F8FAF9] p-2 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCustomers.map((person) => (
              <label key={person.id} className={`flex cursor-pointer items-start gap-2 rounded-lg px-3 py-2 ${selectedCustomers.has(person.id) ? 'bg-[#EAF5EE]' : 'hover:bg-white'}`}>
                <input type="checkbox" className="mt-1 accent-[#075B38]" checked={selectedCustomers.has(person.id)}
                  disabled={busy} onChange={(event) => {
                    if (event.target.checked) appendCustomers([person.id])
                    else setDrafts((items) => items.filter((item) => item.customerId !== person.id))
                  }} />
                <span className="text-sm font-medium">{person.name}<span className="block font-mono text-xs font-normal text-[#526458]">{person.account_number}</span></span>
              </label>
            ))}
            {!visibleCustomers.length && <p className="p-2 text-sm text-[#526458]">No matching borrowers.</p>}
          </div>
        </div> : <div className="space-y-3 rounded-xl bg-[#F8FAF9] p-3">
          {groups.length ? <label className="block text-sm font-semibold">Saved group
            <select className={field} value={groupId} onChange={(event) => setGroupId(event.target.value)}>
              <option value="">Choose a group</option>
              {groups.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.member_ids.length} {item.member_ids.length === 1 ? 'member' : 'members'})</option>)}
            </select>
          </label> : <p className="text-sm text-[#526458]">No saved groups yet. Create one to reuse its member list.</p>}
          <div className="flex flex-wrap items-center gap-2">
            {selectedGroup && <span className={detailBadge}>
              <strong className="text-[#075B38]">{selectedGroup.member_ids.length}</strong> {selectedGroup.member_ids.length === 1 ? 'member' : 'members'}
            </span>}
            {selectedGroup && <>
              <button type="button" className={button} disabled={busy} onClick={() => {
                appendCustomers(selectedGroup.member_ids, selectedGroup.id)
                setCustomerSearch('')
                setBorrowerTab('customers')
              }}>Add members</button>
              <button type="button" id="edit-assignment-group" className={button} onClick={() => { groupTrigger.current = "edit-assignment-group"; setGroupError(''); setGroupDraft(selectedGroup) }}>Edit group</button>
            </>}
            <button id="new-assignment-group" type="button" className={button} onClick={() => {
              groupTrigger.current = "new-assignment-group"
              setGroupError('')
              setGroupDraft({ id: '', name: '', member_ids: [], leader_id: null })
            }}>New group</button>
          </div>
          {selectedGroup && <section aria-label="Selected group members" className="space-y-2">
            <h3 className="text-sm font-semibold">Group members</h3>
            <ul className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-[#DDE7DF] bg-white p-2 sm:grid-cols-2">
              {customers.filter((person) => selectedGroup.member_ids.includes(person.id)).map((person) => (
                <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm">
                  <span className="font-medium">{person.name}<span className="block font-mono text-xs font-normal text-[#526458]">{person.account_number}</span></span>
                  <span className="flex flex-wrap gap-1">
                    {selectedGroup.leader_id === person.id && <span className={detailBadge}>Group leader</span>}
                    {selectedCustomers.has(person.id) && <span className={detailBadge}>Selected</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>}
        </div>}
      </section>



      <section hidden={step !== 2} aria-labelledby="assignment-terms-title" className="space-y-3">
      <h2 id="assignment-terms-title" className="font-bold">3. Review loan terms</h2>
      {!drafts.length && <p className="text-sm text-[#526458]">Select borrowers to enter amounts and see their quotes.</p>}
      {(canUseSplit || splitGroupId) && (
        <div className="space-y-3 rounded-xl border border-[#DDE7DF] bg-[#F8FAF9] p-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={!!splitGroupId} disabled={busy} onChange={(event) => {
              setSplitGroupId(event.target.checked ? draftGroupId ?? null : null)
              setBatchId(crypto.randomUUID())
            }} />
            Split a group total
          </label>
          {splitGroupId && <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm font-semibold">Group loan total (GHS)
                <input type="number" className={field} min="0.01" max="21474836.47" step="0.01"
                  value={groupTotal} disabled={busy} onChange={(event) => setGroupTotal(event.target.value)} />
              </label>
              <button type="button" className={button}
                disabled={busy || !splitTotal || !canUseSplit || splitGroupId !== draftGroupId} onClick={splitEqually}>Split equally</button>
            </div>
            {!splitTotal && groupTotal && <p className="text-sm text-red-700">Enter a valid group total with up to two decimal places.</p>}
            {(!canUseSplit || splitGroupId !== draftGroupId) && <p role="alert" className="text-sm text-red-700">Choose at least two members from the same saved group for this split.</p>}
            <p role="status" className={`text-sm ${remaining < 0 ? 'font-semibold text-red-700' : 'text-[#075B38]'}`}>
              Allocated {formatCurrency(allocated / 100)}
              {splitTotal > 0 && (remaining === 0 ? ' | Fully allocated' :
                ` | ${remaining < 0 ? 'Overallocated' : 'Remaining'} ${formatCurrency(Math.abs(remaining) / 100)}`)}
            </p>
          </>}
        </div>
      )}

      {drafts.length > 1 && <div className="flex flex-wrap items-end gap-2 rounded-lg bg-[#F8FAF9] p-3">
        {!splitGroupId && <label>Shared amount (GH₵)<input className={field} type="number" step="0.01" value={sharedAmount} onChange={(event) => setSharedAmount(event.target.value)} /></label>}
        <label>Shared term<select className={field} value={sharedTerm} onChange={(event) => setSharedTerm(event.target.value)}>
          <option value="">Choose term</option>
          {terms.map((item) => <option key={item.term_months} value={item.term_months}>{item.term_months} months</option>)}
        </select></label>
        <button className={button} type="button" disabled={busy || ((!sharedAmount || !!splitGroupId) && !sharedTerm)}
          onClick={() => setDrafts((items) => items.map((item) => ({ ...item, amount: (!splitGroupId && sharedAmount) || item.amount, term: sharedTerm || item.term })))}>Apply to all</button>
      </div>}

      {drafts.length > 0 && (
        <div className={drafts.length > 1 ? 'lg:overflow-x-auto' : ''}>
          <div className={drafts.length > 1 ? 'space-y-3 lg:min-w-[52rem]' : ''}>
            {drafts.length > 1 && <div className={`hidden gap-3 rounded-lg bg-[#F4F7F5] px-3 py-2 text-xs font-bold text-[#526458] lg:grid ${splitGroupId ? 'grid-cols-[1.2fr_1.8fr_1.25fr_1fr_1.3fr_auto]' : 'grid-cols-[1.2fr_1fr_1.25fr_1fr_1.3fr_auto]'}`}>
              <span>Borrower</span><span>{splitGroupId ? 'Loan amount and share' : 'Amount (GHS)'}</span><span>Time to repay</span><span>Monthly income</span><span>Loan purpose</span><span className="sr-only">Remove</span>
            </div>}
            {drafts.map((row) => {
              const person = customers.find((item) => item.id === row.customerId)
              const pricing = quotes?.[row.customerId]
              const quote = pricing?.quote
              const multiple = drafts.length > 1
              const labelClass = multiple ? 'block text-xs font-semibold lg:sr-only' : 'block text-xs font-semibold'
              const hasIncome = !!row.income && Number.isFinite(Number(row.income)) && Number(row.income) >= 0
              return <article className="space-y-2 rounded-xl border border-[#DDE7DF] p-3" key={row.customerId}>
                <fieldset disabled={busy} className={multiple
                  ? `grid items-start gap-3 sm:grid-cols-2 ${splitGroupId ? 'lg:grid-cols-[1.2fr_1.8fr_1.25fr_1fr_1.3fr_auto]' : 'lg:grid-cols-[1.2fr_1fr_1.25fr_1fr_1.3fr_auto]'}`
                  : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4'}>
                  <h3 className={`font-bold ${multiple ? 'sm:col-span-2 lg:col-span-1 lg:py-2' : 'sm:col-span-2 lg:col-span-4'}`}>{person?.name}</h3>
                  <div className={splitGroupId && splitTotal > 0 ? 'grid grid-cols-[1.2fr_1fr] gap-2' : undefined}>
                  <label className="min-w-0"><span className={splitGroupId ? "block text-xs font-semibold" : labelClass}>Loan amount (GHS)</span>
                    <input className={field} type="number" placeholder="Enter amount" min={product?.min_amount} max={product?.max_amount} step="0.01"
                      aria-invalid={!!pricing?.error} value={row.amount} onChange={(event) => updateDraft(row.customerId, { amount: event.target.value })} />
                    {!row.amount && <span className="text-xs text-[#526458]">Required</span>}
                  </label>
                    {splitGroupId && splitTotal > 0 && <ShareInput amount={row.amount} total={splitTotal} className={field}
                      onAmount={(amount) => updateDraft(row.customerId, { amount })} />}
                  </div>
                  <label><span className={labelClass}>Time to repay</span>
                    <select className={field} value={row.term} onChange={(event) => updateDraft(row.customerId, { term: event.target.value })}>
                      <option value="">Choose term</option>
                      {terms.map((item) => <option key={item.term_months} value={item.term_months}>{item.term_months} {item.term_months === 1 ? 'month' : 'months'} ({repaymentFrequencyLabel(item.repayment_frequency ?? product?.repayment_frequency ?? '')})</option>)}
                    </select>
                    {!row.term && <span className="text-xs text-[#526458]">Required</span>}
                  </label>
                  <label><span className={labelClass}>Monthly income (GHS)</span>
                    <input className={field} type="number" placeholder="Enter income" min="0" step="0.01" aria-invalid={!!row.income && !hasIncome}
                      value={row.income} onChange={(event) => updateDraft(row.customerId, { income: event.target.value })} />
                    {!hasIncome && <span className="text-xs text-[#526458]">{row.income ? 'Enter zero or more' : 'Required'}</span>}
                  </label>
                  <label><span className={labelClass}>Loan purpose</span>
                    <input className={field} placeholder="Enter purpose" value={row.purpose} onChange={(event) => updateDraft(row.customerId, { purpose: event.target.value })} />
                    {!row.purpose.trim() && <span className="text-xs text-[#526458]">Required</span>}
                  </label>
                  <button type="button" className={`justify-self-start text-sm font-semibold text-red-700 ${multiple ? 'lg:py-2' : ''}`}
                    onClick={() => setDrafts((items) => items.filter((item) => item.customerId !== row.customerId))}
                    aria-label={`Remove ${person?.name ?? 'borrower'}`}>Remove</button>
                </fieldset>
                {pricing?.error && <p role="alert" className="text-sm text-red-700">{pricing.error}</p>}
                {row.amount && row.term && product && !pricing && <p className="text-sm text-[#526458]">Calculating quote...</p>}
                {quote && <dl className="grid grid-cols-2 gap-2 rounded-lg bg-[#F1F7F3] p-3 text-xs sm:grid-cols-4">
                  <div><dt>Payment amount</dt><dd className="font-semibold">{formatCurrency(Math.min(...quote.installments))}{Math.min(...quote.installments) !== Math.max(...quote.installments) && ` to ${formatCurrency(Math.max(...quote.installments))}`}</dd></div>
                  <div><dt>Schedule</dt><dd className="font-semibold">{quote.installments.length} {repaymentFrequencyLabel(quote.repayment_frequency).toLowerCase()} payments</dd></div>
                  <div><dt>Interest and fees</dt><dd className="font-semibold">{formatCurrency(quote.total_interest)} interest + {formatCurrency(quote.processing_fee)} fees</dd>
                    <dd className="text-[#526458]">{quote.interest_rate == null ? 'Fixed interest' : `${Number((quote.interest_rate * 100).toFixed(4))}% monthly`}</dd></div>
                  <div><dt>Total to repay</dt><dd className="font-bold text-[#075B38]">{formatCurrency(quote.total_repayable)}</dd></div>
                </dl>}
              </article>
            })}
          </div>
        </div>
      )}
      </section>
    </AssignmentWizard>}
      {groupDraft && <GroupDialog group={groupDraft} customers={customers} busy={groupBusy} error={groupError}
        onChange={setGroupDraft} onClose={() => setGroupDraft(undefined)} onSave={submitGroup} />}

    <section className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-bold">Submitted assignments</h2>
        <button type="button" className={button} onClick={() => refreshApplications().catch((failure: Error) => setError(failure.message))}>Refresh progress</button>
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-sm font-semibold">Search
          <input className={field} type="search" placeholder="Borrower or reference" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">Product<select className={field} value={productFilter} onChange={(event) => setProductFilter(event.target.value)}>
          <option value="">All products</option>
          {productChoices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <label className="text-sm font-semibold">Saved group<select className={field} value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}>
          <option value="">All groups</option>
          {groups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label className="text-sm font-semibold">Batch<select className={field} value={batchFilter} onChange={(event) => setBatchFilter(event.target.value)}>
          <option value="">All batches</option>
          {batchIds.map((id) => <option value={id} key={id}>Batch {id.slice(0, 8).toUpperCase()}</option>)}
        </select></label>
        <button type="button" className={button} onClick={clearFilters}>Clear filters</button>
      </div>
      {scoped.length > 0 && <div>
        <label className="block text-sm">{accepted} of {scoped.length} offers accepted
          <progress className="block w-full accent-[#075B38]" value={accepted} max={scoped.length} />
        </label>
      </div>}
      <div className="flex flex-wrap gap-1 border-b border-[#DDE7DF]" role="group" aria-label="Assignment status">
        {([['all', 'All'], ...Object.entries(stages)]).map(([status, label]) => {
          const count = status === 'all' ? scoped.length : scoped.filter((item) => item.status === status).length
          return <button type="button" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${filter === status ? 'border-[#075B38] text-[#075B38]' : 'border-transparent text-[#526458]'}`}>
            {label} <span className="ml-1 rounded-full bg-[#F1F7F3] px-2 py-0.5 text-xs">{count}</span>
          </button>
        })}
      </div>
      {loadingAssignments ? <p role="status" className="text-sm text-[#526458]">Loading assignments...</p> : submittedRows.length ? (
        <div className={tableSurface}>
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAF9] text-[#526458]"><tr>
              <th scope="col" className="p-2">Reference</th><th scope="col" className="p-2">Borrower</th>
              <th scope="col" className="p-2">Product</th><th scope="col" className="p-2 text-right">Loan amount</th>
              <th scope="col" className="p-2">Submitted</th><th scope="col" className="p-2">Status</th><th scope="col"><span className="sr-only">Details</span></th>
            </tr></thead>
            <tbody className="divide-y">
              {submittedRows.map((item) => {
                const open = openAssignment === item.id
                const terms = item.pricing_terms
                const group = groups.find((entry) => entry.id === item.assignment_group_id)
                return <AssignmentTableRows key={item.id} item={item} open={open} groupName={group?.name}
                  onToggle={() => setOpenAssignment(open ? null : item.id)} terms={terms} />
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-[#526458]">No submitted assignments match these filters.</p>}
    </section>
  </main>
}

function AssignmentWizard({ step, busy, returnFocusId, onClose, children, footer }: {
  step: number
  returnFocusId: string | null
  busy: boolean
  onClose: () => void
  children: React.ReactNode
  footer: React.ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const stepRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    const trigger = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected) trigger.focus()
      else document.getElementById('open-assignment-wizard')?.focus()
    }
  }, [])
  useEffect(() => {
    panelRef.current?.scrollTo(0, 0)
    const target = step === 1 && returnFocusId ? document.getElementById(returnFocusId) : null
    if (target) target.focus()
    else stepRef.current?.focus()
  }, [step, returnFocusId])

  return <dialog ref={dialogRef} aria-labelledby="assignment-wizard-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
    className="m-auto w-[calc(100%_-_2rem)] max-w-6xl overflow-hidden rounded-2xl border border-[#DDE7DF] bg-white p-0 shadow-xl backdrop:bg-black/40">
    <div className="flex max-h-[90dvh] flex-col">
      <header className="space-y-3 border-b border-[#DDE7DF] p-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="assignment-wizard-title" className="text-lg font-bold">Assign loan product</h2>
          <button type="button" onClick={onClose} disabled={busy}
            className="rounded-lg border border-[#DDE7DF] px-3 py-1 text-sm font-semibold disabled:opacity-50">Close</button>
        </div>
        <ol className="grid grid-cols-3 gap-2" aria-label="Assignment steps">
          {wizardSteps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}
            className={`rounded-lg px-2 py-2 text-xs font-semibold sm:text-sm ${step === index ? 'bg-[#EAF5EE] text-[#075B38]' : 'bg-[#F8FAF9] text-[#526458]'}`}>
            {index + 1}. {label}
          </li>)}
        </ol>
      </header>
      <div ref={panelRef} className="min-h-0 space-y-3 overflow-y-auto p-4 sm:p-6">
        <h3 ref={stepRef} tabIndex={-1} className="sr-only">{wizardSteps[step]}</h3>
        {children}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDE7DF] p-4 sm:px-6">{footer}</footer>
    </div>
  </dialog>
}

function AssignmentTableRows({ item, open, groupName, onToggle, terms }: {
  item: LoanApplicationData
  open: boolean
  groupName?: string
  onToggle: () => void
  terms?: LoanQuote | null
}) {
  return <Fragment>
    <tr>
      <td className="p-2 font-mono text-xs font-semibold">{item.application_number}</td>
      <td className="p-2">{item.customer_name}{groupName && <span className="block text-xs text-[#526458]">{groupName}</span>}</td>
      <td className="p-2">{item.product_name}</td>
      <td className="whitespace-nowrap p-2 text-right tabular-nums">{formatCurrency(item.amount_requested)}</td>
      <td className="whitespace-nowrap p-2">{formatDate(item.submitted_at)}</td>
      <td className="p-2"><StatusBadge
        status={item.status === 'offer_ready' ? 'pending' : item.status === 'offer_accepted' ? 'info' : item.status === 'disbursed' ? 'posted' : item.status}
        label={stages[item.status as keyof typeof stages]} /></td>
      <td className="p-2">
        <button type="button" aria-haspopup="dialog"
          className="whitespace-nowrap font-semibold text-[#075B38] underline" onClick={onToggle}>
          View details
        </button>
      </td>
    </tr>
    {open && createPortal(<WorkspaceDialog title={item.application_number} onClose={onToggle}>
      <div className="space-y-3 p-5 text-sm">
      <p className="font-semibold">{item.customer_name} / {item.product_name}</p>
      <p>Loan amount {formatCurrency(item.amount_requested)}</p>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><dt className="text-[#526458]">Purpose</dt><dd>{item.purpose}</dd></div>
        {!!item.assignment_group_total_pesewas && <>
          <div><dt className="text-[#526458]">Group loan total</dt><dd>{formatCurrency(item.assignment_group_total_pesewas / 100)}</dd></div>
          <div><dt className="text-[#526458]">Member allocation</dt><dd>{formatCurrency(item.amount_requested)} ({shareOf(Math.round(item.amount_requested * 100), item.assignment_group_total_pesewas)}%)</dd></div>
        </>}
        <div><dt className="text-[#526458]">Time to repay</dt><dd>{item.term_months} months</dd></div>
        <div><dt className="text-[#526458]">Monthly income</dt><dd>{formatCurrency(item.monthly_income_estimate)}</dd></div>
        <div><dt className="text-[#526458]">Submitted</dt><dd>{new Date(item.submitted_at).toLocaleDateString()}</dd></div>
        {terms && <>
          <div><dt className="text-[#526458]">Payment schedule</dt><dd>{terms.installments.length} payments ({repaymentFrequencyLabel(terms.repayment_frequency)})</dd></div>
          <div><dt className="text-[#526458]">Interest</dt><dd>{formatCurrency(terms.total_interest)} ({terms.interest_rate == null ? 'fixed' : `${Number((terms.interest_rate * 100).toFixed(4))}% monthly`})</dd></div>
          <div><dt className="text-[#526458]">Processing fee</dt><dd>{formatCurrency(terms.processing_fee)}</dd></div>
          <div><dt className="text-[#526458]">Total to repay</dt><dd className="font-bold">{formatCurrency(terms.total_repayable)}</dd></div>
        </>}
        {item.decision_reason && <div className="sm:col-span-2"><dt className="text-[#526458]">Review note</dt><dd>{item.decision_reason}</dd></div>}
      </dl>
      {item.offer?.schedule.length ? (
        <details className="mt-3"><summary className="cursor-pointer font-semibold">View dated payment schedule</summary>
          <ol className="mt-2 max-h-40 list-decimal overflow-auto pl-5">
            {item.offer.schedule.map((payment) => <li key={payment.due_date}>{payment.due_date}: {formatCurrency(payment.amount)}</li>)}
          </ol>
        </details>
      ) : null}
      </div>
    </WorkspaceDialog>, document.body)}
  </Fragment>
}

function GroupDialog({ group, customers, busy, error, onChange, onClose, onSave }: {
  group: CustomerGroup
  customers: AssignmentCustomer[]
  busy: boolean
  error: string
  onChange: (group: CustomerGroup) => void
  onClose: () => void
  onSave: () => void
}) {
  const [search, setSearch] = useState('')
  const visible = customers.filter((person) => `${person.name} ${person.account_number}`.toLowerCase().includes(search.trim().toLowerCase()))
  const control = 'mt-1 block w-full rounded-lg border border-[#DDE7DF] bg-white p-2 text-sm'
  return <WorkspaceDialog title={group.id ? 'Edit group' : 'New group'} busy={busy} confirmDiscard onClose={onClose}>
    <form onSubmit={(event) => { event.preventDefault(); onSave() }} className="space-y-4 p-5 sm:p-6">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{error}</p>}
      <fieldset disabled={busy} className="space-y-3">
        <label className="block text-sm font-semibold">Group name
          <input autoFocus className={control} required maxLength={120} value={group.name}
            onChange={(event) => onChange({ ...group, name: event.target.value })} />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Members</legend>
          <input className={control} type="search" aria-label="Search group members" placeholder="Search name or account"
            value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="max-h-44 overflow-y-auto rounded-lg border border-[#DDE7DF] px-3">
            {visible.map((person) => <label key={person.id} className="flex items-start gap-2 border-b border-[#E9EFEB] py-2 text-sm last:border-b-0">
              <input type="checkbox" className="mt-1 accent-[#075B38]" checked={group.member_ids.includes(person.id)} onChange={(event) => onChange({
                ...group,
                member_ids: event.target.checked ? [...group.member_ids, person.id] : group.member_ids.filter((id) => id !== person.id),
                leader_id: !event.target.checked && group.leader_id === person.id ? null : group.leader_id,
              })} />
              <span>{person.name}<span className="block text-xs text-[#526458]">{person.account_number}</span></span>
            </label>)}
            {!visible.length && <p className="py-2 text-sm text-[#526458]">No matching customers.</p>}
          </div>
          <p className="text-xs text-[#526458]" aria-live="polite">{group.member_ids.length} selected</p>
        </fieldset>
        <label className="block text-sm font-semibold">Group leader (optional)
          <select className={control} value={group.leader_id ?? ''} onChange={(event) => onChange({ ...group, leader_id: event.target.value || null })}>
            <option value="">No leader selected</option>
            {customers.filter((person) => group.member_ids.includes(person.id)).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
        </label>
      </fieldset>
      <div className="flex justify-end gap-2 border-t border-[#DDE7DF] pt-3">
        <button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-[#DDE7DF] px-3 py-2 text-sm font-semibold">Cancel</button>
        <button type="submit" disabled={busy || !group.name.trim() || !group.member_ids.length}
          className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Saving...' : 'Save group'}</button>
      </div>
    </form>
  </WorkspaceDialog>
}
