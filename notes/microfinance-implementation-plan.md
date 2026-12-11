# OTUS Micro Finance implementation plan

## 1. Product-based loan pricing

Extend the existing product setup. Authorized admins and branch managers can draft and publish loan products with amount and term limits, repayment frequency, processing fees, and either a percentage interest rate or a fixed interest amount in Ghana cedis. Percentage products specify the rate period and whether interest applies to the original principal (flat) or outstanding principal (reducing balance). A fixed amount works best when the package has a fixed amount and term.

Use “Loan amount”, “Interest”, “Installment”, and “Total to repay” on client screens. Use “Interest income” in reporting and reserve “Net profit” for earnings after costs and losses.

Selecting a product generates a server-calculated quote. Keep the quoted terms with the application so product edits affect future offers. Example with no fees — GH₵1,000 for three months with 12% flat interest over the full term or GH₵120 fixed interest totals GH₵1,120. Three monthly installments would be GH₵373.33, GH₵373.33, and GH₵373.34.

Build in this order:

1. Connect product selection, pricing, and stored application terms. The client and staff workflows should use the same calculator.
2. Add authenticated staff permissions and publish/approve controls, with audit history. Add a formal offer, pre-agreement disclosure, APR, recorded acceptance, and refreshed acceptance when approved terms change.
3. Separate approval and confirmed disbursement. Store dated installments and borrower statements, and preserve terms on existing loans.

## 2. Repayments and reconciliation

Track partial payments, early payoff, receipts, and authorized reversals. Allocate payments to principal, interest, and fees according to documented rules. Reconcile teller cash, field collections, and Paystack. Make payment and disbursement posting safe to retry.

## 3. Collections and reporting

Show payments due, overdue loans, days past due, and promises to pay. Provide client statements and track outstanding principal, interest collected, fees, write-offs, and portfolio at risk over 30 days.

## 4. Savings and Susu

Add product-specific contribution rules, withdrawal approvals, statements, and cycle-end payouts within OTUS's licensed activities.

## Ghana lending references

- [Borrowers and Lenders Act, sections 57–58](https://www.bog.gov.gh/wp-content/uploads/2021/04/Gazette-Copy_Borrowers-and-Lenders-ACT-2020-ACT-1052_HQ.pdf#page=26)
- [Bank of Ghana loan statements and APR calculator](https://www.bog.gov.gh/fin_dis_req/ghana-loan-pre-agreement-statements-apr-calculator/)

## Implementation status

Product pricing, scoped lending sessions, offer issuance, borrower acceptance, and confirmed disbursement are implemented. Changing the planned disbursement date requires a new offer and a new acceptance. The offer displays an estimated annualized cost calculated from dated cash flows. OTUS still needs to validate the regulatory APR method and disclosure template before using the screen for formal borrower disclosures.

Disbursement saves the agreed schedule and posts a balanced principal journal entry. The manager report lists scheduled amounts due today and overdue by borrower, due date, and days overdue. Borrowers can see scheduled and paid amounts, outstanding balances, and repayment references. Payments apply to the oldest installments first for statement purposes. Principal, interest, and fee allocation, verified gateway posting, reconciliation, reversals, early payoff, portfolio reports, and additional savings and Susu work remain in the roadmap.

Local demos can enable `OTUS_DEMO_AUTH=1`. For credential-based sign-in, leave demo mode disabled and set `OTUS_SESSION_SECRET` and `OTUS_PASSWORD_HASHES` in the server environment. The scope of role and customer checks in this milestone covers loan applications, offers, disbursements, loan statements, repayment entry, and product changes.


## Editable repayment options

Managers set the loan amount limits, interest method and rate or fixed interest amount, processing fee, and default payment frequency. They can publish explicit month-based terms with optional rate and frequency overrides. Product previews, staff quotes, and borrower quotes use the same server calculation.

Payment frequencies are daily, weekly, every two weeks, monthly, quarterly, every six months, and yearly. Scheduled dates use calendar intervals and end at the loan's maturity. A term must fit one full payment interval. Reducing-balance interest uses elapsed portions of the loan's calendar months and the outstanding principal. Monetary amounts round to the pesewa.

Applications save the pricing inputs. An offer uses those saved inputs and its planned disbursement date to generate the dated schedule. Reissuing an offer requires new borrower acceptance. Existing products can retain their term range. Existing loan schedules and accepted offer records retain their agreed amounts. APR remains an estimate pending regulatory validation.

## Next milestone

See the [Loan calculator, product catalog, and assignments plan](loan-calculator-and-assignment-plan.md) for the standalone borrower calculator, simplified catalog, single and bulk assignments, named groups, and progress reporting.
