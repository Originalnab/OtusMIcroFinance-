import { Link, useSearchParams } from 'react-router-dom'
import { getSession } from '../../services/session'
import React, { useEffect, useState } from 'react'
import { formatCurrency, formatDate } from '../../services/formatters'
import { StatusBadge } from '../../components/common/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { acceptLoanOffer, createLoanApplication, fetchLoanApplications, fetchLoanQuote, fetchLoanStatement, fetchProducts, repaymentFrequencyLabel, fetchCustomerLoans, type FinancialProductData, type LoanQuote, type LoanApplicationData, type LoanStatement, type LoanData } from '../../services/api'
import {
  PlusCircle,
  Calculator,
  CheckCircle2,
  FileText,
  X,
} from 'lucide-react'

export const CustomerLoans: React.FC = () => {
  const toast = useToast()
  const [loans, setLoans] = useState<LoanData[]>([])
  const [loanListError, setLoanListError] = useState('')
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null)
  const [customerId, setCustomerId] = useState<string | null>(null)
  const [applications, setApplications] = useState<LoanApplicationData[]>([])
  const [applicationError, setApplicationError] = useState('')
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const offerApplication = applications.find((application) => application.id === selectedOfferId)
  const [statement, setStatement] = useState<LoanStatement | null>(null)
  const [statementError, setStatementError] = useState('')
  const offer = offerApplication?.offer
  const offerTerms = offerApplication?.pricing_terms

  useEffect(() => {
    let ignore = false
    const refresh = () => {
      getSession().then((session) => {
        const id = session.user.customer_id
        if (!id) throw new Error('This sign-in has no customer profile')
        if (!ignore) setCustomerId(id)
        fetchCustomerLoans(id).then((items) => { if (!ignore) { setLoans(items); setLoanListError('') } })
          .catch((error: Error) => { if (!ignore) setLoanListError(error.message) })
        return fetchLoanApplications(undefined, id)
      }).then((items) => {
        if (!ignore) {
          setApplications(items)
          setApplicationError('')
        }
      }).catch(() => {
        if (!ignore) setApplicationError('Could not load your loan applications.')
      })
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      ignore = true
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const statementLoanId = selectedLoanId ?? offer?.loan_id
  useEffect(() => {
    setStatement(null)
    setStatementError('')
    if (!statementLoanId || !customerId) return
    let ignore = false
    fetchLoanStatement(statementLoanId, customerId).then((data) => {
      if (!ignore) setStatement(data)
    }).catch((error: Error) => {
      if (!ignore) setStatementError(error.message)
    })
    return () => { ignore = true }
  }, [statementLoanId, customerId])

  const handleOfferAcceptance = async () => {
    if (!offerApplication || !offer || !acceptedTerms || accepting || !customerId) return
    setAccepting(true)
    try {
      const updated = await acceptLoanOffer(offerApplication.id, offer.id, customerId)
      setApplications((items) => items.map((item) => item.id === updated.id ? updated : item))
      setSelectedOfferId(null)
      toast.success('Offer accepted', 'The branch can now record disbursement on the agreed date.')
    } catch (error) {
      toast.error('Offer could not be accepted', (error as Error).message)
    } finally {
      setAccepting(false)
    }
  }

  const [handoff] = useSearchParams()
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(handoff.has('product'))
  const [loanAmount, setLoanAmount] = useState('3000')
  const [loanTerm, setLoanTerm] = useState('6')
  const [loanPurpose, setLoanPurpose] = useState('')
  const [monthlyIncome, setMonthlyIncome] = useState('')
  const [applySuccess, setApplySuccess] = useState(false)

  const [products, setProducts] = useState<FinancialProductData[]>([])
  const [productId, setProductId] = useState('')
  const [quote, setQuote] = useState<LoanQuote | null>(null)
  const [quoteError, setQuoteError] = useState('')
  const [productError, setProductError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [quoteRevision, setQuoteRevision] = useState(0)
  const amount = Number(loanAmount)
  const months = Number(loanTerm)
  const product = products.find((item) => item.id === productId)
  const currentQuote = quote?.product_id === productId && quote.principal === amount && quote.term_months === months ? quote : null

  const selectProduct = (item: FinancialProductData) => {
    setProductId(item.id)
    setLoanAmount(String(item.min_amount))
    setLoanTerm(String(item.repayment_options?.[0]?.term_months ?? item.min_tenure_months))
  }

  useEffect(() => {
    if (!isApplyModalOpen) return
    let ignore = false
    setProductError('')
    fetchProducts({ status: 'active', category: 'individual_loan' }).then((items) => {
      if (ignore) return
      setProducts(items)
      const requested = items.find((item) => item.id === handoff.get('product'))
      if (requested) {
        selectProduct(requested)
        setLoanAmount(handoff.get('amount') ?? String(requested.min_amount))
        setLoanTerm(handoff.get('term') ?? String(requested.min_tenure_months))
      } else if (handoff.has('product')) {
        setProductId('')
        setProductError('This loan product is no longer available. Choose another product.')
      } else if (items.length) selectProduct(items[0])
      else setProductError('There are no active individual loan products.')
    }).catch(() => {
      if (!ignore) setProductError('Could not load loan products.')
    })
    return () => { ignore = true }
  }, [isApplyModalOpen, handoff])

  useEffect(() => {
    setQuote(null)
    setQuoteError('')
    if (!isApplyModalOpen || !product || amount <= 0 || !Number.isInteger(months) || months <= 0) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchLoanQuote(product.id, amount, months, controller.signal)
        .then(setQuote)
        .catch((error: Error) => {
          if (!controller.signal.aborted) setQuoteError(error.message)
        })
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isApplyModalOpen, product, amount, months, quoteRevision])

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentQuote || submitting || !customerId) return
    setSubmitting(true)
    try {
      const saved = await createLoanApplication({
        customer_id: customerId,

        product_id: productId,
        expected_quote: currentQuote,
        amount_requested: amount,
        term_months: months,
        purpose: loanPurpose,
        monthly_income_estimate: Number(monthlyIncome),
      })
      setApplications((items) => [saved, ...items.filter((item) => item.id !== saved.id)])
      setApplySuccess(true)
      toast.success('Application submitted', 'Your loan request is queued for review.')
      window.setTimeout(() => {
        setApplySuccess(false)
        setIsApplyModalOpen(false)
        setLoanPurpose('')
        setMonthlyIncome('')
      }, 1500)
    } catch (error) {
      setQuoteRevision((value) => value + 1)
      toast.error('Application could not be submitted', (error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#053524] tracking-tight">
          My Loans
        </h1>
        <p className="text-xs sm:text-sm text-[#526458] mt-1">
          Check your loan balance, review an offer, or apply for a loan.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
        <div><h2 className="font-bold">Outstanding loan balance</h2><p className="text-lg font-bold text-[#075B38]">
          {loanListError ? 'Unavailable' : formatCurrency(loans.reduce((total, loan) => total + loan.outstanding_balance, 0))}
        </p></div>
        <button type="button" onClick={() => setIsApplyModalOpen(true)} className="rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white">
          Apply for a loan
        </button>
      </div>
      {loanListError && <p role="alert" className="text-red-700">{loanListError}</p>}
      {loans.length > 0 && <section className="space-y-3 rounded-xl border bg-white p-4">
        <h2 className="font-bold">My loan balances</h2>
        {loans.map((loan) => <div key={loan.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm">
          <div><strong>{loan.product_name}</strong><p>{loan.loan_number} | {formatCurrency(loan.outstanding_balance)} outstanding</p></div>
          <button onClick={() => { setSelectedOfferId(null); setSelectedLoanId(loan.id) }} className="font-semibold text-[#075B38] underline">View statement</button>
        </div>)}
        <p className="text-sm text-[#526458]">To pay in cash, visit your branch or contact your assigned field officer.</p>
      </section>}

      <Link to="/customer/loan-calculator" className="inline-block rounded-xl border px-4 py-2 text-sm font-bold text-[#075B38]">Open Loan Calculator</Link>

      {/* 4. My Loan Applications Pipeline */}
      <div className="bg-white rounded-2xl border border-[#DDE7DF] shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#14251B]">
            My Loan Applications ({applications.length})
          </h2>
          <button
            type="button"
            onClick={() => setIsApplyModalOpen(true)}
            className="text-xs font-bold text-[#075B38] hover:underline cursor-pointer"
          >
            + New Application
          </button>
        </div>

        {applicationError && <p role="alert" className="text-sm text-red-700">{applicationError}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#DDE7DF] flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#075B38]">
                    {app.application_number}
                  </span>
                  <StatusBadge status={app.status} />
                </div>
                <p className="text-xs font-bold text-[#14251B] truncate">{app.purpose}</p>
                <p className="text-[11px] text-[#526458]">
                  {app.term_months} Months &bull; Submitted {formatDate(app.submitted_at)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-sm font-extrabold text-[#14251B] tabular-nums block">
                  {formatCurrency(app.amount_requested)}
                </span>
                {app.offer && (
                  <button onClick={() => {
                    setAcceptedTerms(false)
                    setSelectedLoanId(null)
                    setSelectedOfferId(app.id)
                  }} className="mt-1 text-xs font-bold text-[#075B38] underline">
                    {app.status === 'disbursed' ? 'View loan statement' : 'View loan offer'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {offer && offerTerms && offerApplication && (
        <div role="dialog" aria-modal="true" aria-labelledby="loan-offer-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[85vh] overflow-auto rounded-2xl bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="loan-offer-title" className="font-bold text-lg">{offerApplication.status === 'disbursed' ? 'Loan statement' : 'Loan offer'}</h2>
              <button aria-label="Close loan offer" onClick={() => setSelectedOfferId(null)}><X className="w-5 h-5" /></button>
            </div>
            <dl className="grid grid-cols-2 gap-2 rounded-xl bg-[#F0FAF3] p-3 text-sm">
              <dt>Product</dt><dd>{offerTerms.product_name}</dd>
              <dt>Amount you receive</dt><dd>{formatCurrency(offerTerms.principal)}</dd>
              <dt>Disbursement date</dt><dd>{offer.disbursement_date}</dd>
              <dt>Interest</dt><dd>{formatCurrency(offerTerms.total_interest)}</dd>
              <dt>Processing fee</dt><dd>{formatCurrency(offerTerms.processing_fee)}</dd>
              <dt>Estimated APR</dt><dd>{offer.estimated_apr.toFixed(2)}%</dd>
              <dt>Total to repay</dt><dd className="font-bold">{formatCurrency(offerTerms.total_repayable)}</dd>
            </dl>
            {statementError && <p role="alert" className="text-sm text-red-700">{statementError}</p>}
            {statement && (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt>Paid so far</dt><dd>{formatCurrency(statement.total_paid)}</dd>
                <dt>Outstanding balance</dt><dd>{formatCurrency(statement.outstanding_balance)}</dd>
              </dl>
            )}
            <table className="w-full text-sm text-left">
              <thead><tr><th>Payment date</th><th className="text-right">Amount due</th>{statement && <th className="text-right">Remaining</th>}</tr></thead>
              <tbody className="divide-y">
                {offer.schedule.map((entry, index) => (
                  <tr key={entry.due_date}>
                    <td className="py-1">{entry.due_date}</td>
                    <td className="text-right">{formatCurrency(entry.amount)}</td>
                    {statement && <td className="text-right">{formatCurrency(statement.installments[index].remaining)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {statement && (
              <section className="space-y-2 text-sm">
                <h3 className="font-bold">Repayment receipts</h3>
                {!statement.payments.length && <p>No repayments recorded yet.</p>}
                {statement.payments.map((payment) => (
                  <div key={payment.reference} className="flex flex-wrap items-center justify-between gap-2 border-b py-2">
                    <span>{formatDate(payment.timestamp)} ? {payment.reference}</span>
                    <StatusBadge status={payment.status} />
                    <strong>{formatCurrency(payment.amount)}</strong>
                  </div>
                ))}
              </section>
            )}
            {offer.accepted_at && <p className="text-sm">Accepted {formatDate(offer.accepted_at)}</p>}
            {offerApplication.status === 'offer_ready' && (
              <div className="space-y-3 border-t pt-3">
                <label className="flex gap-2 text-sm">
                  <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
                  I accept the loan amount, charges, and payment schedule shown above.
                </label>
                <button disabled={!acceptedTerms || accepting} onClick={handleOfferAcceptance}
                  className="rounded-xl bg-[#075B38] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  Accept loan offer
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedLoanId && <section className="space-y-3 rounded-xl border bg-white p-4">
        <div className="flex justify-between gap-2"><h2 className="font-bold">Loan statement {statement?.loan_number}</h2>
          <button type="button" onClick={() => setSelectedLoanId(null)} className="underline">Close</button></div>
        {statementError && <p role="alert" className="text-red-700">{statementError}</p>}
        {!statement && !statementError && <p>Loading statement...</p>}
        {statement && <>
          <p>{formatCurrency(statement.total_paid)} paid | {formatCurrency(statement.outstanding_balance)} outstanding</p>
          {statement.installments.length > 0 && <ul className="divide-y">
            {statement.installments.map((item) => <li className="py-2 text-sm" key={item.due_date}>
              {item.due_date} | {formatCurrency(item.remaining)} remaining
            </li>)}
          </ul>}
          <h3 className="font-semibold">Payment receipts</h3>
          {!statement.payments.length && <p className="text-sm">No receipts on this statement.</p>}
          <ul className="divide-y">{statement.payments.map((payment) => <li key={payment.reference} className="py-2 text-sm">
            {payment.reference} | {formatCurrency(payment.amount)} | {formatDate(payment.timestamp)}
          </li>)}</ul>
        </>}
      </section>}

      {/* Apply Loan Modal with Real-time Calculator */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-[#DDE7DF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFF4F0] pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#075B38]" />
                <h3 className="font-bold text-[#14251B] text-base">Apply for Business Loan</h3>
              </div>
              <button
                onClick={() => setIsApplyModalOpen(false)}
                className="text-[#526458] hover:text-[#14251B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {applySuccess ? (
              <div className="py-8 text-center space-y-3 text-[#075B38]">
                <CheckCircle2 className="w-12 h-12 mx-auto" />
                <h4 className="font-bold text-base">Application Submitted Successfully</h4>
                <p className="text-xs text-[#526458] max-w-sm mx-auto">
                  Your application for {formatCurrency(amount)} has been added to your applications tracker for Accra Central Branch review.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <label className="block text-xs font-semibold">
                  Loan product
                  <select className="block w-full rounded-xl border p-2" value={productId}
                    onChange={(event) => {
                      const selected = products.find((item) => item.id === event.target.value)
                      if (selected) { selectProduct(selected); setProductError('') }
                    }}>
                    {!products.length && <option value="">Choose a loan product</option>}
                    {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                {productError && <p role="alert" className="text-xs text-red-700">{productError}</p>}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Loan Amount (GH₵)
                    </label>
                    <input
                      type="number"
                      min={product?.min_amount}
                      max={product?.max_amount}
                      step="0.01"
                      required
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(e.target.value)}
                      className="w-full text-sm font-bold px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#14251B] mb-1">
                      Term (Months)
                    </label>
                    {product?.repayment_options?.length ? (
                      <select value={loanTerm} onChange={(event) => setLoanTerm(event.target.value)} className="w-full rounded-xl border p-2">
                        {product.repayment_options.map((option) => <option key={option.term_months} value={option.term_months}>
                          {option.term_months} months ? {repaymentFrequencyLabel(option.repayment_frequency ?? product.repayment_frequency)}
                        </option>)}
                      </select>
                    ) : (
                      <input type="number" required min={product?.min_tenure_months} max={product?.max_tenure_months}
                      value={loanTerm} onChange={(event) => setLoanTerm(event.target.value)}
                      className="w-full text-sm px-3 py-2 border rounded-xl" />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14251B] mb-1">
                    Business Purpose
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Restocking goods for Makola store"
                    value={loanPurpose}
                    onChange={(e) => setLoanPurpose(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-[#DDE7DF] rounded-xl bg-[#F8FAF9] focus:outline-none focus:ring-2 focus:ring-[#075B38]"
                  />
                </div>

                <label className="block text-xs font-semibold">
                  Estimated monthly income (GH?)
                  <input className="block w-full rounded-xl border p-2" type="number" min="0" step="0.01" required
                    value={monthlyIncome} onChange={(event) => setMonthlyIncome(event.target.value)} />
                </label>
                {quoteError && <p role="alert" className="text-xs text-red-700">{quoteError}</p>}
                {currentQuote && handoff.get('product') === productId && handoff.get('total') &&
                  (Number(handoff.get('total')) !== currentQuote.total_repayable ||
                   Number(handoff.get('fee')) !== currentQuote.processing_fee ||
                   Number(handoff.get('interest')) !== currentQuote.total_interest ||
                   handoff.get('frequency') !== currentQuote.repayment_frequency ||
                   handoff.get('rate') !== String(currentQuote.interest_rate ?? 'fixed')) && (
                    <p className="text-xs text-amber-800">This quote differs from the calculator estimate. Review the current figures before submitting.</p>
                  )}
                {currentQuote && (
                  <div className="p-3.5 rounded-xl bg-[#F0FAF3] border border-[#B7EBC6] text-xs space-y-1.5">
                    <div className="flex justify-between"><span>Amount you receive</span><strong>{formatCurrency(currentQuote.principal)}</strong></div>
                    <div className="flex justify-between"><span>Interest</span><span>{formatCurrency(currentQuote.total_interest)}</span></div>
                    <div className="flex justify-between"><span>Processing fee</span><span>{formatCurrency(currentQuote.processing_fee)}</span></div>
                    {currentQuote.interest_rate != null && <div className="flex justify-between"><span>Monthly interest rate</span><span>{Number((currentQuote.interest_rate * 100).toFixed(4))}%</span></div>}
                    {currentQuote.estimated_apr != null && <div className="flex justify-between"><span>Estimated APR</span><span>{currentQuote.estimated_apr.toFixed(2)}%</span></div>}
                    <div className="flex justify-between"><span>Total to repay</span><strong>{formatCurrency(currentQuote.total_repayable)}</strong></div>
                    <details>
                      <summary>{currentQuote.installments.length} installments ? {repaymentFrequencyLabel(currentQuote.repayment_frequency)}</summary>
                      <ol className="list-decimal pl-5 max-h-32 overflow-auto">
                        {currentQuote.installments.map((value, index) => <li key={index}>{formatCurrency(value)}</li>)}
                      </ol>
                    </details>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsApplyModalOpen(false)}
                    className="px-4 py-2 border border-[#DDE7DF] rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!currentQuote || submitting || !customerId || !!productError}
                    className="px-5 py-2 bg-[#075B38] hover:bg-[#05462A] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
