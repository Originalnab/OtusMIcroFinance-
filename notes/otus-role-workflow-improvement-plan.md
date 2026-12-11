# OTUS role and workflow improvement plan

Use short dialogs for edits, receipts and confirmations. Use full pages for queues, comparisons and statements. Preserve existing permissions and present task status in plain language.

| Role | Page | Target workflow |
| --- | --- | --- |
| Public | Sign in | Clear sign-in errors and role-based destination. |
| Public | Welcome | Show sign in, account opening and loan calculator on desktop and mobile. |
| Public | Account opening | Explain branch visit, identity documents and access setup. |
| Public | Account recovery | Give branch support paths for password, phone and disabled access. |
| Public and Customer | Loan calculator | Compare terms on the same amount. Show payment, frequency and total first. Requote when the customer applies. |
| Customer | My account | Surface offers, identity tasks, upcoming payments and receipts. |
| Customer | Identity verification | Show status and the next branch step. |
| Customer | Savings | Show account balances and pending field deposits separately. |
| Customer | Loans | Separate applications from active loans and show the next scheduled payment when available. |
| Customer | Transactions | Filter by reference, type, date and account. Reopen and print receipts. |
| Customer | Profile | Separate contact details from credentials and explain recovery. |
| Field Officer | Dashboard | Put recorded cash, pending handover and collection actions first. |
| Field Officer | My customers | Search by name, account or phone. Confirm the exact savings account or loan before posting. |
| Field Officer | Savings collection | Review the account and amount. Preserve safe retries and recover the receipt reference. |
| Field Officer | Repayment | Review the loan, amount and balance. Explain payment allocation from posting rules. |
| Field Officer | Daily handover | Group pending and received receipts and show the handover reference. |
| Teller | Workspace | Surface customer lookup, deposit, loan intake and recent receipts. |
| Teller | Customer directory | Show useful identifiers and launch actions from the customer record. |
| Teller | Savings counter | Review account and amount, then show confirmed balance and receipt. |
| Teller | Loan intake | Share the quote summary and show the application reference. |
| Teller | Cash receipts | Filter receipts and provide a linked authorized correction process. |
| Manager | Overview | Link counts to filtered work queues, including accepted offers awaiting disbursement. |
| Manager and Admin | Product catalog | Keep reusable pricing rules together. Preview a quote before publishing and track pricing revisions. |
| Manager and Admin | Assignments | Show borrower counts, group amounts and percentages, incomplete rows and partial submission results. |
| Manager | Loan approvals | Group applications by next action. Show loan terms, borrower context and decisions. |
| Manager | Cash handover | Compare expected and counted cash, retain differences for follow-up and confirm matched batches. |
| Manager and Admin | Collections reports | Align due and overdue labels and provide dated, scoped filters. Add exports once the reporting scope is agreed. |
| Admin | Customers | Check for duplicates and make registration, verification, officer assignment and access setup visible. |
| Admin | Staff accounts | Show setup and access status and record access changes. |
| Super Admin | Institution overview | Label date and scope, with drill-down where the data supports it. |
| Super Admin | Roles and access | Show permissions backed by actual server behavior. |
| Super Admin | Staff access | Filter by role and access status and connect staff details to audit history. |
| Super Admin | Institution settings | Identify the owner and change path for each rule. Record effective dates and changes if made editable. |
| Super Admin | Audit history | Filter and link related events by record and reference. |

## Implementation order

1. Improve work queues, search, status labels, dialog feedback and mobile navigation.
2. Connect quotes, assignments, decisions, acceptance and disbursement.
3. Improve cash selection, receipt lookup, retries, discrepancies and authorized corrections.
4. Complete onboarding, report filters and audit oversight.

Review one complete workflow per role on desktop and mobile. Use isolated accounts and data to verify write operations, balances, receipts and audit records. Credentials, corrections, discrepancy records, pricing history and account-level data must come from the server before the UI can display them as confirmed facts.

## Implementation status

Delivered on this branch:
- Responsive access to the Welcome page and a direct calculator link. Clearer branch registration and recovery guidance.
- Customer identity shortcut, deposit handover status, receipt filters and next unpaid installment in the statement.
- Field handover receipt groups, clearer customer lookup and removal of the default location placeholder.
- Teller receipt search, date and type filters, shared loan quote summary and submitted application reference.
- Manager loan queue links, filters shared by the Admin and Manager collections reports, and branch-scoped previews for saved loan products, including drafts.
- Assignment borrower counts, a customer duplicate check during registration, Super Admin staff filters and audit detail search.

### Follow-up implementation

- Saved product edits capture changed fields and the time they took effect. The catalog can show branch-scoped change history, and the audit page can filter related records.
- Admin can provision sign-in for new and previously unconfigured staff and for verified customers. Credentials are hashed and setup actions are audited.
- Field payment forms offer eligible accounts and loans. Reconciled receipts carry a handover reference. Managers can record and review cash differences while affected receipts remain pending.
- Teller can request a correction linked to the original receipt. Managers can review requests from Cash handover.
- Collections reporting includes upcoming payments and filtered CSV exports. Super Admin has branch totals and a permissions matrix derived from server route guards.

### Follow-up completion and limits

- An Admin can issue a customer recovery code after a branch identity check. Codes expire in 15 minutes, work once, and revoke previous sessions when redeemed. Remote delivery still requires a verified communication channel.
- Managers can approve or decline receipt correction requests. Eligible savings and field repayments reverse with an offsetting journal and a linked audit decision. Reconciled cash, closed loans, unsupported journals and insufficient savings balances require separate accounting review.
- Manager and Admin can schedule a monthly base interest rate for a future Ghana date. New quotes use it from that date. Explicit term overrides and previously saved pricing remain in effect for their own records.
- Isolated verification covers recovery, scheduled quotes, application through disbursement, assignment, counter deposit reversal and field handover. Full browser verification through every role and deployment to a restarted local backend are separate checks.
