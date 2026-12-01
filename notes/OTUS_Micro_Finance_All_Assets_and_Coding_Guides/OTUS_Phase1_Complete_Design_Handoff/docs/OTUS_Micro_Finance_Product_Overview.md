# OTUS MICRO FINANCE
## Product Overview and Phased Feature Catalogue

**Document type:** Product overview / roadmap  
**Version:** 1.1  
**Date:** 23 November 2026  
**Platforms:** Responsive web application and installable mobile Progressive Web App (PWA)  
**Proposed stack:** React + TypeScript + Tailwind CSS; FastAPI (Python); PostgreSQL  
**Brand direction:** Deep green, lighter green/teal accents, clean white surfaces; use the approved OTUS Micro Finance logo without redesigning it.

---

## 1. Executive Overview

OTUS Micro Finance is a proposed Ghana-focused microfinance PWA that helps customers manage savings and susu contributions, apply for loans, see repayment schedules, and review financial records. It also supports staff handling collections, customer servicing, approvals, and reporting through one shared platform.

**Delivery principle:** Build **Phase 1 — Basic** as a tightly scoped single-branch, online-only MVP; introduce integrations and operational expansion in **Phase 2 — Intermediate**; and deliver advanced products, institutional scale and sophisticated analytics in **Phase 3 — Advanced**. AI is a cross-cutting roadmap starting in Phase 2, not a separate Phase 1 feature.

**Regulatory boundary:** Building the software does not authorise OTUS to accept deposits, issue loans, operate wallets, or move customer money. Enable real-money financial products only under the appropriate Bank of Ghana authorisation and/or a suitable licensed partner agreement. Ghana Card verification and other regulated integrations require approved onboarding. Until then, use mock identity verification and simulated financial transactions in development.

## 2. Development Phases at a Glance

| Phase | Main goal | Branches | External integrations | AI | Offline |
|---|---|---:|---|---|---|
| **Phase 1 — Basic (MVP)** | Customer, savings, susu, loans, collections and core reporting | **1** | No SMS/OTP, WhatsApp, NIA API or MoMo API | **None** | **None** |
| **Phase 2 — Intermediate** | Scale service and automate workflows | Multiple branches | SMS/OTP, WhatsApp, NIA verification, MoMo/payment integrations, credit bureau as approved | Introductory AI capabilities | Field-officer drafts/sync |
| **Phase 3 — Advanced** | Expand product range and institutional operations | Multi-region | Partner APIs, USSD and additional authorised payment/financial integrations | Advanced AI optional | Enhanced resilience |
| **AI roadmap — begins Phase 2** | Layer intelligent assistance over validated financial records | As needed | Model providers and approved speech/data systems | Customer support, staff copilot, analytics | Does not bypass transaction controls |

> **Basic-stage exclusions are explicit:** no SMS, OTP, WhatsApp, AI, offline operation, automated NIA biometric API, automated MoMo API, or multi-branch management. Basic registration uses credentials plus a secure recovery process; stronger verification belongs to Intermediate. Internal activity logs and secure authentication remain mandatory.

---

## 3. Phase 1 — Basic MVP (Single Branch)

### 3.1 User Roles (Six)

1. **Customer:** Accesses only their own account, savings, applications, repayment schedules and history.
2. **Field Officer:** Registers assigned customers, records online collections and repayment activity, and views their own daily totals.
3. **Staff:** Serves customers at the branch and enters permitted transactions/applications.
4. **Manager:** Oversees branch operations, reviews applications, approves financial actions within delegated limits and checks collections.
5. **Admin:** Handles customer/staff administration, approved product configuration and reporting; cannot silently alter balances or approve their own adjustments.
6. **Super Admin:** Governs accounts, permissions, institution-wide settings and audit oversight; does not bypass maker-checker financial controls.

**Role boundaries:** Admin and Manager are separate. Super Admin is a separate governance role. All permissions should be enforced server-side.

### 3.2 Basic Customer PWA (Features 1–6)

| # | Feature | Minimum scope |
|---:|---|---|
| 1 | Registration and login | Register using phone/email as an identifier and password; secure sessions and account recovery; **no OTP/SMS** |
| 2 | Customer profile | Contact details, address, occupation, next of kin and staff-reviewed identification records |
| 3 | Customer dashboard | Current ledger-backed savings summary, active loans, instalments due and recent activity |
| 4 | My savings and susu | View contribution plan, confirmed deposits, balance and withdrawal status |
| 5 | My loans | Submit basic application, view application status, approved loan and repayment schedule |
| 6 | Transaction history | View dated deposits, withdrawals, repayments, statuses and transaction references |

### 3.3 Basic Staff / Field Officer PWA (Features 7–11)

| # | Feature | Minimum scope |
|---:|---|---|
| 7 | Customer registration | Enter customers and required records at the branch or during field visits while online |
| 8 | Customer directory | Search and view only permitted or assigned customer records |
| 9 | Savings/susu collections | Enter contributions and issue receipts or provisional acknowledgements as applicable |
| 10 | Loan repayment recording | Enter repayments through controlled workflows; do not silently edit balances |
| 11 | Daily collections summary | Officer-specific totals, cash handover status and unreconciled items |

**Field rule:** The Basic PWA requires connectivity. Cash received by an officer is a pending/unreconciled collection until confirmed; the customer's final balance must reflect reconciled financial records.

### 3.4 Basic Manager Dashboard (Features 12–15)

| # | Feature | Minimum scope |
|---:|---|---|
| 12 | Branch overview | One-branch customer totals, collections, savings and loan metrics |
| 13 | Loan review and approval | Review applications and approve/reject within configured limits, separate from initiation |
| 14 | Collections monitoring | Monitor staff activity, overdue repayments and handover discrepancies |
| 15 | Daily branch reports | Daily activity, collections, outstanding loans and reconciliation exceptions |

### 3.5 Basic Admin Dashboard (Features 16–20)

| # | Feature | Minimum scope |
|---:|---|---|
| 16 | Customer management | Create/update profiles, review duplicates, deactivate under policy |
| 17 | Staff management | Create/manage ordinary staff and field-officer accounts; not privileged owner roles |
| 18 | Savings and loan records | Organise account and application records; adjustments require permission and approvals |
| 19 | Product settings | Configure approved savings/susu and loan types, rates, terms and fees with audit history |
| 20 | Basic reports | Customer registers, savings, loans, contributions, repayments and exception exports |

### 3.6 Basic Super Admin Dashboard (Features 21–25)

| # | Feature | Minimum scope |
|---:|---|---|
| 21 | System overview | Single-branch institution-wide operational status |
| 22 | Manager/admin accounts | Create, deactivate and assign privileged accounts |
| 23 | Permissions and limits | Configure role permissions and approval thresholds |
| 24 | System configuration | Basic institution details, receipt numbering and operational defaults |
| 25 | Audit and oversight | View immutable activity records, sensitive changes and approval history |

### 3.7 Basic Core Services (Mandatory Infrastructure, Not Extra Product Modules)

- Authentication using securely hashed passwords; safe session and recovery mechanisms; no SMS/OTP dependency.
- Server-side role-based access control and scoped customer access.
- Double-entry ledger for financial transactions, immutable journal history and correcting entries for reversals.
- Transaction references, idempotency, posting states and prevention of duplicate postings.
- Maker-checker approvals for sensitive operations, including adjustments and disbursement instructions.
- Cash collection and branch reconciliation records; distinguish provisional from confirmed funds.
- Secure database, encrypted connections, protected backups, audit logs and activity monitoring.
- Basic staff-reviewed identification data and document handling; **no direct NIA API in Basic**.
- Responsive web interface, installable PWA shell and online-only transactions; **no offline cache of financial records**.
- A development/sandbox mode using synthetic customers, sample loans and simulated payments.

### 3.8 Basic Navigation

**Customer mobile:** Home · Savings · Loans · Transactions · Profile.  
**Field officer:** Dashboard · Customers · Collections · Repayments · Daily Summary.  
**Staff:** Dashboard · Customers · Savings · Loans · Transactions.  
**Manager:** Overview · Loan Approvals · Collections · Reports.  
**Admin:** Overview · Customers · Staff · Products · Reports.  
**Super Admin:** Overview · Privileged Users · Roles/Permissions · Configuration · Audit Logs.

Navigation should only show functions each user is actually authorised to perform.

### 3.9 Basic Acceptance Criteria

- One branch is fixed in system configuration; no branch creation or interbranch transfers.
- Each of the six roles has only its defined permissions.
- Customer can register, sign in and see only their own records without an SMS/OTP step.
- Staff can enter customers, savings contributions and loan applications while online.
- Manager can review loan applications and approve only within assigned limits.
- Reconciled transactions post correctly to a balanced double-entry ledger.
- Reports reconcile with ledger data and retain transaction references.
- No SMS, WhatsApp, AI, offline sync, NIA API or MoMo API is required for the MVP to run.
- Real financial operations are not activated before applicable approvals and arrangements.

---

## 4. Phase 2 — Intermediate (Operational Expansion)

### 4.1 Security and Identity

- SMS OTP for registration, step-up verification or account recovery.
- Stronger account recovery and risk-based login verification.
- Supported device biometrics/passkeys for sign-in (not a substitute for national identity verification).
- Approved NIA Ghana Card/biometric verification API, subject to eligibility, cost and technical contract.
- Improved customer identity workflows and KYC review queues.

### 4.2 Communication and Customer Support

- SMS transaction confirmations and repayment reminders.
- WhatsApp Business integration for support, secure links and permitted notifications.
- In-app alerts, complaint/ticket management and support escalation.
- Notification preferences, opt-outs and message delivery tracking.

### 4.3 Payments and Reconciliation

- Integration with authorised MoMo/payment providers for collections and, where authorised, disbursements.
- Automatic payment callbacks/webhooks, idempotent processing and settlement reconciliation.
- Failed-payment and refund workflows, provider statements and exception management.
- Bank account/settlement integrations via relevant approved partners.

### 4.4 Branch and Field Operations

- Multi-branch setup, staff assignment, branch dashboards and consolidated reporting.
- Field-officer route planning, customer assignment and performance tracking.
- Offline **drafts** of visits and non-final collection records, with secure synchronisation.
- Cash handover and reconciliation improvements, discrepancy review and supervisory controls.

### 4.5 Expanded Savings and Lending

- Goal savings, scheduled contributions and group savings, where authorised.
- Group lending, guarantor workflows, collateral records and salary-backed loan products.
- Loan restructuring, partial/early repayment and repeat-borrower applications.
- Credit bureau integrations where permitted or required.
- Enhanced repayment reminders and collection case management.

### 4.6 Reports and Oversight

- Branch comparisons, collection productivity and portfolio-at-risk dashboards.
- Advanced financial statements and performance reporting.
- Stronger fraud/AML alerts and compliance case workflows.
- Product-level profitability and customer service reporting.

### 4.7 Introductory AI (Introduced Here, Not in Basic)

- AI customer FAQ and financial product explainer.
- AI loan-application guidance and missing-information checks.
- AI financial education in Ghanaian English, with verified calculations supplied by backend systems.
- Human-reviewed document extraction and staff case summaries.

---

## 5. Phase 3 — Advanced (Institutional Scale)

### 5.1 Financial Products and Distribution

- SME and merchant financing workflows with verified business information.
- Expanded authorised deposit products, fixed/goal products and more flexible schedules.
- USSD access for supported basic customer actions via an approved provider.
- Merchant/partner portals and permissioned external APIs.
- Additional permitted payment types and biller services through approved providers.

### 5.2 Institutional Operations

- Multi-region oversight, advanced financial consolidation and regulatory reporting.
- Sophisticated loan provisioning, arrears and credit portfolio analysis.
- Automated treasury/settlement workflows with controlled approvals.
- Advanced cash operations, audit evidence packs and exception workflows.
- High-availability infrastructure, recovery rehearsals and performance optimisation.

### 5.3 Personalisation and Accessibility

- Multilingual interfaces and support (e.g., Twi, Ga, Ewe) after linguistic and usability testing.
- Customer financial planning, budgeting and savings insights.
- Accessibility optimisations and support for low-bandwidth devices.

---

## 6. AI Roadmap (Starts in Phase 2, Expands in Phase 3)

AI is an **assistive layer**, not a source of record and not an autonomous authority over funds.

| AI capability | Earliest phase | User | Guardrail |
|---|---|---|---|
| Customer FAQ/product assistant | Phase 2 — Intermediate | Customer | Answers from approved product content |
| Loan application guide | Phase 2 — Intermediate | Customer | No promises of approval |
| Financial education assistant | Phase 2 — Intermediate | Customer | Calculation and fee data from trusted backend |
| Document extraction | Phase 2 — Intermediate | Staff | Human review; cannot replace approved NIA verification |
| Staff loan officer copilot | Phase 2 — Intermediate | Loan staff | Evidence-backed summaries, no automatic decisions |
| Smart reminder suggestions | Phase 2 — Intermediate | Staff | Consent, appropriate frequency, human-configured rules |
| Ghanaian English voice assistant | Phase 2–3 | Customer | Test accent and accessibility; authentication before account data |
| Twi/Ga/Ewe voice and text support | Phase 3 — Advanced | Customer | Translation quality testing and human escalation |
| Fraud anomaly detection | Phase 3 — Advanced | Risk team | Alerts for investigation, not automatic punishment |
| Repayment risk analysis | Phase 3 — Advanced | Credit team | Explainable, monitored models, fair lending reviews |
| Business cash-flow assistant | Phase 3 — Advanced | Customer/loan staff | Verified source data, disclosures and uncertainty |
| Branch performance forecasting | Phase 3 — Advanced | Manager | Forecasts labelled as estimates |
| Reconciliation copilot | Phase 3 — Advanced | Finance team | Suggestions only; no unapproved ledger postings |
| Portfolio intelligence | Phase 3 — Advanced | Risk/leadership | Access-controlled analytics and ongoing validation |

**Never delegate to generative AI alone:** Final loan approval/rejection, disbursements, balance changes, ledger postings, fee/rate changes, reversals, customer identity approval or critical fraud decisions.

---

## 7. Technical Architecture and Upgrade Strategy

### Frontend

- Customer-first responsive PWA built with **React + TypeScript + Tailwind CSS**.
- Separate role-aware dashboard routes for field officer, staff, manager, admin and super admin.
- Shared design system using the approved OTUS visual identity.
- PWA installability; Basic requires online access for all business operations.

### Backend

- **FastAPI** modular monolith: Auth & Roles, Customers, KYC Records, Savings/Susu, Loans, Collections, Ledger, Approvals, Reports, Audit.
- **PostgreSQL** with well-defined tables, foreign keys, unique references and immutable journal entries.
- Transactional posting, idempotency keys and strict financial invariants.
- Future provider adapters: identity, SMS, WhatsApp, payments, AI; keep them disabled in Basic.

### Core data entities (illustrative)

`users`, `roles`, `permissions`, `customers`, `customer_documents`, `staff_assignments`, `savings_products`, `savings_accounts`, `susu_plans`, `collections`, `loan_products`, `loan_applications`, `loans`, `loan_installments`, `repayments`, `ledger_accounts`, `journal_entries`, `journal_lines`, `approvals`, `cash_handovers`, `audit_events`.

Add `branches` and branch-linked reporting in Intermediate; Basic may have a single immutable default branch record for future migration.

### Financial integrity principles

1. Ledger entries must balance; never use a manually editable number as the system of record for customer money.
2. Keep pending, confirmed, reversed and failed states distinct.
3. Reversals create traceable offsetting entries; do not delete transaction history.
4. Enforce maker-checker for sensitive adjustments and disbursements.
5. Separate operational cash collection from reconciled customer funds.
6. Never expose customer data in public caches or unauthorised AI prompts.

---

## 8. Suggested Build Sequence

1. **Phase 1 — Design foundation:** brand assets, role-based navigation, responsive screens and UX flows.
2. **Phase 1 — Backend foundation:** authentication, permissions, audit, customer records and financial ledger.
3. **Phase 1 — Basic business modules:** savings/susu, loans, collections, repayments, manager approvals and reports.
4. **Phase 1 — Single-branch sandbox pilot:** synthetic customers, simulated transactions, reconciliation and security testing.
5. **Phase 2 — Intermediate integrations:** OTP, NIA, WhatsApp, payment partners, field offline drafts, multi-branch and introductory AI—only after commercial and compliance prerequisites are resolved.
6. **Phase 3 — Advanced expansion:** institutional reporting, expanded approved financial products, multilingual AI and partner channels.

## 9. Open Business Decisions

- Is OTUS an already authorised financial institution, seeking a licence, or initially partnering with a licensed institution?
- Which savings and loan products are legally in scope for the first production deployment?
- Who records cash and who confirms it has been reconciled?
- What financial approval limits will apply to Manager, Admin and Super Admin roles?
- What loan pricing, repayment periods and collections policies have been formally approved?
- Which external providers will support NIA verification, payments, messaging and other integrations in Intermediate?

**Document status:** Product planning overview, not legal or regulatory approval. Confirm the operating entity's authorisation and current Ghanaian financial-sector requirements before production transactions.
