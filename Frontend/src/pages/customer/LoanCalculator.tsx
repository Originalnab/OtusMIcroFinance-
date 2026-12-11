import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchLoanQuote, fetchProducts, repaymentFrequencyLabel, type FinancialProductData, type LoanQuote } from '../../services/api'
import { formatCurrency } from '../../services/formatters'

function optionsFor(product: FinancialProductData) {
  return product.repayment_options?.length
    ? [...product.repayment_options].sort((a, b) => a.term_months - b.term_months)
    : Array.from({ length: Math.max(0, product.max_tenure_months - product.min_tenure_months + 1) },
        (_, index) => ({ term_months: product.min_tenure_months + index, repayment_frequency: null }))
}

function QuoteResults({ quote }: { quote: LoanQuote }) {
  const min = Math.min(...quote.installments)
  const max = Math.max(...quote.installments)
  return (
    <article className="space-y-4 rounded-2xl border border-[#DDE7DF] bg-white p-5">
      <h2 className="font-bold">{quote.term_months} months · {repaymentFrequencyLabel(quote.repayment_frequency)}</h2>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt>Payment amount</dt><dd className="font-bold text-[#075B38]">{formatCurrency(min)}{min !== max && `–${formatCurrency(max)}`}</dd></div>
        <div><dt>Total to repay</dt><dd className="font-bold text-[#075B38]">{formatCurrency(quote.total_repayable)}</dd></div>
        <div><dt>Number of payments</dt><dd>{quote.installments.length}</dd></div>
        <div><dt>Interest</dt><dd>{formatCurrency(quote.total_interest)}</dd></div>
        <div><dt>Pricing</dt><dd>{quote.interest_rate == null ? 'Fixed interest' : `${Number((quote.interest_rate * 100).toFixed(4))}% per month · ${quote.interest_calc_method === 'flat' ? 'Flat' : 'Reducing balance'}`}</dd></div>
        <div><dt>Processing fees</dt><dd>{formatCurrency(quote.processing_fee)}</dd></div>
        {quote.estimated_apr != null && <div><dt>Estimated APR</dt><dd>{quote.estimated_apr.toFixed(2)}%</dd></div>}
      </dl>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold">View installment amounts</summary>
        <ol className="mt-2 max-h-40 list-decimal overflow-auto pl-5">
          {quote.installments.map((amount, index) => <li key={index}>{formatCurrency(amount)}</li>)}
        </ol>
        <p className="mt-2 text-xs text-[#526458]">Payment dates are set when an offer is issued.</p>
      </details>
    </article>
  )
}

export function LoanCalculator({ workspace = false }: { workspace?: boolean }) {
  const [products, setProducts] = useState<FinancialProductData[]>([])
  const [selected, setSelected] = useState('')
  const [amount, setAmount] = useState('')
  const [termIndex, setTermIndex] = useState(0)
  const [compareTerm, setCompareTerm] = useState('')
  const [catalogError, setCatalogError] = useState('')
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [result, setResult] = useState<{ key: string; quote?: LoanQuote; comparison?: LoanQuote; error?: string; comparisonError?: string }>()
  const product = products.find((item) => item.id === selected)
  const terms = product ? optionsFor(product) : []
  const term = terms[termIndex]
  const months = term?.term_months
  const numericAmount = Number(amount)
  const valid = !!product && !!months && numericAmount > 0 && numericAmount >= product.min_amount && numericAmount <= product.max_amount
  const key = `${selected}:${numericAmount}:${months}:${compareTerm}`
  const current = result?.key === key ? result : undefined

  function choose(product: FinancialProductData) {
    setSelected(product.id)
    setAmount(String(product.min_amount))
    setTermIndex(0)
    setCompareTerm('')
  }

  useEffect(() => {
    let active = true
    fetchProducts({ category: 'individual_loan', status: 'active', is_group_loan: false }).then((items) => {
      if (!active) return
      setProducts(items)
      if (items.length) choose(items[0])
    }).catch(() => {
      if (active) setCatalogError('Could not load loan products.')
    }).finally(() => {
      if (active) setLoadingProducts(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!valid || !months) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const quote = await fetchLoanQuote(selected, numericAmount, months, controller.signal)
        if (controller.signal.aborted) return
        setResult({ key, quote })
        if (compareTerm) {
          try {
            const comparison = await fetchLoanQuote(selected, numericAmount, Number(compareTerm), controller.signal)
            if (!controller.signal.aborted) setResult({ key, quote, comparison })
          } catch (error) {
            if (!controller.signal.aborted) setResult({ key, quote, comparisonError: (error as Error).message })
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, error: (error as Error).message })
      }
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [key, valid, selected, numericAmount, months, compareTerm])

  const quote = current?.quote
  const handoff = quote && new URLSearchParams({
    product: quote.product_id, amount: String(quote.principal), term: String(quote.term_months),
    total: String(quote.total_repayable), fee: String(quote.processing_fee), interest: String(quote.total_interest), rate: String(quote.interest_rate ?? 'fixed'), frequency: quote.repayment_frequency,
  })

  return (
    <main className={workspace ? 'space-y-5' : 'min-h-screen bg-[#F8FAF9] px-4 py-10'}>
      <div className="mx-auto max-w-5xl space-y-5">
        <Link to={workspace ? '/customer/loans' : '/login'} className="text-sm font-semibold text-[#075B38]">{workspace ? 'Back to loans' : 'Back to sign in'}</Link>
        <header><h1 className="text-3xl font-bold text-[#14251B]">Loan Calculator</h1><p className="mt-1 text-[#526458]">Estimate payments and compare repayment options before applying.</p></header>
        {catalogError && <p role="alert">{catalogError}</p>}
        {loadingProducts && <p>Loading loan products…</p>}
        {!loadingProducts && !catalogError && !product && <p>No loan products are available for estimates.</p>}
        {product && <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className="space-y-5 rounded-2xl border border-[#DDE7DF] bg-white p-5">
            <label className="block font-semibold">Loan product
              <select className="mt-1 block w-full rounded-lg border p-2" value={selected} onChange={(event) => {
                const next = products.find((item) => item.id === event.target.value)
                if (next) choose(next)
              }}>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            </label>
            <label className="block font-semibold">Loan amount (GH₵)
              <input className="mt-1 block w-full rounded-lg border p-2" type="number" min={product.min_amount} max={product.max_amount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </label>
            {product.min_amount < product.max_amount && <input className="w-full accent-[#075B38]" aria-label="Loan amount slider"
              type="range" min={product.min_amount} max={product.max_amount} step="0.01"
              value={Math.min(product.max_amount, Math.max(product.min_amount, numericAmount))}
              onChange={(event) => setAmount(event.target.value)} />}
            <p className="flex justify-between text-xs text-[#526458]"><span>{formatCurrency(product.min_amount)}</span><span>{formatCurrency(product.max_amount)}</span></p>
            {terms.length > 1 ? <>
              <label className="block font-semibold">Time to repay
                <select className="mt-1 block w-full rounded-lg border p-2" value={termIndex} onChange={(event) => { setTermIndex(Number(event.target.value)); setCompareTerm('') }}>
                  {terms.map((option, index) => <option key={option.term_months} value={index}>{option.term_months} months</option>)}
                </select>
              </label>
              <input className="w-full accent-[#075B38]" aria-label="Time to repay slider" aria-valuetext={`${months} months`}
                type="range" min={0} max={terms.length - 1} step={1} value={termIndex}
                onChange={(event) => { setTermIndex(Number(event.target.value)); setCompareTerm('') }} />
            </> : <p><strong>Time to repay</strong> · {months} months</p>}
            <p><strong>How often you pay</strong> · {repaymentFrequencyLabel(term?.repayment_frequency ?? product.repayment_frequency)}</p>
            {terms.length > 1 && <label className="block font-semibold">Compare another term
              <select className="mt-1 block w-full rounded-lg border p-2" value={compareTerm} onChange={(event) => setCompareTerm(event.target.value)}>
                <option value="">Choose a term to compare</option>
                {terms.filter((item) => item.term_months !== months).map((item) => <option key={item.term_months} value={item.term_months}>{item.term_months} months</option>)}
              </select>
            </label>}
          </section>
          <div className="space-y-4" aria-live="polite">
            {!valid && <p>Enter an amount within the product limits.</p>}
            {valid && !current && <p>Calculating your estimate…</p>}
            {current?.error && <p role="alert" className="text-red-700">{current.error}</p>}
            {quote && <QuoteResults quote={quote} />}
            {current?.comparison && <QuoteResults quote={current.comparison} />}
            {current?.comparisonError && <p role="alert" className="text-red-700">{current.comparisonError}</p>}
            {handoff && <Link className="inline-block rounded-xl bg-[#075B38] px-4 py-2 font-bold text-white"
              to={`${workspace ? '/customer/loans' : '/login'}?${handoff}`}>Apply for this loan</Link>}
          </div>
        </div>}
      </div>
    </main>
  )
}
