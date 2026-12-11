# OTUS workflow audit and improvement plan

## Audit findings and first milestone

Representative live API routes responded for Customer, Field Officer, Teller, Manager, Admin, and Super Admin. Those checks confirm that the endpoints respond. The pilot still needs end-to-end verification that each action saves the correct record, appears in the next role's queue, and survives a page reload.

- The teller deposit and manager cash handover screens can show success after an API failure.
- Some teller actions send a preset demo customer or account ID even when the screen offers a picker.
- The running API returned successful responses without a session for customer, savings, field assignment, staff, and audit lists.
- Several customer views and Super Admin controls still rely on sample data or local-only changes.

The first milestone is **internal branch pilot readiness**. Complete the existing money and approval workflows before expanding the product.

## Improvements by role

| Role | First improvement |
|---|---|
| Customer | Load balances, savings, transactions, loan statements, and profile information for the signed-in customer. Show the next action on My Loans, such as **Review offer**, **Make a payment**, or **View statement**. |
| Field Officer | Start with **My customers**. Use one flow for recording a savings collection or loan repayment. Issue a receipt after the server confirms the action. Show cash awaiting handover and cash the branch has received. |
| Teller | Use **Find customer → Select account → Enter amount → Confirm → Receipt**. Show the selected customer and account before confirmation and use that selection when saving. |
| Manager | Use **Loan Assignments** to create work and **Loan Approvals** to review it. For cash handover, show the expected total, cash received, any difference, and the receipts included before posting. |
| Admin | Put **Assign loan product** on customer records and in the product catalog. Give staff onboarding and KYC clear statuses. Verify changes persist and appear for the next role. |
| Super Admin | Load users, permissions, and audit history from the backend. Enable editing for settings the server can enforce and audit. |

## Implementation order

1. **Enforce access and show accurate outcomes.** Apply one role-and-record access matrix to routes and the API. Scope customer records to their owner, staff records to their branch, and field work to the assigned officer. Show success after the server confirms the action. Keep entered values on failures and make retries safe for financial postings.
2. **Complete three cross-role workflows.** Verify **loan application or assignment → manager review → borrower acceptance → disbursement → statement**, **teller deposit → savings balance → receipt**, and **field collection → manager handover → posted transaction**. Check the database at each handoff and reload the pages used by both roles to confirm the results match.
3. **Simplify screens and wording.** Give each page one primary action, use consistent status labels across roles, and make empty states actionable. Put optional details in expandable sections. Show the reference, amount, and next step on each confirmation.

| Current wording | Use instead |
|---|---|
| Maker-Checker review | Manager review |
| Underwriting decision queue | Loans to review |
| Confirm physical cash and post to vault | Confirm cash received |
| Pending reconciliation | Awaiting cash handover |
| Principal | Loan amount on customer screens |
| Failed to fetch loan applications | Couldn't load loan applications. Try again. |

## Pilot acceptance checks

Run all three cross-role workflows in an isolated database. Test requests from the wrong role, access to a second customer's records, an API failure, a duplicate submission, and a refresh immediately after saving.

For a successful action, verify the database record, receipt or reference, audit entry where applicable, and the next role's queue. For a failed action, verify that the screen retains the inputs and that no successful posting appears in the database.

After those checks pass, prioritize verified payment posting, payment corrections and reversals, and early settlement quotes.

See the [main microfinance plan](microfinance-implementation-plan.md) and [loan calculator and assignment plan](loan-calculator-and-assignment-plan.md) for related work.

## Pilot implementation status

The customer account pages, teller work queues, manager cash handover, admin customer and staff records, and Super Admin audit view now load database-backed data. The API enforces role and record access, and the three pilot handoffs were verified against an isolated database, including balances, receipts, audit entries, retry behavior, and balanced cash journals.

The pilot accepts staff-recorded cash. Online Mobile Money posting is paused pending verified payment integration. Sign-in credential setup remains separate from branch registration. Production disclosure validation, payment reversals, and early settlement are later milestones.
