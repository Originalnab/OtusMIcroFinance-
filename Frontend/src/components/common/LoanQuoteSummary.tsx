import { repaymentFrequencyLabel, type LoanQuote } from '../../services/api'
import { formatCurrency } from '../../services/formatters'

export function LoanQuoteSummary({ quote }: { quote: LoanQuote }) {
  const min = Math.min(...quote.installments)
  const max = Math.max(...quote.installments)
  return (
    <article className="space-y-4 rounded-2xl border border-[#DDE7DF] bg-white p-5">
      <h2 className="font-bold">{quote.term_months} months · {repaymentFrequencyLabel(quote.repayment_frequency)}</h2>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt>Payment amount</dt><dd className="font-semibold tabular-nums text-[#075B38]">{formatCurrency(min)}{min !== max && `–${formatCurrency(max)}`}</dd></div>
        <div><dt>Total to repay</dt><dd className="font-semibold tabular-nums text-[#075B38]">{formatCurrency(quote.total_repayable)}</dd></div>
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
