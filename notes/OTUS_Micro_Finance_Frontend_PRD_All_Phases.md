# OTUS MICRO FINANCE — FRONTEND PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Version:** 1.1 · **Date:** 23 November 2026  
**Status:** Implementation-ready frontend specification / product planning; not regulatory approval  
**Product:** OTUS Micro Finance — responsive website and installable Progressive Web App (PWA)  
**Scope:** Phase 1 — Basic; Phase 2 — Intermediate; Phase 3 — Advanced; AI roadmap begins Phase 2  
**Reference artifacts:** Uploaded approved OTUS Micro Finance green logo; uploaded 30-second “UI COLOR palatte rules” video; `OTUS_Micro_Finance_Product_Overview.md` v1.1  
**Frontend stack:** React + TypeScript + Tailwind CSS; React Router; TanStack Query; React Hook Form + Zod; accessible component primitives; service-worker-based install shell only in Phase 1.  
**Backend interface (separate project):** FastAPI + PostgreSQL; backend is authoritative for balances, roles, workflow state and posting.

---

## 1. Executive Product Summary

OTUS Micro Finance is a Ghana-focused, mobile-first microfinance PWA where customers can review savings/susu contributions, submit loan applications, see repayment schedules and inspect their financial history; authorised staff and field officers enter collections and service customers; a Manager supervises financial operations; an Admin manages operational setup; and a Super Admin governs privileged access and audit oversight.

### Product principles

1. **Phase-gated:** No feature from Phase 2 or 3 appears as a functional Phase 1 control. Do not advertise non-implemented actions as available.
2. **Single-branch Phase 1:** One configured branch, no branch picker, branch switcher, interbranch transfers or branch creation UI.
3. **Online only Phase 1:** No offline collections, sync queue, cached customer records or offline-write promise. PWA is installable but operational actions require internet.
4. **No Phase 1 SMS, OTP, WhatsApp, AI, NIA API or MoMo API.** Authentication uses secure credentials and a controlled non-SMS recovery process. Staff manually review ID records; simulated transactions in development.
5. **Financial integrity visible in UX:** Pending vs reconciled vs posted status; permissions and approvals; immutable transaction history; proper receipts and references. Do not render guessed balances.
6. **Mobile first, desktop-capable:** One visual design system with different navigation arrangements and access boundaries per role.
7. **Ghana-grounded:** Ghana cedi `GH₵`, local phone formatting, Ghanaian names/examples, low-bandwidth tolerance, clear savings and susu vocabulary, date/time with `Africa/Accra` locale display.
8. **Accessible, calm finance design:** The green logo drives the palette but green is not painted over every surface.
9. **Regulatory dependency:** Real lending, deposit-taking, custody and payment operations require suitable Bank of Ghana authorisation/partner arrangements; demo mode must be clearly labelled and must never be confused with real money.

### Goals
- Allow a customer to understand their savings, loan and repayment situation in under 15 seconds.
- Allow a field officer or teller to enter a collection while online with explicit confirmation and an auditable receipt status.
- Make financial approval responsibilities obvious to Manager versus Admin versus Super Admin.
- Keep Phase 1 small, stable and extendable without redesigning navigation for Phase 2 and 3.

### Non-goals in Phase 1
- Multiple branches, SMS, OTP, WhatsApp, chatbot, AI, offline records, automated Ghana Card checks, automated mobile-money APIs, biometric onboarding, group products, credit scoring, USSD, trading/investment features, or autonomous credit approval.

---

## 2. Colour Design Rules — Derived from Uploaded Video

The provided ~30-second video is a **UI colour-system tutorial**, not an OTUS app demo. Its visible guidance is:

- **Step 1:** “Never pick one hex. Build a scale.” A colour family must include light and dark steps.
- **Step 2:** “Name them by job, not by value.” Semantic roles include `bg.surface`, `text.primary`, `brand.primary`, `status.error`.
- **Step 3:** “Balance it: 60·30·10.” Dominant neutral, secondary surfaces and restrained accent use.
- **Step 4:** “Always check contrast.” The video contrasts unreadable vs readable text examples.
- **Step 5 / one extra:** “Instant dark mode.” The same semantic tokens map to dark values without manually recolouring each component.

**Implementation note:** Video accent colours are illustrative teal colours; OTUS must instead use **the approved logo's deep green, emerald green and bright lime** as the brand family. The exact hexes below are a practical digitised design proposal based on the displayed logo, not a claim that the original designer supplied brand hex codes. Validate and freeze them after visual sign-off.

### 2.1 OTUS approved-logo mapping

- Wordmark `TUS`: rich/deep forest green, approx. `#014F01` to `#075B28`.
- Emblem O: deep forest green to emerald gradient.
- Pixel blocks / inner swoosh: vibrant green to fresh lime green.
- Canvas in approved asset: clean white/off-white.
- **Never redraw, stretch, rearrange, or add unsupported marks to the logo.** Provide both light/dark-compatible versions only with approved artwork. If only a white-background asset is available, place it on a white container and preserve its original appearance.

### 2.2 Proposed green scale (Tailwind-style)

| Token | Hex | Purpose |
|---|---|---|
| `otus.50` | `#F0FAF3` | Soft tinted surface |
| `otus.100` | `#DCF5E2` | Hover and soft success background |
| `otus.200` | `#B7EBC6` | Light separators and progress tracks |
| `otus.300` | `#86DBA0` | Chart accents, not small text on white |
| `otus.400` | `#44BF74` | Illustration accents |
| `otus.500` | `#169C58` | Emerald brand supporting colour |
| `otus.600` | `#087C45` | Hover/medium green |
| `otus.700` | `#075B38` | **Primary button** and selected navigation |
| `otus.800` | `#06472F` | Darker button hover / headings |
| `otus.900` | `#053524` | Deep forest shade |
| `otus.950` | `#032219` | Deepest shade |

| Token | Hex | Purpose |
|---|---|---|
| `lime.50` | `#F6FCE9` | Gentle highlight |
| `lime.100` | `#E7F7C3` | Soft accent background |
| `lime.300` | `#A9E84D` | Progress / emblem flourish |
| `lime.500` | `#73C91B` | Accent on dark surfaces; sparingly |
| `neutral.0` | `#FFFFFF` | Cards |
| `neutral.50` | `#F8FAF9` | App background |
| `neutral.100` | `#F1F5F2` | Secondary background |
| `neutral.200` | `#E1E8E3` | Borders |
| `neutral.500` | `#66756C` | Secondary text, verify contrast |
| `neutral.700` | `#35473D` | Body secondary dark |
| `neutral.900` | `#14251B` | Primary text |
| `danger.600` | `#B42318` | Errors; not green |
| `warning.700` | `#8A5100` | Caution / pending |
| `info.700` | `#1457A3` | Information or processing |

### 2.3 Mandatory semantic tokens

**Do not put arbitrary raw hex values into individual page components.** Build semantic CSS variables and connect them to Tailwind utilities.

| Semantic name | Light | Dark | UI job |
|---|---|---|---|
| `bg.canvas` | `#F8FAF9` | `#0E1713` | Overall page |
| `bg.surface` | `#FFFFFF` | `#17231D` | Cards / sheets |
| `bg.subtle` | `#F1F5F2` | `#1F3026` | Secondary surfaces |
| `text.primary` | `#14251B` | `#F4FAF6` | Important headings and body |
| `text.secondary` | `#526458` | `#CBD9CF` | Supporting text |
| `border.default` | `#DDE7DF` | `#385145` | Input and card borders |
| `brand.primary` | `#075B38` | `#75DB9C` | Brand controls (dark mode uses dark button fill plus readable white label as needed) |
| `brand.onPrimary` | `#FFFFFF` | `#04271A` | Text on primary accent in respective mapping |
| `brand.subtle` | `#F0FAF3` | `#1E3B2A` | Selected panel background |
| `focus.ring` | `#087C45` | `#A9E84D` | Keyboard focus |
| `status.success` | `#087C45` | `#75DB9C` | Confirmed, posted |
| `status.warning` | `#8A5100` | `#FFD17E` | Pending / unreconciled |
| `status.error` | `#B42318` | `#FFA69E` | Failed / validation error |
| `status.info` | `#1457A3` | `#8CBDFC` | Processing |

**Dark-mode caution:** State-specific foreground/background pairings must be tested; do not blindly apply `brand.onPrimary` to light-mode button colours in dark mode. Define component tokens (`button.primary.bg`, `button.primary.fg`, `button.primary.hover`) separately.

### 2.4 Mandatory 60% / 30% / 10% colour allocation system

The uploaded reference video explicitly teaches **“Balance it: 60-30-10 — Dominant neutral · secondary · accent.”** Treat the percentages as **approximate share of visible interface area in a representative viewport**, not as the number of CSS variables, components, text characters or colours used. This is a practical visual-composition target, not a rigid pixel-perfect rule for every error dialog or narrow mobile screen.

| Share of visible UI | Category | Approved OTUS palette | Use on screen | Restrictions |
|---|---|---|---|---|
| **60%** | **Dominant / base neutral** | `bg.canvas` `#F8FAF9`, `bg.surface` `#FFFFFF`, `neutral.0`, neutral whitespace | Page backgrounds, main content canvas, form backgrounds, white cards, large reading areas | Do not fill this majority with dark green, gradients or lime. Keep financial information readable and uncluttered. |
| **30%** | **Secondary / supporting surfaces** | `bg.subtle` `#F1F5F2`, `brand.subtle` `#F0FAF3`, restrained neutral borders `#DDE7DF` | Sidebar/navigation container, grouped sections, alternate table rows, filter bars, secondary cards, selected but low-emphasis panels | Use mostly very pale green-grey. Deep green is *not* the default for every sidebar or dashboard card. |
| **10%** | **Brand / accent / attention** | `brand.primary` `#075B38`, supporting emerald `#169C58`, rare lime `#73C91B` | Primary CTAs, active navigation marks, progress accent, small icon badges, focused controls, a compact brand balance-card or header accent | Lime is a small highlight **within** the 10%, not an additional 10%. Use green to guide attention, not decorate every component. |

**Important exception:** Text, thin dividers, input outlines and semantic status colours are dictated first by clarity and contrast; do not recolour overdue/failed statuses green merely to hit the target. The 60/30/10 split applies primarily to **large-area backgrounds, panels and emphasis regions**. Status colours such as amber/red/blue are purpose-driven and should remain visually restrained.

#### 2.4.1 Screen-level allocation examples (light mode)

| Screen or layout | 60% dominant base | 30% supporting layer | 10% accents |
|---|---|---|---|
| Customer home | White/off-white canvas and transaction list | Pale-green-grey savings/loan summary sections | Primary Save/Repay buttons, active tab, small progress indicators |
| Customer savings / susu | White contribution ledger and calendar | Light-grey filters, schedule cards, info sections | Contribute action and selected dates/progress |
| Customer loans / application | White form fields and reading areas | Muted form-step grouping and help panels | Continue/Apply actions and step completion indicator |
| Manager / Admin / Super Admin | White content and reports | Pale neutral sidebar, filters, metric-card backgrounds | One primary action, selected nav rail, chart emphasis |
| Field officer mobile | White assigned-customer list | Light neutral search/filter and daily-total containers | Record contribution CTA, active assignment state |
| Login / registration | Predominantly white page or form | Light tinted illustration or info side-panel | Sign-in button, tiny logo accent, focus ring |

#### 2.4.2 Screen checks and implementation rules

1. For each primary Figma frame, audit a **representative viewport screenshot**, including mobile (~390×844), tablet (~768×1024), desktop (~1440×900). Classify the **large coloured surface regions** as dominant / secondary / accent and visually assess whether they are approximately **60 / 30 / 10**; allow modest content-driven variation rather than forcing artificial blocks.
2. White cards over an off-white canvas count toward the **60% neutral group**; pale green-grey sidebar or filter surfaces toward **30% supporting**; green action buttons and compact highlights toward **10% accent**.
3. A dark-green balance or hero card is permitted as an accent focal point but **must not overwhelm the visible viewport**. If large, compensate by reducing other strong-green elements; if necessary, use a mostly neutral balance card with green text/details instead.
4. Only **one prominent primary CTA per view or action cluster**. Secondary actions should be outlined or neutral. Never make multiple competing buttons emerald or lime.
5. **Lime (`#73C91B`) should be a highlight of the brand share, not the entire accent allocation**: use mainly for progress, illustrations and small emphasis on sufficiently dark surfaces.
6. The approved OTUS logo keeps its real green shades and original artwork. Logo visibility is an identity exception, not a reason to paint large surrounding surfaces green.
7. Responsive layouts may shift distribution slightly when a desktop sidebar collapses into a mobile bottom nav; keep the hierarchy and overall restrained emphasis instead of trying to reproduce exact percentages of the desktop.
8. Run accessibility checks on actual foreground/background pairs, not percentages alone. Document screenshot-based visual QA for each major template.

#### 2.4.3 Dark-mode percentage mapping (same roles, different values)

Maintain the **same 60 / 30 / 10 visual roles** after a theme switch:

| Share | Dark-mode mapping | Typical surfaces |
|---|---|---|
| **60%** dominant | `bg.canvas` `#0E1713` and `bg.surface` `#17231D` | Main dark canvas, content cards, forms |
| **30%** secondary | `bg.subtle` `#1F3026`, `brand.subtle` `#1E3B2A` | Side navigation, grouped panels, secondary containers |
| **10%** accent | Accessible green `#75DB9C` for small highlights/links, deep-green filled buttons with white labels, rare lime focus `#A9E84D` | CTAs, current tab, focus, sparing charts/progress |

Dark mode must not become 60% bright green. Validate filled-button text separately; do not use a single `brand.primary` token uncritically for all hover, background and text states.

#### 2.4.4 Accessibility requirements (apply on top of 60/30/10)

- Do not use bright lime for small text on white. Never use colour alone for status; accompany with labels and icons.
- Minimum WCAG AA contrast: 4.5:1 normal text, 3:1 large text, 3:1 essential non-text UI components. Prefer 7:1 for sensitive data and small text where feasible.
- Focus indicator must be keyboard-visible. Test actual text size/weight and each foreground/background pair in light **and** dark modes.
- Default **light mode** for Phase 1, include dark mode theme framework and persisted preference only if affordable; functional user-facing theme switch can be Phase 2. Respect OS preference only after validating both themes.
- Green is brand, **not** a universal success indicator: loan overdue is red; pending collection is amber; processing is blue/neutral.

### 2.5 Example implementation tokens

```css
:root {
  --bg-canvas: #F8FAF9;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F1F5F2;
  --text-primary: #14251B;
  --text-secondary: #526458;
  --border-default: #DDE7DF;
  --brand-primary: #075B38;
  --brand-on-primary: #FFFFFF;
  --brand-subtle: #F0FAF3;
  --focus-ring: #087C45;
  --status-success: #087C45;
  --status-warning: #8A5100;
  --status-error: #B42318;
}
[data-theme="dark"] {
  --bg-canvas: #0E1713;
  --bg-surface: #17231D;
  --bg-subtle: #1F3026;
  --text-primary: #F4FAF6;
  --text-secondary: #CBD9CF;
  --border-default: #385145;
  --brand-primary: #75DB9C;
  --brand-on-primary: #04271A;
  --brand-subtle: #1E3B2A;
  --focus-ring: #A9E84D;
  --status-success: #75DB9C;
  --status-warning: #FFD17E;
  --status-error: #FFA69E;
}
```

---

## 3. Design System and UX Rules

### 3.1 Visual direction

**Professional Ghanaian fintech:** apply the mandatory **60% neutral / 30% supporting / 10% brand-accent** scheme from §2.4 across customer, field officer, manager, admin, and super admin interfaces: clean modern forms, friendly microcopy, crisp typography, neutral backgrounds, understated green. Avoid glassmorphism everywhere, luminous gradients on every card, oversized AI-looking banners, extreme rounding and decorative dashboards. Use brand gradient only in a hero balance card or a small highlight, not across all forms.

- Font: Inter or a similar legible sans-serif, fallback system font.
- Type scale: 12 caption / 14 secondary / 16 body / 20 section / 24–30 main heading / 32 primary balance; responsive and accessible.
- Spacing: 4px base; 8/12/16/24/32px rhythm; desktop grids with generous whitespace.
- Radii: input 10px, cards 14px, sheet 18px, buttons 10px. Consistent.
- Borders: 1px neutral; shadows only on elevated modals and occasional cards.
- Icons: consistent Lucide outline family; add visible labels to all critical actions.
- Touch target minimum 44×44px; use large numeric keypad where relevant.
- Currency: consistently `GH₵ 1,250.00`; separate visual mask/reveal from backend authorization.
- Time: user's GH locale with unambiguous day/month/year and `GMT` or local time in audit records.
- Financial figures use `font-variant-numeric: tabular-nums`; align amounts right in tables.
- No fake live state, fabricated customer balances or misleading “approved” badges.

### 3.2 Responsive layouts

| Viewport | Layout | Navigation |
|---|---|---|
| 320–599px | Single column, full-width forms, stacked info cards | Customer bottom nav; staff role-aware compact nav/menu |
| 600–1023px | Tablet two-column where useful | Collapsible side navigation |
| >=1024px | 12-column grid with fixed-width sidebar and content area | Desktop role-based sidebar and top utility bar |

Mobile: no dense tables without a list-card fallback; sticky primary action where appropriate; filters in bottom sheet. Desktop: tables, multi-column forms, filters, export and audit details. PWA install CTA is optional, nonblocking and never disguised as required account activation.

### 3.3 Shared components

`AppShell`, `BrandLogo`, `Sidebar`, `BottomNav`, `PageHeader`, `StatusBadge`, `MoneyAmount`, `BalanceCard`, `MetricCard`, `ActivityItem`, `TransactionTable`, `CustomerCard`, `LoanCard`, `SusuCalendar`, `ProgressBar`, `Timeline`, `FormField`, `CurrencyInput`, `DateInput`, `SearchBar`, `FilterDrawer`, `TablePagination`, `DocumentUpload`, `ReceiptPreview`, `ConfirmationDialog`, `ApprovalPanel`, `AuditTrail`, `ErrorState`, `EmptyState`, `Skeleton`, `ConnectionBanner`, `Toast`, `AccessibleModal`, `PermissionGate`.

Component states: loading, empty, success, error, disabled, pending approval, readonly, offline (online-only blocking screen), validation error, and unauthorized. Errors must be specific, reversible where possible and must not expose confidential data.

### 3.4 Writing and microcopy

Use **plain Ghanaian English** with respectful wording. Explain terms: “Susu contribution”, “Outstanding repayment”, “Pending confirmation”, “Cash received but not yet reconciled”. Do not imply an unapproved application is guaranteed a loan. For mistakes: “This contribution was saved for manager review; it is not yet reflected in the confirmed savings balance.”

---

## 4. User Roles, Route Boundaries and Permissions

**Six roles, each mapped to routes and API permissions**. No privilege can be granted by hiding/showing a UI button alone.

| Role | Customer records | Savings/repayments | Loan decision | Staff & configuration | Audit |
|---|---|---|---|---|---|
| Customer | Own only | Own read and requests | Apply/view own only | No | Own activity only |
| Field Officer | Assigned only | Record permitted online collections; provisional until reconciliation | Submit customer application | No | Own actions |
| Staff | Permitted branch records | Enter approved transactions; cannot self-approve restricted posts | Submit/review drafts only | No | Own actions |
| Manager | Branch records | Approve/reconcile within limits | Approve/reject within delegation | Operational oversight only | Branch read |
| Admin | Manage operational customer/staff records | View/organise records; not self-approve adjustments | Admin workflow only; no arbitrary financial decision | Ordinary staff, authorised products/settings | Scoped audit read |
| Super Admin | Governance read | Oversight; no unrestricted posting | No bypass of checker roles | Privileged users, access/limits, global config | Full governance read |

**Rules:** role-route guard, server-side authorization, redacted audit records, no access to unassigned customer accounts, no direct balance edits, privileged action confirmation. Separate manager financial approvals from admin configuration. Super Admin does not become cashier by default.

---

## 5. Phase 1 — Basic MVP (SINGLE BRANCH, ONLINE ONLY)

### 5.1 Phase 1 constraints

- Exactly **one branch**; default `branch_id` may exist in backend solely for future migration but no branch switch UI.
- **No SMS, OTP, WhatsApp, AI, offline sync, automated Ghana Card, MoMo API or multiple branches.**
- Registration by phone/email identifier plus password; password is not sent through SMS. Recovery via controlled support-assisted verification or pre-authorised secure recovery method (not SMS/OTP). Do not implement insecure email-only account takeover flows.
- Manual KYC review; staff-recorded cash and simulated/demo payments. If real operations are authorised, follow a formally approved cash/ledger process.
- User-facing PWA installable but server-required; show a blocking connection notice when network unavailable, never queue money-moving actions offline.

### 5.2 Customer screens and routes

| ID | Route | Screen | Primary UX |
|---|---|---|---|
| C01 | `/welcome` | Welcome / product intro | Logo, concise value proposition, Login / Register |
| C02 | `/register` | Register | Name, phone/email identifier, password, consent and submit |
| C03 | `/login` | Login | Identifier + password; secure feedback, support recovery |
| C04 | `/account-recovery` | Help with access | Controlled recovery instructions, no OTP |
| C05 | `/customer/home` | Dashboard | Savings summary, active loans, next instalment, recent activity |
| C06 | `/customer/profile` | Profile | Personal information, occupation, contact, KYC status |
| C07 | `/customer/savings` | My Savings | Savings plan(s), confirmed balance, contributions, withdrawal status |
| C08 | `/customer/savings/:id` | Savings details | Susu schedule, ledger-backed contribution list, receipt links |
| C09 | `/customer/loans` | My Loans | Loan list, apply CTA, status, outstanding schedule |
| C10 | `/customer/loans/apply` | Apply for loan | Product, amount, term, purpose, supporting details, review and submit |
| C11 | `/customer/loans/:id` | Loan details | Status, terms, due schedule, repayments, agreement access |
| C12 | `/customer/transactions` | Transactions | Date/type/status filter, records and reference numbers |
| C13 | `/customer/transactions/:id` | Receipt/detail | Date, reference, amount, type, status and authorised export/print |

**Customer onboarding flow:** welcome → register credentials → profile completion → staff KYC review status → allowed dashboard and feature availability. Do not show “verified by NIA” in Phase 1. Mark “Pending staff review” when applicable.

**Loan flow:** product select → enter loan amount/term → view **backend-calculated** indicative schedule + full disclosed fees → submit → pending manager decision → approved/declined with clear details → repayments and history if disbursed under authorised process.

**Savings flow:** dashboard → savings list → account/susu detail → contributions ledger → transactions/receipt. Phase 1 customer-initiated withdrawal may be a **request** awaiting staff approval, not automated bank/MoMo payout.

### 5.3 Field Officer screens

| ID | Route | Screen | Requirements |
|---|---|---|---|
| F01 | `/field/home` | Daily dashboard | Assigned customers, today recorded, pending reconciliation |
| F02 | `/field/customers` | Assigned directory | Search/sort; cannot see unrelated customers |
| F03 | `/field/customers/new` | Register customer | Contact/profile and staff-reviewed ID capture |
| F04 | `/field/collections/new` | New susu contribution | Customer, plan, amount, cash/payment method, confirm acknowledgement |
| F05 | `/field/repayments/new` | Loan repayment record | Loan reference, amount, payer, acknowledgement, review |
| F06 | `/field/daily-summary` | Daily summary | Collected, pending, reconciled, cash handover |

**Offline blocking:** if disconnected while entering a collection, do not store a pending cash receipt in local storage; show “Connection required. Please reconnect before recording or accepting a payment.” Business policy should define how physical cash is handled during network loss.

### 5.4 Staff screens

| ID | Route | Screen | Requirements |
|---|---|---|---|
| S01 | `/staff/home` | Staff summary | Assigned work, pending requests, daily actions |
| S02 | `/staff/customers` | Customer list | Search, customer profile, controlled edit |
| S03 | `/staff/customers/:id` | Customer details | KYC record status, savings, loans, recent activity, role controls |
| S04 | `/staff/savings` | Savings service | Open/view plans, permitted entry, status checks |
| S05 | `/staff/loans` | Loan applications | Enter applications and attach supporting documents |
| S06 | `/staff/transactions` | Transactions | Create controlled record, review status, print authorised receipt |

### 5.5 Manager screens

| ID | Route | Screen | Requirements |
|---|---|---|---|
| M01 | `/manager/home` | Single-branch operations | Totals, due loans, new applications, unreconciled cash |
| M02 | `/manager/loans` | Approval queue | Sorted by date/priority; full disclosures; decision reason |
| M03 | `/manager/loans/:id` | Loan review | Eligibility documents, calculation, approve/reject within limits |
| M04 | `/manager/collections` | Collection monitoring | Staff activity, cash handovers, exceptions and status |
| M05 | `/manager/reports` | Daily reports | Collections, loan status, repayments, unreconciled items |

Require confirm dialog for approval, show approver identity/decision timestamp and prevent self-approval of restricted transactions.

### 5.6 Admin screens

| ID | Route | Screen | Requirements |
|---|---|---|---|
| A01 | `/admin/home` | Admin overview | Customer/staff/product status and exception counts |
| A02 | `/admin/customers` | Customer administration | Create, edit, flag duplicates, deactivate with reason |
| A03 | `/admin/staff` | Ordinary staff | Create, suspend, activate staff/field officers only |
| A04 | `/admin/records` | Financial records index | Read/filter records, prepare correction request; no free edit balances |
| A05 | `/admin/products` | Product settings | Savings/loan terms with effective dates and change review |
| A06 | `/admin/reports` | Basic reports | Customer, loans, contributions, repayments, CSV/PDF export as authorised |

### 5.7 Super Admin screens

| ID | Route | Screen | Requirements |
|---|---|---|---|
| X01 | `/super-admin/home` | Governance overview | Security, approval, service health overview |
| X02 | `/super-admin/privileged-users` | Manager/admin users | Create/deactivate privileged staff with audit |
| X03 | `/super-admin/roles` | Permissions/limits | Role permission matrix, approval thresholds, review confirmation |
| X04 | `/super-admin/settings` | Institution settings | Name, logo asset, default single branch, receipt format |
| X05 | `/super-admin/audit` | Audit explorer | Event search/filter, actor, timestamp, action and affected record |

### 5.8 Core workflows / screen behavior

**Create collection:** select customer → select savings plan → enter amount → confirm cash received or simulated payment → generate `pending_reconciliation` transaction reference → manager/teller reconciles → status `posted` with receipt. UI must display pending collection separately from confirmed savings balance.

**Loan approval:** customer/staff submits → Manager reviews rate/fees/schedule → Manager approves within limit or rejects with recorded reason → backend posts authorised disbursement or remains sandbox-simulated → customer views status and payment schedule.

**Adjustments:** staff/admin requests correction → separate authorised checker approves → backend creates reversal/adjusting journal → UI shows linked original and correction events. Never expose editable `balance` input.

**Basic reports:** show data freshness timestamp, filter period, totals, CSV export, print view; amount totals are backend-computed. Surface mismatched reconciliations as exceptions.

### 5.9 Phase 1 acceptance criteria

- 320px mobile through desktop usable with no horizontal scrolling on key workflows.
- Six roles sign in and see only allowed nav/routes/actions.
- Only single configured branch appears, no branch selector.
- No OTP/SMS/WhatsApp/AI/offline/NIA/MoMo integrations shipped or hidden behind nonfunctional controls.
- Customer cannot view another customer's transactions; staff cannot access unassigned information where scoped.
- Confirmed savings and loan figures match backend ledger; pending collections are visibly excluded from posted balance.
- Submitting a form twice cannot create duplicate money entries; pending/success/failure states are explicit.
- Approvals show actor, date, amount, decision and explanatory status; maker-checker enforced by backend.
- Login, sensitive forms and exports pass accessibility/contrast checks; at least WCAG AA on critical routes.
- Simulated/demo data clearly labelled; no false claim of regulated live product operation.

---

## 6. Phase 2 — Intermediate (Operational Expansion)

**Phase 2 feature flags default OFF until backend, provider, licence and security requirements are met.**

### 6.1 Customer identity and security

- SMS OTP for verification/step-up where appropriate; password recovery; delivery and failure states.
- Device passkeys/biometric **login** where available; distinguish local authentication from NIA biometric ID checks.
- NIA Ghana Card/biometric verification onboarding with consent, secure capture, provider status, manual fallback and rejection handling.
- Identity-document review queues and enhanced KYC state tracking.

### 6.2 Communications and support

- SMS receipts, repayment reminders and account notices with opt-in/out controls.
- WhatsApp customer support and authenticated deep links, without revealing sensitive personal data in chat.
- In-app notification centre; complaint tickets with status, owner and escalation.

### 6.3 Payment integration UI

- MoMo collections and approved payouts via payment providers; show supported networks and exact fees.
- Payment confirmation UI with pending/processing/success/failed/reversed states; safe retry, reference display.
- Bank account links and settlement statements where legally and technically permitted.
- Provider reconciliation dashboards for finance staff; no client-side payment verification alone.

### 6.4 Multi-branch and field operations

- Branch selector appears **only now** for authorised staff, with scoped reporting and branch assignments.
- Regional view, branch creation, branch transfer audit and consolidation.
- Field officer route list, visits, optional location check-ins and performance dashboard.
- **Offline draft mode limited to approved non-final records**, encrypted at rest, with explicit sync conflicts and expiry. Never mark unverified offline monetary collection as posted.

### 6.5 Intermediate financial product screens

- Goal savings, scheduled contributions, group savings and delegated group views where authorised.
- Guarantors, collateral, group loans, salary-backed products, restructuring and partial/early repayment UX.
- Credit bureau consent and review interface where applicable.
- Enhanced portfolio views, overdue recovery cases and staff queues.

### 6.6 Introductory AI UI (first available in Phase 2)

- AI FAQ assistant using approved content, with visible “AI-generated assistance” disclosure.
- Loan application guidance explaining required documents; no claim of approval.
- Financial education assistant using backend-calculated figures.
- Document extraction preview: human reviewer corrects fields before saving; no automatic NIA verification.
- Staff copilot summarising case evidence with references, not issuing final credit decisions.
- **AI permission gateway:** never send unneeded customer PII to models; redact, log, validate access, offer human handoff.

### 6.7 Phase 2 acceptance gates

Only mark features available after integration tests, provider contract approval, role and data-scope tests, consent UX, reconciliation tests, fallback behavior and security review. Offline drafts must never create duplicate ledger entries after reconnecting.

---

## 7. Phase 3 — Advanced (Institutional Scale)

### 7.1 Expanded financial and distribution UX

- SME/merchant financing dashboards; business verification and cash-flow summaries.
- Additional authorised savings/fixed-term products and schedules.
- USSD-compatible service journeys with clear limitations and provider integration.
- Partner/merchant portals with consent, API key management (staff only), scopes and usage logs.
- Optional billers and expanded payment services via authorised partners.

### 7.2 Institutional operations

- Multi-region reporting and consolidated ledger dashboards; risk/portfolio-at-risk charts.
- Enhanced general ledger views, provisioning, financial statements, cash-flow and treasury controls.
- Regulatory reporting templates aligned to actual licence and accounting policy.
- High-volume searching, pagination, audit exports, performance dashboards and disaster-recovery status.

### 7.3 Advanced AI (never autonomous money control)

- Ghanaian English voice assistant; later Twi, Ga and Ewe after linguistic QA.
- Fraud anomaly investigation dashboard with explainable alerts, human case handling.
- Repayment-risk analytics with fairness and performance monitoring; human decisions.
- Reconciliation copilot with suggested matches, checker approval and full audit trail.
- Financial coaching, merchant cash-flow insights and branch forecasting, visibly labelled as estimates.
- No generative AI final loan approval, account balance editing, ledger posting, rates/fees changes, reversals or identity approval.

### 7.4 Phase 3 acceptance gates

Scalable roles/permissions, portfolio dashboards tied to verified records, validated analytics, accessible multilanguage flows, sustained performance under load and jurisdiction-specific compliance sign-off before launch.

---

## 8. Cross-Cutting Frontend Requirements

### 8.1 Authentication and session management

- Do not store credentials, access tokens, Ghana Card images or bank data in localStorage or service-worker caches.
- Use secure session architecture with HTTP-only cookies/CSRF protections as appropriate; frontend shows session expiry and safe re-authentication.
- Sensitive actions require confirmation; staff privilege escalations require recent authentication and audit.
- Route guarding and `403` error states; backend remains authoritative.

### 8.2 Financial data contract

- Currency amounts from server as minor-unit integers or exact decimal strings; never use binary floats for authoritative finance amounts.
- UI does not recalculate posted balances; distinguish `available`, `posted`, `pending`, `held`, and `outstanding` according to backend semantics.
- Minimum transaction statuses: `draft`, `pending_reconciliation`, `pending_approval`, `processing`, `posted`, `failed`, `reversed`.
- Transactions need immutable references, timestamps, source, amount, status and permission-scoped audit events.

### 8.3 API and loading patterns

- Typed API client generated from OpenAPI; TanStack Query for server data; predictable cache invalidation on mutations.
- Every data-fetch route supports skeleton, empty, error, retry, forbidden, timeout and unknown-state UX.
- Prevent duplicate mutations using disabled submit while pending and backend idempotency keys.
- Use optimistic UI for low-risk preferences only, not balances, repayments, approvals or disbursement.
- Debounce search and cancel stale requests; paginate large collections server-side.

### 8.4 Accessibility and inclusion

- Keyboard and screen-reader support; proper labels, live status announcements, accessible modals.
- No green-only success cues; form errors use text and icon; links clearly recognisable.
- Explicit readable dates (`23 Nov 2026`); phone examples use Ghanaian formats (`024 123 4567`) but must not imply a real support number unless provided.
- Screen-reader-friendly currency and financial table summaries; enlarge text without clipping.
- Low-data UX: compressed images, modest animation, no mandatory video hero.

### 8.5 Responsiveness and performance

- Fast first interaction on mid-range Android phones and slower connections; performance budget targets agreed before release.
- Defer charts, nonessential imagery and heavy report tables; code-split per role/route.
- Handle browser back navigation and unsaved forms safely; PWA uses HTTPS and manifest.
- Phase 1 service worker caches **only public non-sensitive shell assets** for installability; no business data or transactional offline queues.

### 8.6 Quality and testing

- Unit tests: forms, currency display, status mapping, permissions utility, input validation.
- Integration tests: register/login, profile, savings views, loan apply/review, collection/receipt, approvals and reporting.
- E2E Playwright: each role's critical route, unauthorized access, duplicate submission, network failure, session expiry.
- Visual regression across mobile/tablet/desktop and light/dark theme tokens.
- Colour contrast automated and manual tests for primary/secondary text and controls.
- Screenshot-based 60/30/10 surface distribution review for customer dashboard, savings, loans, manager/admin, field-officer, and login templates at mobile and desktop sizes; document justified exceptions.
- Security testing: IDOR, XSS, CSRF, unsafe uploads, auth/session attacks, PII leakage and access-control bypass.

---

## 9. Navigation IA by Phase

### Phase 1 customer bottom navigation

`Home` · `Savings` · `Loans` · `Transactions` · `Profile`

### Phase 1 field officer

`Overview` · `Customers` · `Collections` · `Repayments` · `Daily Summary`

### Phase 1 staff

`Dashboard` · `Customers` · `Savings` · `Loans` · `Transactions`

### Phase 1 manager

`Overview` · `Loan Approvals` · `Collections` · `Reports`

### Phase 1 admin

`Overview` · `Customers` · `Staff` · `Records` · `Products` · `Reports`

### Phase 1 super admin

`Overview` · `Privileged Users` · `Roles & Limits` · `Configuration` · `Audit`

### Additions in Phase 2

`Notifications` · `WhatsApp Support` · `Verified Identity` · `Payments` · `Branches` · `Group Savings` · `Guarantors` · `Field Routes` · `Offline Drafts` · `OTUS AI`

### Additions in Phase 3

`SME Finance` · `Partners` · `USSD` · `Advanced Reports` · `Risk Intelligence` · `AI Analytics` · `Multilingual Assistance`

**Feature gating:** Nav should reflect the phase in the backend feature manifest **and** user permissions. Do not show dead links, simulated integrations labelled as live, or phase-locked tiles that look actionable.

---

## 10. Sample UX Acceptance Scenarios

| Scenario | Expected behavior |
|---|---|
| Customer on mobile reviews balance | Clearly labelled confirmed amount, pending amounts separated, fast readable layout |
| Customer requests loan | Shows approved product terms from API, total repayment and consent before submit |
| Field officer enters GH₵30 cash susu contribution | Two-step review; record pending; generated unique reference; not in posted balance until reconciled |
| Staff without approval right clicks manager URL | `403` page; no sensitive response or privileged action |
| Manager reviews pending loan | Product details, repayment schedule, risk notes and recorded decision; cannot approve prohibited self-originated action |
| Admin changes rate | Explicit effective date, audit event and configured approvals; existing agreed loans not silently repriced |
| Super Admin views audit | Actor/time/action/record; cannot alter or delete entries |
| Phone loses network during transaction | Clear network warning; do not claim transaction succeeded or auto-queue money action |
| User enlarges font by 200% | No clipped values, accessible buttons and no hidden essential actions |
| Dark mode activated in future | Uses semantic roles rather than hard-coded colours and passes contrast |

---

## 11. Delivery and Handoff

### Frontend engineering deliverables

1. Figma-equivalent screen specification and responsive design system with colour tokens.
2. React + TypeScript + Tailwind app shell, role-based layouts, routes and guards.
3. Phase 1 complete customer, field officer, staff, manager, admin and super admin screens.
4. Typed API contracts and mock server fixtures **clearly identified as synthetic**.
5. Tested form validation, state handling, accessible patterns, receipts and export UI.
6. Phase 2 and 3 feature-flag / route architecture but **no unfinished functionality shipped as live**.
7. QA matrix, accessibility checklist, deployment notes and design token documentation.

### Recommended implementation milestones

- **M1 — Brand + design system:** logo treatment, green scale, semantic roles, responsive shell, component library.
- **M2 — Phase 1 customer:** onboarding/login, dashboard, savings, loans, transactions, profile.
- **M3 — Phase 1 operations:** field officer and staff workflows, manager approvals, admin records, super admin permissions/audit.
- **M4 — Phase 1 hardening:** server integration, ledger-facing states, reliability/security/accessibility E2E, sandbox pilot.
- **M5 — Phase 2:** provider integrations, multi-branch, communication, offline drafts and first AI tools after prerequisites.
- **M6 — Phase 3:** advanced products, distribution, institutional analytics, language and sophisticated AI.

### Definition of Done (each feature)

- Matches phase boundaries and role permissions.
- Has desktop and mobile interaction design.
- Uses **semantic OTUS colour tokens**, maintains the approximately **60% dominant neutral / 30% secondary / 10% brand accent** hierarchy in major viewports (per §2.4), and passes contrast checks.
- Has loading, empty, error, denied and success states.
- Uses live backend data or clearly labelled synthetic demo data.
- Has validation, test coverage and documented API contract.
- Does not expose unapproved regulated services or misrepresent transaction state.

---

## 12. Open Decisions to Confirm Before Production

- Financial institution licensing and banking/payment partners; permitted customer-facing product claims.
- Exact financial product rates, fees, loan limits, schedules and cash reconciliation policy.
- Which customer registration identifiers are mandatory and how staff-assisted password recovery works without SMS/OTP.
- Whether Phase 1 includes customer withdrawal **requests only** or a supervised cash withdrawal process.
- Exact approval thresholds and maker-checker separation for Manager/Admin/Super Admin.
- Final brand colour token approval from visual reference and a vector/master source of the logo.
- Dark mode launch timing: token foundation now; user switch in Phase 2 unless specifically approved earlier.

**Final instruction to developer:** Implement **Phase 1 only** as a complete, reliable single-branch, online-only application. Architect Phase 2 and 3 for future development, but do not introduce SMS/OTP, WhatsApp, AI, offline transactions, multi-branch switching, automated NIA checks or MoMo provider calls into the Basic MVP. Use approved green OTUS brand styling and the uploaded colour-system principles throughout.
