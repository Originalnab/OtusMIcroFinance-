# Loan calculator, product catalog, and assignments

## Goal

Keep product rules in the catalog and borrower-specific amounts in assignments. Give borrowers a standalone calculator where they can explore published terms without creating an application. Use the same server calculation for the calculator, staff assignments, and loan offers.

## 1. Standalone Loan Calculator

- Add **Loan Calculator** under customer Loans and link to it from the public site. Customers can estimate payments without signing in or entering personal information. Signing in is required to apply.
- Show active loan products that accept borrower applications. Keep staff-only group products out of the public calculator. The calculator and quote endpoint must both enforce product eligibility.
- Let the user choose a product, enter a **Loan amount** in GH₵, and select **Time to repay**. Pair the amount slider with an editable numeric field for exact values and keyboard access. Constrain both controls to the selected product’s limits.
- Use a labeled term slider when the product offers several terms. The slider snaps to published terms, such as 3, 6, and 12 months. For products still using a legacy term range, use whole months within that range. Use a static label for products with one term. Provide a select control with the same choices for keyboard and mobile use.
- Show **How often you pay** separately. If the term has a configured frequency, display it. If multiple frequencies are explicitly offered for the selected term, let the borrower select only from those options. Support daily, weekly, every two weeks, monthly, quarterly, every six months, and yearly where offered.
- Display the applicable rate with its period and calculation method, or the fixed GH₵ interest charge. The rate is set by the published product and its term. Borrowers change the amount, term, or available payment option to see the effect on the quote.

### Results and application handoff

- Lead with **Payment amount** and **Total to repay**. Show the frequency and count, interest in GH₵, processing fees, and estimated APR. Show a range when installments vary and let the borrower expand the schedule for exact amounts. Show a monthly payment only for monthly schedules.
- Show the selected quote beside one other available option for the same amount on request. Compare payment size and total cost together so the user can see the trade-off.
- Use the existing server quote endpoint. Recalculate after a short pause while the user changes inputs, cancel stale requests, and display loading and error states. Mark figures as estimates and label any preview dates as illustrative.
- **Apply for this loan** carries the product, amount, and repayment option to the existing application flow. Recheck the quote against current terms before submission and show any price or availability changes for confirmation. Opening or using the calculator creates no loan record.

## 2. Simplify the product catalog

- Keep product name, amount limits, pricing method, default rate or fixed interest, processing fee, and allowed terms and frequencies in the main form. Keep term-specific pricing and frequency overrides under **Advanced pricing**. Retain the sample preview for authorized staff.
- Use an accessible **Available for new assignments** toggle on published products. Drafts require an explicit publish action. Disabling a product blocks new quotes and assignments. Submitted applications, offers, and active loans retain the saved terms. Audit availability and pricing changes.

## 3. Assign a product to customers

- Add a shared **Assign Loan Product** screen for authorized admins and managers. Open it from a product, customer, or group. Choose one customer, multiple customers, or a named group.
- Select the product, enter each borrower’s requested amount, and pick an allowed term and frequency. Show the resolved rate, installment, fees, and total to repay beside each borrower. Recalculate whenever an input changes. Rate and fee edits belong in the product catalog.
- For batches, allow **Apply to all** followed by per-row edits. Preview validation errors without creating records. On submission, show which eligible rows were submitted and which were skipped. Prevent duplicate application creation when the same batch submission is retried.
- Reuse the existing application, manager review, borrower acceptance, and confirmed disbursement workflow. Save the pricing used by each application. A revised offer requires fresh borrower acceptance.

## 4. Named groups and progress

- Store a group name, optional leader, and member links to existing customer records. A group assignment creates an application for each selected member with their own amount and terms. Keep individual offers, acceptance, schedules, and balances. Treat group-level borrowing or joint guarantees as a separate future product workflow.
- Use filterable counts for **Draft**, **Under review**, **Awaiting acceptance**, **Ready to disburse**, and **Disbursed**. In a batch or group, pair progress bars with actual counts such as **8 of 12 offers accepted**. Let staff open the rows behind each count.

## Build order and acceptance

1. **Calculator and single-customer assignment.** Verify that public, customer, and staff estimates match for the same published inputs, and that applying carries the selected option into the existing workflow. Check slider and field synchronization, keyboard access, invalid amounts, unavailable products, and quotes that change before submission.
2. **Bulk and named-group assignment.** Verify shared settings, per-borrower amounts, partial validation, retry safety, branch permissions, and accurate progress counts. Check that group membership never merges member balances or exposes them to other members.
3. **Publication and disclosure checks.** Verify that availability toggles affect new work and preserve existing terms. Test all offered payment frequencies and installment rounding. Keep APR labeled as estimated until OTUS validates the calculation and disclosure against the applicable Bank of Ghana materials.

See the [main microfinance implementation plan](microfinance-implementation-plan.md) for the existing lending workflow, disclosure references, and later finance milestones.

## Implementation notes

The standalone calculator is available at `/loan-calculator` and inside the customer workspace. Managers and admins can open Loan Assignments from their sidebar or a published loan product. Assignments from a named group retain the group reference for staff reporting. The current product model publishes one frequency per term. The calculator displays that frequency with the selected term. Draft assignment rows are kept in the current page until submitted, while submitted assignments and group definitions are stored in the backend.

### Assignment selection and review

Staff can search borrowers by name or account number, then check one or several names. Selecting a saved group adds its members to the same borrower checklist. Staff can uncheck individuals before submission. If a borrower is already selected, adding a group keeps that borrower’s existing inputs and avoids a duplicate draft.

Create or edit named groups in Loan Assignments, with member checkboxes and an optional leader. Submitted assignments appear in a table with batch, group, and status filters. Expand a row to view the saved loan terms, review note when present, and dated offer schedule when issued. Each selected group member still follows the individual application, acceptance, and disbursement process.

### Assignment page layout

The assignment screen follows product selection, borrower selection, and quote review. Staff can switch between Customers and Saved groups without losing selected borrowers. New group and Edit group open a modal that preserves the draft, supports searchable member selection, and returns focus on close. Saving a group selects it in Saved groups so staff can explicitly add its members. Review uses aligned rows for multiple borrowers on desktop and stacked cards on smaller screens. The submission summary shows how many borrowers are ready.

### Fixed-total group allocations

When the draft contains at least two members from one saved group, staff can choose **Split a group total**. Enter a fixed principal total, split it equally, or edit each member's amount and percentage side by side. The amount remaining or overallocated updates without redistributing other members' shares. Group splits require complete, current quotes for every member, reconcile to the pesewa, and submit as one transaction. Each member still has an individual application and offer. Saved assignment details show the original group total and member allocation.
