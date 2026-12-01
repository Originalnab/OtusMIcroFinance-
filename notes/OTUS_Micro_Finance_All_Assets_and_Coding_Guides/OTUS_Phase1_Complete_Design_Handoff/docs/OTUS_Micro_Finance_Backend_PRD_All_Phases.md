# OTUS MICRO FINANCE — BACKEND PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Version:** 1.0  
**Date:** 23 November 2026  
**Status:** Implementation specification / development planning, **not** regulatory approval  
**Product:** OTUS Micro Finance — web and mobile Progressive Web Application (PWA)  
**Backend stack:** Python 3.12+, FastAPI, PostgreSQL 16+, SQLAlchemy 2, Alembic, Pydantic 2; Redis and task workers added only when justified by later phases  
**Companion specifications:** `OTUS_Micro_Finance_Frontend_PRD_All_Phases.md` v1.1; `OTUS_Micro_Finance_Product_Overview.md` v1.1  
**Phases:** Phase 1 — Basic MVP; Phase 2 — Intermediate; Phase 3 — Advanced  
**Currency:** Ghana cedi (GHS); timestamps stored in UTC, displayed in `Africa/Accra` by frontend

---

## 1. Executive Summary

Develop a secure and auditable financial operations backend that powers six role-specific OTUS PWA experiences: Customer, Field Officer, Staff, Manager, Admin, and Super Admin. Phase 1 serves **one branch only**, operates **online only**, and supports customer accounts, manual identity review, savings/susu plans, staff-recorded collections, loan applications, manager approvals, repayments, reconciled balances, statements, daily reports, and governance controls. The backend is the sole authority for permissions, financial state, balances, approval decisions, and transaction status.

**Non-negotiable Phase 1 exclusions:** no SMS, OTP, WhatsApp, AI, automated Ghana Card/NIA API, MoMo/payment-provider API, offline drafts/sync, multiple branches, biometric identity verification, advanced group products, or autonomous credit scoring. **Do not silently implement these in Phase 1**. Include future-ready boundaries/interfaces, but do not turn on integrations.

**Commercial/regulatory gate:** Building or testing the platform does not authorise acceptance of deposits, lending, transfers, or custody of funds. Until appropriate Bank of Ghana authorisation and/or licensed-partner arrangements are verified, use **sandbox/demo transactions only**, with obvious environment separation, synthetic customers, and no claims of live financial operations. The legal institution type, accounting policy, AML/KYC obligations, and approval authority must be confirmed before production money handling.

### 1.1 Core goals

1. Keep customer, savings, loan, staff and branch records internally consistent.
2. Support repeatable, permissioned financial workflows with no editable balance shortcuts.
3. Enforce maker/checker segregation and durable immutable audit trails server-side.
4. Enable the agreed mobile/desktop frontend routes with stable, documented APIs.
5. Ensure every report and receipt derives from confirmed, reconciled backend financial records.
6. Introduce Phase 2/3 features through explicit migrations, configuration gates, provider contracts and security acceptance.

### 1.2 Key architectural decision

Use a **modular monolith** deployed as one FastAPI service plus PostgreSQL for Phase 1, with bounded modules and service interfaces. Do not split into microservices until scale, teams, and operational requirements justify that complexity. Distinguish *domain events* from ledger posting. Background jobs may run in the same controlled deployment initially; add a proper queue/workers in Phase 2 where needed.

---

## 2. Phase Roadmap at a Glance

| Phase | Scope | What is excluded or conditional |
|---|---|---|
| **Phase 1 — Basic MVP** | One branch, six roles, password login, manual ID/KYC status, customer profiles, savings/susu plans, staff-entered collections, customer loan applications, manager decisions, repayment records, cash reconciliation, reports, ledger, audit | No SMS, OTP, WhatsApp, AI, offline sync, NIA API, MoMo API, multiple branches; money actions remain sandbox until operationally authorised |
| **Phase 2 — Intermediate** | Multi-branch, SMS/OTP, WhatsApp, NIA/biometric integration, authorised MoMo and payout providers, notification service, offline **non-final** drafts, goals/group products, guarantors/collateral, expanded credit operations, introductory AI | Provider/API use only after integration approvals, security checks, licences and data-sharing agreements |
| **Phase 3 — Advanced** | SME/merchant finance, fixed-term or other authorised products, USSD, partner APIs, regional consolidation, provisioning/treasury, enhanced reporting, voice/local-language AI, risk and anomaly analytics | No autonomous AI ledger mutation, loan approval or identity approval; product-specific regulatory reviews |

### Phase gate rule

Every phase addition requires: product owner sign-off, database migration review, permission-matrix update, threat model, financial test cases, reconciliation plan, API contract update, frontend compatibility review, and documented release/rollback. Phase 2 functionality must default **disabled** in Phase 1 builds.

---

## 3. Users, Roles and Authorization

### 3.1 Roles (exactly six in Phase 1)

| Role | Customer access | Finance access | Credit decisions | Configuration | Governance |
|---|---|---|---|---|---|
| **Customer** | Own profile/records only | Own balances, histories, applications and withdrawal requests | Apply and view own status | Own basic profile only | Own notifications/activity |
| **Field Officer** | Assigned customers only | Propose/record assigned online collections and repayments; may hand over cash | Submit applications; **no approval** | None | Own activity |
| **Staff** | Authorised branch records | Capture service transactions, savings plan openings, loan applications; no self-approval | Prepare/review drafts | None | Own actions |
| **Manager** | Branch records | Approve reconciliation/disbursement/adjustments **within explicit delegation** | Approve/reject loans within configured limits | Operational oversight only | Read branch audit/report data |
| **Admin** | Manage branch customer records and ordinary staff accounts | View/organise records; cannot create posted balance edits or approve own adjustments | Administrative support, **not** arbitrary credit authority | Approved savings/loan product configuration; ordinary staff only | Scoped audit read |
| **Super Admin** | Institution-wide governance read (one branch in Phase 1) | Oversight, but **no default cashier/posting authority** | Cannot override maker/checker automatically | Manage privileged Manager/Admin roles, role policies and application-level settings | Full governance audit access |

Authorization must use a **deny-by-default** permission set, for example `customers.read_own`, `customers.read_assigned`, `collections.create`, `collections.reconcile`, `loans.approve_within_limit`, `products.configure`, `users.manage_ordinary`, `users.manage_privileged`, `audit.read_all`. Apply customer/assignment/branch filters at query level and test direct-ID access. The user role alone does not grant blanket record access.

### 3.2 Approval segregation

- Maker of a collection, adjustment, disbursement request or approval-bound operation **cannot** be its checker.
- Manager approval of a loan does not imply that the same Manager can initiate and reconcile its disbursement in violation of segregation policies.
- Super Admin has system governance rights, **not** automatic financial override or unrestricted access to secrets.
- A maker/checker decision persists: actor ID, action, policy version, limit, reason, timestamp, before/after business states, correlation ID.
- If a small single-branch team cannot satisfy segregation, the affected transaction **stays pending** until an authorised independent checker is available. Do not add a silent bypass.

### 3.3 Account lifecycle

Active → suspended/locked → restored or deactivated. No destructive deletion of financial user history. Staff deactivation blocks active sessions and preserves historical identity and audits. Password recovery in Phase 1 uses an approved support-assisted verification procedure (not SMS/OTP); new credentials cannot be exposed to staff or logged.

---

## 4. Phase 1 — Basic MVP Functional Requirements

### 4.1 Authentication and sessions

**AUTH-01** Customer and staff registration/login with email and/or Ghanaian phone identifier plus secure password. No OTP or SMS at this stage. Customer registration creates a pending-review customer identity, not an automatically verified account.  
**AUTH-02** Passwords hashed using Argon2id or an equivalently reviewed modern password hash; never plaintext or reversible encryption.  
**AUTH-03** Server-managed session with `HttpOnly`, `Secure`, `SameSite` cookie configuration, CSRF protection for cookie-authenticated state changes, configurable expiry, logout and server-side revocation.  
**AUTH-04** Throttle login, recovery, registration and high-risk endpoints; account lock/risk controls, security events, no user enumeration.  
**AUTH-05** Re-authentication for sensitive staff changes and customer sensitive account actions.  
**AUTH-06** Staff management by permitted roles; Admin cannot create Admin/Manager/Super Admin unless delegated explicitly by governance policy; Super Admin governs privileged roles.  
**AUTH-07** Support-assisted recovery is logged, requires identity evidence and independent approval, and must not reveal a customer password.

### 4.2 Customers and manual KYC

**CUST-01** Customer create/read/update with a stable UUID, phone/email, full name, DOB, address, occupation/business, next-of-kin fields and consent records where applicable.  
**CUST-02** Validate duplicates by normalized identifiers; use safe conflict resolution rather than merging financial accounts automatically.  
**CUST-03** Manual KYC workflow: `not_submitted → pending_review → verified_manual | rejected | needs_more_info`; staff records identification document metadata, protected attachments, evidence and reviewer decision.  
**CUST-04** Never represent manual staff review as NIA biometric/identity database verification. No NIA API in Phase 1.  
**CUST-05** Field officers can register and view assigned customers only; Admin can manage permitted records; all sensitive changes audited.  
**CUST-06** Restrict financial product activation until mandatory customer eligibility and KYC conditions are satisfied.  
**CUST-07** Do not use raw card number as a URL identifier; sensitive values must be masked in ordinary responses and logs.

### 4.3 Savings and susu

**SAVE-01** Product catalogue and plan definitions with currencies, frequency (`daily`, `weekly`, `monthly`, `flexible`), target/amount rules, fees and interest policies as applicable. Rate configuration is versioned and affects only future/new agreements unless a lawful controlled amendment is explicitly approved.  
**SAVE-02** Create customer savings/susu accounts with `pending`, `active`, `suspended`, `closed` lifecycle and immutable reference number.  
**SAVE-03** Generate contribution schedules and show posted versus pending contributions distinctly.  
**SAVE-04** Staff/field officer records a payment received with payer, customer, plan, amount, medium (Phase 1: controlled cash/manual demo), date, location/context and idempotency key. This creates a **pending reconciliation** collection, not a confirmed balance.  
**SAVE-05** Independent authorised checker reconciles and approves the collection; only then the balanced financial journal posts, reflecting the appropriate customer liability and cash/clearing account.  
**SAVE-06** Cash handover: officer submits handover against assigned collection records; authorised recipient/checker confirms, notes discrepancies and closes batch.  
**SAVE-07** Customer views contribution history, statements, and receipts; receipt must distinguish provisional acknowledgement from posted/reconciled proof.  
**SAVE-08** Withdrawal can be a customer request with manual authorisation in Phase 1. Do not disburse to unintegrated MoMo/bank endpoints. If licensed operations are enabled, require maker/checker and booked cash-out under an approved procedure.  
**SAVE-09** No direct savings balance change; corrections create linked reversal/adjusting journals.

### 4.4 Loans and repayments

**LOAN-01** Define loan products: allowed amount range, term/frequency, calculation method, interest/fee disclosures, grace and penalty rules, product version; terms are backend-computed with `Decimal`.  
**LOAN-02** Customer or authorised staff submits application (product, amount, term, purpose, occupation/income notes, attachments). Status: `draft → submitted → under_review → approved | rejected | withdrawn`; approvals require recorded decision/reason.  
**LOAN-03** Loan calculator returns exact illustrative instalments, interest, fees, total repayable, and schedule, with clear rounding. Frontend is not a source of truth.  
**LOAN-04** Manager may approve/reject only within delegated threshold; block self-approval, ineligible KYC, missing terms acceptance, invalid products and stale application versions.  
**LOAN-05** Approved loan remains `approved_pending_disbursement` until separately authorised disbursement workflow. Phase 1 uses controlled cash/manual or **demo** disbursement only; never falsely mark an actual customer paid from a simulated transaction.  
**LOAN-06** Loan disbursement uses journal postings, unique disbursement reference and acceptance timestamp; creates fixed repayment schedule based on agreed product version.  
**LOAN-07** Repayment captured as pending, reconciled, then posted; allocate according to approved contractual waterfall (fees/interest/principal ordering is a **business-policy decision**, not hard-coded assumption).  
**LOAN-08** Support partial repayments, overpayments/credit balances and early settlement only to extent approved in Phase 1 policy. Disallow silent schedule changes; amendment requires controlled workflow.  
**LOAN-09** Track due/paid/overdue statuses with end-of-day processing and consistent `Africa/Accra` business dates; never use server timezone implicitly.  
**LOAN-10** Customer sees current balance, instalments, repayments, application status and documents based on permissioned API responses.  
**LOAN-11** Delinquency reminders in Phase 1 are **in-app status only**—no SMS/WhatsApp/email notification integration unless separately approved.

### 4.5 Transactions, reconciliation, and ledger

**FIN-01** Implement an append-only **double-entry general ledger** with chart of accounts, journal entries, journal lines, accounting period, transaction source, posted timestamp and reversal links. Each posted journal must balance exactly in GHS minor units.  
**FIN-02** Money amounts use integer pesewas for posted GHS values and/or exact PostgreSQL `NUMERIC` in rate/calculation components. Never use IEEE floating point for financial math.  
**FIN-03** Separate external workflow state (`pending_reconciliation`, `pending_approval`, `posted`, `failed`, `reversed`) from immutable journal state; drafts cannot change balances.  
**FIN-04** Use database transaction boundaries: approvals, journal posting, state changes and outbox event must commit together or roll back together.  
**FIN-05** Require unique idempotency key scoped to actor+operation (or customer/source, as appropriate) with fingerprint checks; identical retries return the original result, mismatched payload returns conflict.  
**FIN-06** Protect against concurrent postings (row locking, uniqueness constraints, versioned state transitions).  
**FIN-07** Ledger does **not** expose generic CRUD update/delete endpoints to operational users; reversals are separate journal entries.  
**FIN-08** Reconciliation batches connect staff cash collection acknowledgement to verified till/bank/clearing entries; differences have explicit exception cases.  
**FIN-09** Receipts derived from posted records; provisional acknowledgement clearly marked as such. Receipts have unique immutable number, date, amount, transaction state, channel, paid party and approved issuer.  
**FIN-10** Statements, savings balances, loan outstanding totals and reports derive from posted ledger and contractually computed accruals, not an editable `balance` field.  
**FIN-11** Business events and correction requests must preserve original reference, reason and independent approval data.

### 4.6 Staff, field officer and branch operations

**OPS-01** Seed exactly **one** `branch` in Phase 1; associate staff, customers and financial records with it internally for future compatibility, but expose **no branch creation/switching API** to Basic UI.  
**OPS-02** Field officer assignments constrain accessible customer records and collection actions.  
**OPS-03** Daily summary includes recorded, pending, reconciled, posted and cash-handed-over amounts separately.  
**OPS-04** Staff enters customer information, savings/loan service requests, pending transactions; independent Manager/authorised checker approves according to policy.  
**OPS-05** Manager dashboard aggregates branch operational metrics and pending decisions with server-calculated totals.  
**OPS-06** Admin supports ordinary staff management, permitted product/rate configuration, data correction requests and basic reports; no money creation.  
**OPS-07** Super Admin governs privileged accounts, role assignments, approval thresholds, feature controls and complete audit visibility; no hidden bypass for money flows.

### 4.7 Basic reporting and exports

**REPORT-01** Daily/weekly/monthly totals: active customers, savings liability, recorded collections, posted collections, loan book, disbursements, repayments due/received, overdue loans, reconciliation exceptions.  
**REPORT-02** Every report discloses date range, as-of timestamp, financial status basis (posted vs pending), currency, and applied filters.  
**REPORT-03** Role-scoped pagination, CSV/printable exports and export audit events; avoid spreadsheet formula injection.  
**REPORT-04** No manually typed dashboard KPIs or untracked balance adjustments.  
**REPORT-05** Report definitions match ledger/query contracts and reconcile to financial source reports.

### 4.8 Basic system operations

**SYS-01** Encryption in transit and at rest, restricted object storage for documents, secret rotation, environment separation.  
**SYS-02** Structured audit events for security, profile edits, loan decisions, product changes, cash/ledger actions, logins, failed permissions and exports; never log credentials or full Ghana Card scans.  
**SYS-03** Automated encrypted backups, restoration rehearsals and alerting.  
**SYS-04** Health/readiness endpoints, correlation IDs, metrics and error reporting stripped of customer PII.  
**SYS-05** PWA requires an active connection for every state-changing financial action; **no offline write queue**, no service-worker caching of customer balances, IDs, tokens, documents or statements.  
**SYS-06** Sandbox demo environment has separate database/keys, prominently marked demo responses, synthetic sample accounts and no production-money connectors.  
**SYS-07** API OpenAPI schema, versioning, migration scripts, fixtures, integration and authorization tests, reproducible deployments.

---

## 5. Core Phase 1 Data Model — PostgreSQL

**Common columns:** UUID primary key, `created_at timestamptz`, `updated_at timestamptz` for mutable records, creator/updater IDs where relevant, explicit status, and optional `version` for optimistic concurrency. Ledger/audit rows are immutable after posting and do not use standard mutable-update semantics. Index foreign keys, state + time, owner/assignment, and reference fields. Protect sensitive fields and apply retention policies appropriate to regulation and legal hold.

| Entity/table | Required key fields | Notes |
|---|---|---|
| `branches` | id, code, name, active | One seeded row Phase 1; future-proof only |
| `users` | id, identifier, password_hash, role, status, session_version | No passwords or reset secrets in logs |
| `sessions` | id, user_id, hashed_secret/reference, expires_at, revoked_at | Safe session invalidation |
| `roles`, `permissions`, `role_permissions` | role/permission IDs, policy version | Stable six base roles; route/API mapping |
| `staff_assignments` | user_id, branch_id, manager_id, active | Scoped team access |
| `customers` | id, user_id nullable, branch_id, customer_no, profile fields, kyc_status | Customers may be enrolled before portal account activation |
| `customer_assignments` | customer_id, officer_id, start/end | Restrict field officer views |
| `identity_documents` | customer_id, document_kind, masked_reference, storage_key, review_status | Private encrypted storage; no file blobs in public API |
| `kyc_reviews` | customer_id, reviewer_id, decision, evidence_reference, timestamp | Human verification, not NIA API |
| `consents` | customer_id, purpose, text_version, granted_at, withdrawn_at | Retain appropriate evidence |
| `product_versions` | id, product_type, terms_json/typed fields, valid_from, status | Immutable effective product terms after use |
| `savings_accounts` | customer_id, product_version_id, account_no, lifecycle_status | Product-linked account |
| `susu_schedules` | savings_account_id, due_date, expected_amount | Frequency and contribution tracking |
| `collections` | id, customer_id, account_or_loan_id, officer_id, cash_method, amount_minor, status, idempotency_key | Pending vs reconciled |
| `cash_handovers` / `cash_handover_items` | officer_id, recipient_id, item references, totals, status | Cash custody evidence |
| `reconciliation_batches` / `reconciliation_items` | type, source_refs, expected, actual, checker, outcome | Exception-aware closing |
| `loan_applications` | customer_id, product_version_id, amount_minor, term, status, submitted_at | No self-approval |
| `loan_decisions` | loan_application_id, approver_id, outcome, limit_policy, reason | Immutable decision trail |
| `loans` | application_id, principal_minor, disbursed_at, agreement_version, status | Created on authorised activation |
| `loan_instalments` | loan_id, seq, due_date, principal_minor, interest_minor, fees_minor, paid_minor | Contractual schedule |
| `repayment_allocations` | loan_id, collection_id, instalment_id, component, amount_minor | Payments break down to instalments |
| `chart_of_accounts` | code, label, type, currency, active | Asset/liability/income/expense/equity |
| `journal_entries` | id, posted_at, reference, source_type, source_id, reversal_of, period | Append-only after posting |
| `journal_lines` | entry_id, account_id, debit_minor, credit_minor, customer_subledger_ref | Balanced per journal |
| `approval_requests` / `approval_decisions` | resource ref, maker, checker, policy, state, reason | Maker/checker and delegation |
| `receipts` | receipt_no, source_ref, status, issued_at, artifact_version | Posted versus provisional distinction |
| `audit_events` | actor, action, target_type, target_id, metadata_redacted, correlation_id, occurred_at | Immutable and monitored |
| `outbox_events` | event_id, topic, aggregate_id, payload, status, created_at | Transactional events for later integrations |
| `export_jobs` | requester, type, filters_redacted, generated_at, artifact_key | Permissioned short-lived downloads |

**Constraints:** foreign keys; enum/check constraints for statuses; unique customer/account/receipt/journal references; unique source journal per posted business event; amount positive for ordinary deposits and repayment receipts; exactly one debit/credit side per journal line; unique idempotency fingerprint; check balanced journals in posting service with serializable/appropriate isolation and tests. Use append-only database privileges and explicitly controlled posting functions/policies; avoid assuming one SQL `CHECK` can sum lines across rows.

### 5.1 Ledger posting example (illustrative only)

If a customer contributes GH₵20 cash and a duly authorised reconciled posting takes place, the ledger may record **Debit Cash/Till GH₵20; Credit Customer Savings Liability GH₵20** under an approved chart of accounts. The accounting treatment, cash custody stage, and regulatory accounting policy require finance/compliance sign-off. In the UI, the customer balance must not increase at pending-reconciliation stage.

### 5.2 Loan calculation policy

Use an explicitly documented versioned amortisation policy: simple/declining balance/flat-rate as defined by authorised product, business-day/holiday policy, compounding convention, exact rounding, payment allocation waterfall, and fee disclosure. **Do not assume a universal Ghanaian loan calculation method.** Record agreed schedule and effective terms at acceptance so later rate edits do not rewrite existing contracts.

---

## 6. API Contract — Phase 1

**Prefix:** `/api/v1`  
**Format:** JSON (`application/json`), standardized response and error models; ISO 8601 UTC timestamps; integer GHS pesewas in financial command payloads; masked PII in read models; `X-Request-ID`/correlation ID for traceability. Financial operations require `Idempotency-Key` and a server-enforced policy. Frontend routes can consume typed OpenAPI clients.

### 6.1 Authentication and profile

| Method | Route | Purpose / authorization |
|---|---|---|
| POST | `/auth/register` | Register customer credentials; restricted rate |
| POST | `/auth/login` | Establish secure session |
| POST | `/auth/logout` | Revoke current session |
| GET | `/auth/me` | Current user and permissions |
| POST | `/auth/recovery-request` | Controlled support case, **no SMS/OTP** |
| GET/PATCH | `/customers/me` | Own customer profile (safe fields only) |
| GET | `/customers/me/kyc` | Manual review status |
| POST | `/customers` | Staff/Field Officer allowed onboarding |
| GET | `/customers` | Scoped and paginated customer directory |
| GET/PATCH | `/customers/{customer_id}` | Role/assignment-scoped read or edit |
| POST | `/customers/{id}/kyc/reviews` | Staff-reviewed ID decision by independent authorised reviewer |

### 6.2 Savings, collections and receipts

| Method | Route | Purpose |
|---|---|---|
| GET | `/savings/products` | Available product versions |
| POST | `/savings/accounts` | Open permitted savings/susu account |
| GET | `/savings/accounts` | Scoped list (own/assigned/branch) |
| GET | `/savings/accounts/{id}` | Savings account details and posted balance |
| GET | `/savings/accounts/{id}/contributions` | Contributions with pending/posted distinctions |
| POST | `/collections` | Create collection **pending reconciliation** |
| GET | `/collections` | Staff/manager filtered list |
| GET | `/collections/{id}` | Collection status and reference |
| POST | `/collections/{id}/submit-handover` | Officer handover action |
| POST | `/reconciliation-batches` | Create batch from collections/cash custody |
| POST | `/reconciliation-batches/{id}/confirm` | Independent checker; post eligible entries atomically |
| POST | `/savings/accounts/{id}/withdrawal-requests` | Submit pending withdrawal request |
| GET | `/receipts/{receipt_no}` | Scoped provisional/posted receipt |

### 6.3 Loans and repayments

| Method | Route | Purpose |
|---|---|---|
| GET | `/loans/products` | Loan product catalogue |
| POST | `/loans/quotes` | Backend-calculated, versioned indicative offer |
| POST | `/loan-applications` | Submit customer/assisted application |
| GET | `/loan-applications` | Scoped application list |
| GET | `/loan-applications/{id}` | Application and permitted review details |
| POST | `/loan-applications/{id}/submit` | Draft to submitted; guarded transition |
| POST | `/loan-applications/{id}/decisions` | Manager approve/reject within limits; no self-approval |
| POST | `/loans/{id}/disbursement-requests` | Separate approved cash/demo disbursement request |
| POST | `/loans/{id}/disbursements/{request_id}/confirm` | Checker-authorised posting where permitted |
| GET | `/loans` | Scoped active/closed loans |
| GET | `/loans/{id}` | Loan summary, outstanding and schedule |
| GET | `/loans/{id}/instalments` | Detailed repayment schedule |
| POST | `/loans/{id}/repayment-collections` | Record repayment **pending reconciliation** |
| GET | `/loans/{id}/repayments` | Payment allocations and status |

### 6.4 Staff, admin, reports and governance

| Method | Route | Purpose |
|---|---|---|
| GET | `/field/assignments` | Officer's assigned customer records |
| GET | `/field/daily-summary` | Posted vs pending vs handed-over figures |
| GET | `/staff/work-queue` | Permitted cases and review tasks |
| GET | `/manager/dashboard` | Branch totals and pending approvals |
| GET | `/admin/dashboard` | Admin service metrics |
| GET | `/governance/dashboard` | Super Admin audit/health overview |
| GET/POST | `/users` | Manage ordinary staff according to permissions |
| PATCH | `/users/{id}` | Suspend/change scoped staff status |
| POST | `/governance/privileged-users` | Super Admin privileged user change workflow |
| GET/PATCH | `/governance/permissions` | Review/change delegated controls with versioning |
| GET/POST | `/admin/product-versions` | List/create a **new** product version, not edit old contracts |
| GET | `/reports/collections` | Date-range operational report |
| GET | `/reports/savings` | Posted customer savings liabilities |
| GET | `/reports/loans` | Principal, due/paid/overdue portfolio |
| GET | `/reports/reconciliation` | Cash/ledger reconciliation and exceptions |
| GET | `/audit-events` | Read-only permissioned audit list |
| GET | `/health/live` | Infrastructure liveness (no customer info) |
| GET | `/health/ready` | Authenticated/internal readiness |

### 6.5 Example request / response

```json
POST /api/v1/collections
Idempotency-Key: 3fd1b2f2-8df1-4c02-a72a-0a40c10a167a
{
  "customer_id": "00000000-0000-4000-8000-000000000001",
  "savings_account_id": "00000000-0000-4000-8000-000000000002",
  "amount_minor": 2000,
  "currency": "GHS",
  "collection_method": "cash",
  "recorded_cash_received": true
}
```

```json
{
  "id": "00000000-0000-4000-8000-000000000003",
  "reference": "COL-DEMO-000001",
  "amount_minor": 2000,
  "currency": "GHS",
  "status": "pending_reconciliation",
  "balance_impact_minor": 0,
  "receipt_type": "provisional_acknowledgement",
  "demo": true
}
```

The IDs and reference above are illustrative; do not use fixed values in production. Do not return bank/identity secrets in API responses.

### 6.6 Standard response policies

- `400`: invalid command/body; `401`: unauthenticated; `403`: authenticated but forbidden; `404`: scoped resource unavailable (do not reveal existence); `409`: stale transition, conflicting version/idempotency fingerprint; `422`: domain validation; `429`: throttled; `500`: internal error with non-sensitive correlation ID.
- All lists paginated and filterable; enforce upper page limits and access scopes before counting/aggregating.
- Monetary mutations never rely only on client confirmation, client clock, or frontend optimistic state.
- Use explicit `status`, `display_status`, `can_*` capability flags based on server permissions; client must not treat `can_*` as an authorization substitute.
- An API operation may be pending while the database has no posted journal; this is not an error state.

---

## 7. State Machines and Invariants

### 7.1 Collection

`draft → pending_reconciliation → approved_for_posting → posted`  
Alternative paths: `rejected`, `cancelled_before_post`, `reversed_after_post` (with new correcting journal). A posted record may never be silently edited or marked as never having existed.

### 7.2 Loan application

`draft → submitted → under_review → approved_pending_disbursement | rejected | withdrawn`  
Then `approved_pending_disbursement → disbursed → active → closed` with `delinquent`, `restructured` or `written_off` only if approved by policy. The disbursement must not occur automatically on `approved` without a separate authorised process.

### 7.3 KYC

`not_submitted → pending_review → verified_manual | needs_more_info | rejected`; source records and reviewer are mandatory. Phase 2 may add `verified_nia` backed by authoritative provider evidence; no Phase 1 alias that implies NIA approval.

### 7.4 No-double-spend and posting invariants

1. Every posted journal is balanced: sum(debit_minor) = sum(credit_minor).
2. A business event can map to at most one original posted journal and any explicit, separately referenced adjustments.
3. Pending collections never change posted customer balances.
4. Users cannot approve own maker action when maker/checker required.
5. A loan cannot disburse without approved application, eligibility and separate disbursement authorisation.
6. Total repayment allocations equal the reconciled repayment amount; no negative outstanding due to allocation bugs.
7. Financial posting and state transition are atomic; retries are safe.
8. Reports and receipt statuses must agree with the immutable journal.

---

## 8. Security, Privacy, Compliance and Operations

### 8.1 Authentication and authorization

- Use secure password policies, Argon2id, breached password controls, rate limits and server-revocable sessions.
- Secure cookie auth with CSRF mitigations, strict CORS allowlist, CSP/security headers and correct proxy trust settings.
- Authorize **every** endpoint and every record in service/query layers; use policy tests for same-role-but-unassigned customers.
- Staff privilege actions require recent auth; Phase 2 can add MFA/OTP with tested recovery.

### 8.2 PII and documents

- Encrypt documents and sensitive fields, avoid exposing full IDs in URLs, redact sensitive audit metadata.
- Use private object storage with short-lived signed download links, malware scanning and content-type/size checks.
- Define retention, legal holds, access/export/deletion processes and data-subject rights subject to Ghana law and financial record obligations.
- Do not claim that a customer is NIA-biometrically verified without a real provider response.

### 8.3 Audit, observability and incident response

- Immutable audit event log; privileged modifications and money movement flagged for review.
- Distributed request IDs, structured metrics, tracing, error alerts, suspicious auth monitoring; no sensitive payload logging.
- Define incident severity, on-call response, breach escalation and user/support communications appropriate to applicable obligations.

### 8.4 Backup and recovery

- Encrypted automated PostgreSQL backups with point-in-time recovery where supported.
- Run restoration drills and verify ledger integrity on restore.
- Define initial target **proposals**, to be validated with management and operating partners: RPO ≤ 1 hour, RTO ≤ 4 hours for pilot; no guarantee without tested infrastructure.

### 8.5 Regulatory and partner dependencies

Before live operations, obtain legal/compliance sign-off on the applicable Bank of Ghana licence or licensed partner model, permissible deposit/lending/cash workflows, accounting standards, AML/KYC and data protection obligations, reporting requirements, settlement/custody model, customer disclosures, fees and complaint handling. A PWA prototype is not itself a licensed microfinance institution.

---

## 9. Phase 2 — Intermediate Backend Extensions

**Never activate these until the Phase 2 gate.**

### 9.1 Identity, authentication and communications

- `identity_providers` adapter for approved NIA IVSP verification, biometrics, identity callbacks, consent/versioning, verification session expiry, manual fallback and audit. Identity confidence comes from verified provider responses, not generated AI or a card photo alone.
- SMS gateway: OTP enrolment, rate limits, expiry, delivery receipts and fraud controls; anti-enumeration and secure recovery.
- WhatsApp Business Platform notification and support integration with explicit user consent, template management, per-recipient permission/identity checks, opt-out controls and safe authenticated deep links.
- In-app notification and complaint/ticket service with escalation and retention.

### 9.2 Payments and bank integration

- Provider-agnostic `PaymentGateway` interface: create request, query status, verify callback, reconcile settlement, initiate permitted payout, reverse/refund where contractually supported.
- Authorized MTN MoMo, Telecel Cash and AT Money support through suitable provider; provider credentials, sandbox/production keys, network routing, limits and settlement reconciliation.
- Provider webhooks validated via signatures/source credentials and **never** trusted solely on browser redirect; replay prevention, idempotency and out-of-order event handling.
- Settlement service reconciles provider reference + bank/settlement ledger to posted entries; unidentified receipts held in suspense account according to approved accounting policy.
- Failed payout must not generate a success receipt; pending outcomes require safe eventual reconciliation and operator escalation.

### 9.3 Multi-branch and field operations

- Enable creation/management of branches, region hierarchy, branch assignments and strictly scoped aggregates.
- Optional location check-in for field visits with documented necessity, consent and retention; no covert employee tracking.
- Offline **non-final** drafts: encrypted local drafts controlled by the frontend, sync with server replay protection, conflict resolution and expiry; no offline posting of ledger entries or automatic confirmation of cash received.
- Cash custody, teller till, route assignments and collection performance controls with independent reconciliations.

### 9.4 Intermediate products and credit

- Goal savings, scheduled contributions and group savings with defined legal account owners and product rules.
- Guarantors, collateral records, group lending, salary-backed products, restructuring, partial/early repayment, collection cases.
- Approved credit bureau connector with consent, audit and retention handling.
- Stronger product-rate versioning, arrears/penalty policy, fee and interest accrual scheduling, loan classification and reporting.

### 9.5 Introductory AI (starts in Phase 2)

- **FAQ assistant:** retrieval from approved, versioned product/FAQ content; clearly indicate AI assistance; support human handoff.
- **Loan application guide:** explain required data and documents; do not promise approval.
- **Financial education assistant:** only explains backend-calculated loan quotations or savings projections; no invented balances, APRs or rates.
- **Document extraction:** proposes structured fields for human confirmation; never substitutes for NIA identity verification.
- **Staff copilot:** summarizes permissioned case facts with source references, redaction and access control.
- AI gateway limits PII, records consent, prevents prompt-injection from uploaded documents, audits tool calls, and has **read-only** access to money-state data. No direct `POST` to ledger/disbursement/approval interfaces.

---

## 10. Phase 3 — Advanced Backend Extensions

### 10.1 Advanced financial products

- SME/merchant financing with verified business ownership, revenue/cash-flow source provenance, borrowing limits and approved contracts.
- Fixed-term and other deposit products only where legally authorised; early break/interest/fee policy modeled explicitly.
- Partner service APIs for licensed institutions/merchants using OAuth2 or equivalent scoped identity, rate limits, signed webhooks and consent records.
- USSD channel orchestration through an approved aggregator, session constraints, short-form disclosures, PIN/auth protections and transaction replay prevention.
- Optional billers and related partner flows subject to permissions, contracts and settlements.

### 10.2 Institution-wide finance and risk

- Regional consolidation, chart-of-accounts mapping, multi-entity reporting if applicable, financial statements, controlled period closing, provisioning and loan loss analysis according to adopted accounting framework.
- Portfolio-at-risk, days-past-due, cohort performance, concentration limits, treasury/cash liquidity and reconciliation SLAs.
- Regulatory report generation based on actual institution licence; export templates are versioned and signed off by compliance.
- Scale: read replicas where needed, partition/archival strategy for append-only journals, performance budgets, DR drills and privacy-preserving observability.

### 10.3 Advanced AI (human governed)

- Ghanaian English voice interface, followed by Twi, Ga and Ewe only after speech accuracy, safety and language QA.
- Fraud anomaly **alerts** and investigator case management; no automatic account seizure solely from generative output.
- Repayment risk/credit assistance with evaluation, explainability, fairness monitoring and human credit decisions.
- Reconciliation copilot suggests source matches; independent checker authorizes journal posting.
- Merchant cash-flow and financial education insights with explicit estimates and data provenance.
- **Prohibited AI actions:** autonomous disbursement, loan approval/rejection, rate changes, account balance mutation, ledger posting, reversing settled transactions or identity approval.

---

## 11. Service Boundaries and Folder Structure

Suggested Python modular monolith:

```text
backend/
  app/
    main.py
    api/v1/
      auth.py customers.py kyc.py savings.py collections.py
      loans.py repayments.py reconciliation.py receipts.py
      staff.py admin.py governance.py reports.py
    core/
      config.py security.py permissions.py errors.py logging.py
    domain/
      users/ customers/ products/ savings/ susu/ loans/
      collections/ cash/ approvals/ ledger/ reporting/ audit/
    models/
    schemas/
    repositories/
    services/
    integrations/
      identity/ payments/ messaging/ ai/   # interfaces only in Phase 1
    workers/                    # enable when needed by phase
    tests/
      unit/ integration/ contract/ security/ ledger/ load/
  alembic/
  scripts/
  pyproject.toml
  Dockerfile
```

Modules communicate through typed service boundaries and transactional domain operations, not cross-module direct balance mutations. Add adapters incrementally for providers in Phase 2. Database migration must preserve Phase 1 financial history and stable customer/transaction IDs.

---

## 12. Reliability, Performance, and Acceptance Targets

**These are proposed engineering targets, not measurements of an existing service.**

| Requirement | Phase 1 proposed acceptance |
|---|---|
| Availability | Pilot target 99.5% monthly after environment/operations are in place |
| Standard API response | p95 < 500 ms for typical authenticated GETs under agreed pilot load, excluding long-running exports |
| Financial POST | Idempotent; response includes durable state and reference; no duplicate posting on retries |
| Data consistency | 100% balanced posted journal entries; zero unexplained posting discrepancies |
| Role isolation | 100% critical authorization and cross-user/assignment tests pass |
| Daily close | All unresolved pending cash collections visible as exceptions, not silently treated as money received |
| Backups | Automated encrypted backups and successful restore demonstration |
| Performance testing | Pilot load scenarios defined by expected customers/officers; do not invent throughput claims |
| Security | No critical/high unresolved findings at go-live; reviewed threat model, secrets and access controls |
| API documentation | Versioned OpenAPI with examples; matching frontend contract tests |

### 12.1 Critical acceptance scenarios

1. Customer A requests Customer B's savings record using its UUID → access denied or scoped 404.
2. Field Officer A searches for a non-assigned customer → no results and direct fetch blocked.
3. Staff creates a GH₵50 collection → returns `pending_reconciliation`; savings posted balance does not change.
4. Another authorised checker reconciles the valid collection → one balanced journal posts; receipt becomes final.
5. Same collection POST repeats with same idempotency key → returns original collection, no duplicate entry.
6. Attempt to reuse key with changed amount → conflict; no posting.
7. Maker attempts self-checker approval → forbidden.
8. Manager attempts to approve a loan above delegation limit → forbidden or escalated, not silently accepted.
9. Admin edits a product's future terms → existing loan contracts and schedules remain immutable.
10. Super Admin tries to update a customer ledger balance via API → no such generic mutation endpoint.
11. Pending repayment or cash handover appears in summaries but not as reconciled customer account funds.
12. No Phase 1 execution path calls SMS, OTP, WhatsApp, NIA, MoMo, AI or offline sync integrations.
13. Simultaneous duplicate reconcile calls → exactly one post, one idempotent confirmation.
14. A reversal generates a new linked correcting journal and preserves original receipt/history.
15. Audit history identifies who changed a privilege or approved a financial action, and when.
16. Loan quote, agreement and posted schedule match the same stored product version and exact calculations.
17. KYC result remains `verified_manual`, not misrepresented as `verified_nia`.
18. Sandbox environment cannot send real money or access production provider credentials.

### 12.2 Testing layers

- Unit tests: calculations, business rules, permission predicates, schedule rounding, state machines.
- Integration tests: transactional posting, locking, duplicates, expiry, PostgreSQL constraints, reconciliation.
- API contract tests: OpenAPI, validation, error codes and frontend DTOs.
- Security tests: privilege escalation, object-level access, credential reset, CSRF, injection, file upload and log redaction.
- Property-based financial tests: journal balance, allocation conservation, amount precision, reversal correctness.
- End-to-end tests: customer signup to staff KYC, collection through posting, loan request to activation, reports.
- Production readiness: restore drill, observability alerts, rate limits, secret isolation, migration rollback plan.

---

## 13. Implementation Milestones and Deliverables

### Milestone 1 — Foundation

Repository, FastAPI app, PostgreSQL schema/migrations, environments, auth/session/permissions, one seeded branch, user lifecycle, API error contract, OpenAPI, CI and test setup.

### Milestone 2 — Customers and manual KYC

Customer records, officer assignments, protected document storage, manual KYC review, profile and customer directories, audit.

### Milestone 3 — Savings and field collections

Savings products/versions, accounts, susu schedules, online cash acknowledgement, handover, independent reconciliation, ledger posts, receipts and statements.

### Milestone 4 — Loans and repayments

Loan products/quotes, application lifecycle, manager decisions, separate disbursement authorisation, contractual schedule, repayment collection and allocation.

### Milestone 5 — Branch management and reporting

Manager/Admin/Super Admin APIs, permission/limit policy, daily reports, statement exports, audit dashboard and reconciliation exceptions.

### Milestone 6 — Hardening and frontend integration

Frontend contract tests, access/finance invariants, security review, backup restore rehearsal, demo dataset, performance tests and operational documentation. Feature gates for Phase 2/3 remain OFF.

**Backend handoff package:** source code, OpenAPI spec, Alembic migrations, ERD, permission matrix, transaction state diagrams, seed/demo fixtures, test reports, `.env.example`, deployment/runbook, backup/restore manual, and an integration contract for the frontend team.

---

## 14. Open Decisions Before Real-Money Production

1. Confirm whether OTUS is a licensed institution, plans licensing, or will use a licensed financial partner; identify which financial products and operations are permissible.
2. Define approved chart of accounts, GL product mappings, cash-custody stages, interest/fee policy, allocation waterfall, reversal controls and closing process with finance professionals.
3. Define loan limits, durations, fees, interest methods, penalties, regulatory/customer disclosures and minimum customer eligibility.
4. Specify manager approval ceilings, independent checker staffing and what happens when no checker is available.
5. Choose whether customer withdrawals are **requests only** in Basic or supervised in-person withdrawals, depending on authorisation.
6. Confirm exact Phase 1 account recovery process without SMS/OTP and customer identifiers required for registration.
7. Define document storage locality, retention, customer consent, legal hold and applicable data protection obligations.
8. Select authorised NIA/payment/messaging/credit-bureau providers for Phase 2, without assuming sandbox access or pricing.
9. Determine reporting templates, tax/accounting standards and periodic compliance reporting for the actual regulated model.
10. Agree traffic/load, operating budget, backup objectives and release approval signatories.

---

## 15. Final Build Directive to AI/Engineering Agent

**Implement Phase 1 first and only.** Deliver one secure **online-only, single-branch FastAPI + PostgreSQL backend** supporting the six specified roles and approved Basic routes/workflows. All financial records must be auditable, exact, balanced and subject to independent reconciliation. Use sandbox/demo money until regulatory and financial operating conditions are confirmed. Do not include functional SMS, OTP, WhatsApp, AI, offline sync, NIA, MoMo or multi-branch services in Phase 1. Keep modular interfaces so Phase 2 and Phase 3 can be introduced safely without changing ledger history or breaking existing frontend APIs.

**Brand/UI note:** The approved OTUS green logo and the frontend PRD's **60% neutral / 30% supporting / 10% green accent** allocation apply to frontend presentation; the backend should expose semantic status fields and stable identifiers, **not hard-coded UI colour hex values**.
