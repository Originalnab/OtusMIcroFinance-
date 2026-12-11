import { authFetch } from './session'
import { API_BASE } from '../config/api'
export { API_BASE }

// ── Types ────────────────────────────────────────────────────────────────────

export interface CustomerData {
  sign_in_linked?: boolean
  id: string
  account_number: string
  full_name: string
  phone: string
  email?: string | null
  date_of_birth?: string
  gender?: string
  residential_address?: string
  gps_address?: string | null
  occupation: string
  business_location?: string | null
  ghana_card_number: string
  next_of_kin_name?: string
  next_of_kin_phone?: string
  next_of_kin_relationship?: string
  kyc_status: string
  assigned_officer_id?: string | null
  assigned_officer_name?: string | null
}

export interface SavingsAccountData {
  id: string
  customer_id: string
  account_number: string
  product_type: string
  product_name: string
  target_amount: number
  daily_contribution: number
  confirmed_balance: number
  pending_balance: number
  status: string
}

export interface LoanData {
  id: string
  loan_number: string
  customer_id: string
  customer_name: string
  product_name: string
  principal: number
  interest_rate_percentage: number
  term_months: number
  total_repayable: number
  total_paid: number
  outstanding_balance: number
  status: string
  purpose: string
  disbursed_at: string
}

export interface LoanOffer {
  id: string
  disbursement_date: string
  issued_at: string
  estimated_apr: number
  schedule: { due_date: string; amount: number }[]
  accepted_at: string | null
  loan_id?: string
  payment_reference?: string
}

export interface LoanApplicationData {
  assignment_batch_id?: string | null
  assignment_group_id?: string | null
  assignment_group_total_pesewas?: number | null
  id: string
  application_number: string
  customer_id: string
  customer_name: string
  customer_phone: string
  product_name: string
  pricing_terms?: LoanQuote | null
  offer?: LoanOffer | null
  amount_requested: number
  term_months: number
  purpose: string
  monthly_income_estimate: number
  business_type: string
  status: string // "under_review" | "approved" | "rejected"
  reviewed_by?: string | null
  decision_reason?: string | null
  submitted_at: string
  reviewed_at?: string | null
}

export interface UserData {
  credentials_configured?: boolean
  id: string
  identifier: string
  full_name: string
  role: string
  is_active: boolean
}

export const repaymentFrequencies = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Every two weeks',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semiannual: 'Every six months',
  yearly: 'Yearly',
} as const

export type RepaymentFrequency = keyof typeof repaymentFrequencies

export function repaymentFrequencyLabel(value: string) {
  return repaymentFrequencies[value as RepaymentFrequency] ?? value
}

export interface RepaymentOption {
  term_months: number
  repayment_frequency?: RepaymentFrequency | null
  interest_rate?: number | null
  fixed_interest_amount?: number | null
}

export interface FinancialProductData {
  scheduled_interest_rate?: number | null
  pricing_effective_on?: string | null
  id: string
  code: string
  name: string
  category: 'savings' | 'individual_loan' | 'group_loan'
  description?: string | null
  status: 'active' | 'draft' | 'inactive' | 'archived'
  min_amount: number
  max_amount: number
  interest_rate: number
  fixed_interest_amount?: number | null
  interest_calc_method: string
  min_tenure_months: number
  max_tenure_months: number
  repayment_frequency: string
  repayment_options?: RepaymentOption[] | null
  processing_fee_pct: number
  grace_period_days: number
  cycle_days?: number
  fee_deduction_model?: string
  allow_emergency_withdrawal?: boolean
  is_group_loan: boolean
  min_group_size?: number
  max_group_size?: number
  peer_guarantee?: boolean
  compulsory_savings_pct?: number
  meeting_cycle?: string
  group_leader_approval?: boolean
  branch_id?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface FinancialProductCreatePayload {
  code: string
  name: string
  category: 'savings' | 'individual_loan' | 'group_loan'
  description?: string
  status?: string
  min_amount: number
  max_amount: number
  interest_rate: number
  fixed_interest_amount?: number | null
  interest_calc_method?: string
  min_tenure_months?: number
  max_tenure_months?: number
  repayment_frequency?: string
  processing_fee_pct?: number
  grace_period_days?: number
  cycle_days?: number
  fee_deduction_model?: string
  allow_emergency_withdrawal?: boolean
  is_group_loan?: boolean
  min_group_size?: number
  max_group_size?: number
  peer_guarantee?: boolean
  compulsory_savings_pct?: number
  meeting_cycle?: string
  group_leader_approval?: boolean
  branch_id?: string
  created_by?: string
}


export interface AuditEventData {
  target_entity: string
  target_id: string
  id: string
  timestamp: string
  actor_name: string
  actor_role: string
  action: string
  details: string
  correlation_id: string
}

// ── Customer CRUD ────────────────────────────────────────────────────────────

export async function fetchCustomers(): Promise<CustomerData[]> {
  const res = await authFetch(`${API_BASE}/customers`)
  if (!res.ok) throw new Error('Failed to fetch customers')
  return res.json()
}

export async function createCustomer(payload: {
  full_name: string
  phone: string
  email?: string
  occupation: string
  ghana_card_number: string
  business_location?: string
  residential_address?: string
  gps_address?: string
  assigned_officer_id?: string
  assigned_officer_name?: string
}): Promise<CustomerData> {
  const res = await authFetch(`${API_BASE}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to create customer')
  }
  return res.json()
}

export async function updateCustomer(
  id: string,
  payload: Partial<CustomerData>
): Promise<CustomerData> {
  const res = await authFetch(`${API_BASE}/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to update customer')
  }
  return res.json()
}

export async function updateCustomerKYC(
  id: string,
  kyc_status_or_payload: string | { kyc_status: string; notes?: string },
  notes?: string
): Promise<{ status: string; customer_id: string; kyc_status: string }> {
  const kyc_status =
    typeof kyc_status_or_payload === 'string'
      ? kyc_status_or_payload
      : kyc_status_or_payload.kyc_status
  const finalNotes =
    typeof kyc_status_or_payload === 'object'
      ? kyc_status_or_payload.notes
      : notes

  const res = await authFetch(`${API_BASE}/customers/${id}/kyc`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kyc_status, notes: finalNotes }),
  })
  if (!res.ok) throw new Error('Failed to update KYC')
  return res.json()
}

// ── Savings & Susu CRUD ──────────────────────────────────────────────────────

export async function fetchSavingsAccounts(): Promise<SavingsAccountData[]> {
  const res = await authFetch(`${API_BASE}/savings/accounts`)
  if (!res.ok) throw new Error('Failed to fetch savings accounts')
  return res.json()
}

export async function fetchCustomerSavings(customerId: string): Promise<SavingsAccountData[]> {
  const res = await authFetch(`${API_BASE}/savings/accounts/customer/${customerId}`)
  if (!res.ok) throw new Error('Failed to fetch customer savings')
  return res.json()
}

export async function createSavingsDeposit(payload: {
  customer_id: string; account_id: string; amount: number; request_id: string
}): Promise<{ status: string; reference: string; amount: number; confirmed_balance: number }> {
  const res = await authFetch(`${API_BASE}/savings/deposits`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(typeof err.detail === 'string' ? err.detail : 'Could not record this deposit.')
  }
  return res.json()
}

export async function createSavingsAccount(payload: {
  customer_id: string
  product_type?: string
  product_name: string
  target_amount: number
  daily_contribution: number
}): Promise<SavingsAccountData> {
  const res = await authFetch(`${API_BASE}/savings/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create savings account')
  return res.json()
}

// ── Loans CRUD ───────────────────────────────────────────────────────────────

export async function fetchLoans(): Promise<LoanData[]> {
  const res = await authFetch(`${API_BASE}/loans`)
  if (!res.ok) throw new Error('Failed to fetch loans')
  return res.json()
}

export async function fetchCustomerLoans(customerId: string): Promise<LoanData[]> {
  const res = await authFetch(`${API_BASE}/loans/customer/${customerId}`)
  if (!res.ok) throw new Error('Failed to fetch customer loans')
  return res.json()
}

export async function fetchLoanApplications(status?: string, customerId?: string): Promise<LoanApplicationData[]> {
  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (customerId) query.set('customer_id', customerId)
  const res = await authFetch(`${API_BASE}/loans/applications?${query}`)
  if (!res.ok) throw new Error('Failed to fetch loan applications')
  return res.json()
}

export interface LoanQuote {
  product_id: string
  product_name: string
  principal: number
  term_months: number
  interest_rate: number | null
  interest_calc_method: string
  total_interest: number
  processing_fee: number
  total_repayable: number
  repayment_frequency: string
  estimated_apr?: number | null
  installments: number[]
}

export async function fetchLoanQuote(productId: string, amount: number, months: number, signal?: AbortSignal, staff = false): Promise<LoanQuote> {
  const request = staff ? authFetch : fetch
  const res = await request(`${API_BASE}/${staff ? "loan-assignments/quote" : "loans/quotes"}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, amount, term_months: months }),
    signal,
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not calculate a quote')
  }
  return res.json()
}

export async function previewLoanProduct(productId: string, amount: number, months: number, signal?: AbortSignal): Promise<LoanQuote> {
  const res = await authFetch(API_BASE + '/products/loan-preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, amount, term_months: months }),
    signal,
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not preview this product')
  }
  return res.json()
}

export async function createLoanApplication(payload: {
  customer_id: string
  customer_name?: string
  customer_phone?: string
  product_id: string
  expected_quote?: LoanQuote
  amount_requested: number
  term_months?: number
  purpose: string
  monthly_income_estimate?: number
  business_type?: string
}): Promise<LoanApplicationData> {
  const body = {
    customer_id: payload.customer_id,
    customer_name: payload.customer_name || 'Akua Serwaa Boateng',
    customer_phone: payload.customer_phone || '+233 24 123 4567',
    product_id: payload.product_id,
    expected_quote: payload.expected_quote,
    amount_requested: payload.amount_requested,
    term_months: payload.term_months || 6,
    purpose: payload.purpose,
    monthly_income_estimate: payload.monthly_income_estimate ?? Math.round(payload.amount_requested * 0.4),
    business_type: payload.business_type || 'Retail & Market Trading',
  }
  const res = await authFetch(`${API_BASE}/loans/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to submit loan application')
  }
  return res.json()
}

async function postApplicationAction(applicationId: string, action: string, payload: object): Promise<LoanApplicationData> {
  const res = await authFetch(`${API_BASE}/loans/applications/${applicationId}/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not update the application')
  }
  return res.json()
}

export function reviewLoanApplication(
  applicationId: string,
  payload: { decision: 'approved' | 'rejected'; decision_reason?: string; disbursement_date?: string },
) {
  return postApplicationAction(applicationId, 'review', payload)
}

export function acceptLoanOffer(applicationId: string, offerId: string, customerId: string) {
  return postApplicationAction(applicationId, 'accept-offer', { offer_id: offerId, customer_id: customerId })
}

export function disburseLoan(applicationId: string, offerId: string, reference: string) {
  return postApplicationAction(applicationId, 'disburse', { offer_id: offerId, payment_reference: reference })
}

export interface LoanStatement {
  loan_number: string
  total_paid: number
  outstanding_balance: number
  installments: { due_date: string; amount: number; paid: number; remaining: number; status: string }[]
  payments: { reference: string; amount: number; timestamp: string; status: string }[]
}

export async function fetchLoanStatement(loanId: string, customerId: string): Promise<LoanStatement> {
  const query = new URLSearchParams({ customer_id: customerId })
  const res = await authFetch(`${API_BASE}/loans/${loanId}/statement?${query}`)
  if (!res.ok) throw new Error('Could not load the loan statement')
  return res.json()
}

export async function repayLoan(
  loanId: string,
  payload:
    | number
    | {
        amount: number
        payer_name?: string
        payer_phone?: string
        channel?: string
        payment_method?: string
        reference?: string
        notes?: string
      },
  paymentMethodFallback?: string
): Promise<{ status: string; reference: string; amount: number; outstanding_balance: number; total_paid: number }> {
  const amt = typeof payload === 'number' ? payload : payload.amount
  const body = {
    amount: amt,
    payer_name:
      typeof payload === 'object' && payload.payer_name
        ? payload.payer_name
        : 'Customer Self-Service',
    payer_phone:
      typeof payload === 'object' && payload.payer_phone
        ? payload.payer_phone
        : '+233 24 123 4567',
    payment_method:
      typeof payload === 'object' && (payload.payment_method || payload.channel)
        ? payload.payment_method || payload.channel
        : paymentMethodFallback || 'cash',
  }
  const res = await authFetch(`${API_BASE}/loans/${loanId}/repay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to repay loan')
  }
  return res.json()
}

// ── Manager Batch Reconciliation ─────────────────────────────────────────────

export interface CashReceipt {
  handover_reference?: string | null
  id: string
  reference: string
  customer_id: string
  customer_name: string
  account_id: string
  officer_name: string
  officer_id: string
  amount: number
  status: string
  location?: string
  timestamp: string
  collection_type: string
  collection_method: string
}

export async function fetchCollections(): Promise<CashReceipt[]> {
  const response = await authFetch(`${API_BASE}/collections`)
  if (!response.ok) throw new Error("Couldn't load receipts. Try again.")
  return response.json()
}

export async function fetchCustomerRecord(customerId: string): Promise<CustomerData> {
  const response = await authFetch(`${API_BASE}/customers/${encodeURIComponent(customerId)}`)
  if (!response.ok) throw new Error("Couldn't load the customer profile. Try again.")
  return response.json()
}

export async function reconcileManagerBatch(payload: {
  receipt_ids: string[]; request_id: string; cash_received: number; notes?: string
}): Promise<{ status: string; reference: string; reconciled_count: number; total_amount: number }> {
  const res = await authFetch(`${API_BASE}/manager/reconcile-batch`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(typeof err.detail === 'string' ? err.detail : 'Could not confirm cash received.')
  }
  return res.json()
}

export async function recordHandoverDifference(receiptIds: string[], received: number, notes: string): Promise<AuditEventData> {
  const res = await authFetch(API_BASE + '/manager/handover-differences', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receipt_ids: receiptIds, cash_received: received, notes }),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not record the difference')
  }
  return res.json()
}

export async function fetchProductHistory(productId: string): Promise<AuditEventData[]> {
  const res = await authFetch(API_BASE + '/products/' + encodeURIComponent(productId) + '/history')
  if (!res.ok) throw new Error('Could not load product history')
  return res.json()
}

export async function setupCustomerCredentials(customerId: string, password: string): Promise<CustomerData> {
  const res = await authFetch(API_BASE + '/customers/' + encodeURIComponent(customerId) + '/credential-setup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  })
  if (!res.ok) {
    const failure = await res.json().catch(() => ({}))
    throw new Error(typeof failure.detail === 'string' ? failure.detail : 'Could not set up customer sign-in')
  }
  return res.json()
}

export async function setupStaffCredentials(userId: string, password: string): Promise<UserData> {
  const res = await authFetch(API_BASE + '/users/' + encodeURIComponent(userId) + '/credential-setup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  })
  if (!res.ok) {
    const failure = await res.json().catch(() => ({}))
    throw new Error(typeof failure.detail === 'string' ? failure.detail : 'Could not set up sign-in')
  }
  return res.json()
}

export async function fetchHandoverDifferences(): Promise<AuditEventData[]> {
  const res = await authFetch(API_BASE + '/manager/handover-differences')
  if (!res.ok) throw new Error('Could not load cash differences')
  return res.json()
}

export async function fetchReceiptCorrections(): Promise<AuditEventData[]> {
  const res = await authFetch(API_BASE + '/manager/receipt-corrections')
  if (!res.ok) throw new Error('Could not load correction requests')
  return res.json()
}

export async function requestReceiptCorrection(receiptId: string, reason: string): Promise<AuditEventData> {
  const res = await authFetch(API_BASE + '/collections/' + encodeURIComponent(receiptId) + '/correction-request', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }),
  })
  if (!res.ok) {
    const failure = await res.json().catch(() => ({}))
    throw new Error(typeof failure.detail === 'string' ? failure.detail : 'Could not request a correction')
  }
  return res.json()
}

export async function fetchUsers(role?: string): Promise<UserData[]> {
  const url = role ? `${API_BASE}/users?role=${encodeURIComponent(role)}` : `${API_BASE}/users`
  const res = await authFetch(url)
  if (!res.ok) throw new Error('Failed to fetch users')
  return res.json()
}

export async function createUser(payload: {
  initial_password?: string
  identifier?: string
  username?: string
  email?: string
  full_name: string
  role: string
  branch_id?: string
}): Promise<UserData> {
  const identifier =
    payload.identifier ||
    payload.username ||
    payload.email ||
    payload.full_name.toLowerCase().replace(/\s+/g, '.')
  const res = await authFetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier,
      full_name: payload.full_name,
      role: payload.role,
      initial_password: payload.initial_password,
      branch_id: payload.branch_id || 'b1a2c3d4-0001-0001-0001-000000000001',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to create user')
  }
  return res.json()
}

export async function toggleUserActive(userId: string): Promise<{ status: string; is_active: boolean }> {
  const res = await authFetch(`${API_BASE}/users/${userId}/toggle-active`, {
    method: 'PATCH',
  })
  if (!res.ok) throw new Error('Failed to toggle user active status')
  return res.json()
}

// ── Governance & Audit ───────────────────────────────────────────────────────

export async function fetchGovernanceStats(): Promise<{
  as_of?: string
  branches?: { id: string; name: string; customers: number; open_loans: number; receipts: number }[]
  active_clients: number
  active_loans: number
  total_collections: number
  audit_events_count: number
  system_status: string
}> {
  const res = await authFetch(`${API_BASE}/governance/stats`)
  if (!res.ok) throw new Error('Failed to fetch governance stats')
  return res.json()
}

export async function fetchPermissions(): Promise<{ action: string; roles: string[] }[]> {
  const res = await authFetch(API_BASE + '/governance/permissions')
  if (!res.ok) throw new Error('Could not load role permissions')
  return res.json()
}

export async function fetchAuditEvents(): Promise<AuditEventData[]> {
  const res = await authFetch(`${API_BASE}/audit-events`)
  if (!res.ok) throw new Error('Failed to fetch audit events')
  return res.json()
}

// ── Financial Products CRUD (Branch Manager Catalog) ─────────────────────────

export async function fetchProducts(params?: {
  category?: string
  status?: string
  is_group_loan?: boolean
}): Promise<FinancialProductData[]> {
  const query = new URLSearchParams()
  if (params?.category) query.append('category', params.category)
  if (params?.status) query.append('status', params.status)
  if (params?.is_group_loan !== undefined) query.append('is_group_loan', String(params.is_group_loan))
  const qs = query.toString() ? `?${query.toString()}` : ''
  const res = await fetch(`${API_BASE}/products${qs}`)
  if (!res.ok) throw new Error('Failed to fetch financial products')
  return res.json()
}

export async function fetchProduct(id: string): Promise<FinancialProductData> {
  const res = await fetch(`${API_BASE}/products/${id}`)
  if (!res.ok) throw new Error('Failed to fetch financial product details')
  return res.json()
}

export async function createProduct(payload: FinancialProductCreatePayload): Promise<FinancialProductData> {
  const res = await authFetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to create financial product')
  }
  return res.json()
}

export async function updateProduct(
  id: string,
  payload: Partial<FinancialProductCreatePayload>
): Promise<FinancialProductData> {
  const res = await authFetch(`${API_BASE}/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to update financial product')
  }
  return res.json()
}

export async function toggleProductStatus(id: string, available: boolean): Promise<{ id: string; name: string; status: string }> {
  const res = await authFetch(`${API_BASE}/products/${id}/toggle-status?available=${available}`, {
    method: 'PATCH',
  })
  if (!res.ok) throw new Error('Failed to toggle product status')
  return res.json()
}

export async function deleteProduct(id: string): Promise<{ status: string; message: string }> {
  const res = await authFetch(`${API_BASE}/products/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error('Failed to delete product')
  return res.json()
}


export interface LoanCollectionsReport {
  upcoming: number
  through: string
  as_of: string
  due_today: number
  overdue: number
  loans_without_schedule: number
  installments: {
    loan_id: string
    loan_number: string
    customer_name: string
    product_name: string
    due_date: string
    days_overdue: number
    amount_due: number
  }[]
}

export async function fetchLoanCollectionsReport(): Promise<LoanCollectionsReport> {
  const response = await authFetch(`${API_BASE}/reports/loan-collections`)
  if (!response.ok) throw new Error('Could not load the collections report')
  return response.json()
}

export async function previewLoanOptions(payload: FinancialProductCreatePayload, amount: number): Promise<(LoanQuote & { estimated_apr: number })[]> {
  const response = await authFetch(`${API_BASE}/products/preview?amount=${amount}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Check the preview amount and loan settings')
  }
  return response.json()
}

export interface AssignmentCustomer {
  id: string
  name: string
  account_number: string
}

export interface CustomerGroup {
  id: string
  name: string
  member_ids: string[]
  leader_id: string | null
}

async function assignmentRequest<T>(path: string, method = 'GET', data?: object): Promise<T> {
  const res = await authFetch(`${API_BASE}/loan-assignments${path}`, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(typeof error.detail === 'string' ? error.detail : 'Could not complete the assignment request')
  }
  return res.json()
}

export const fetchAssignmentCustomers = () => assignmentRequest<AssignmentCustomer[]>('/customers')
export const fetchCustomerGroups = () => assignmentRequest<CustomerGroup[]>('/groups')
export const saveCustomerGroup = (data: Omit<CustomerGroup, 'id'>, id?: string) =>
  assignmentRequest<CustomerGroup>(id ? `/groups/${id}` : '/groups', id ? 'PUT' : 'POST', data)
export const submitLoanAssignments = (batch_id: string, applications: {
  customer_id: string; customer_name: string; customer_phone: string
  product_id: string; amount_requested: number; term_months: number
  purpose: string; monthly_income_estimate: number; expected_quote: LoanQuote; group_id?: string
}[], group_total_pesewas?: number) => assignmentRequest<{ rows: { customer_id: string; application_id?: string; error?: string }[] }>('', 'POST', { batch_id, applications, group_total_pesewas })

export async function issueCustomerRecovery(customerId: string): Promise<{ code: string; expires_in_minutes: number }> {
  const res = await authFetch(API_BASE + '/auth/recovery/customers/' + encodeURIComponent(customerId), { method: 'POST' })
  if (!res.ok) throw new Error('Could not issue a code for this customer. Check that sign-in is active and identity is verified.')
  return res.json()
}

export async function redeemRecovery(code: string, password: string): Promise<void> {
  const res = await fetch(API_BASE + '/auth/recovery/redeem', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, password }),
  })
  if (!res.ok) throw new Error('The recovery code is invalid or expired. Ask the branch for a new code.')
}

export async function decideReceiptCorrection(id: string, approve: boolean, reason: string): Promise<AuditEventData> {
  const res = await authFetch(API_BASE + '/manager/receipt-corrections/' + encodeURIComponent(id) + '/decision', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approve, reason }),
  })
  if (!res.ok) {
    const failure = await res.json().catch(() => ({}))
    throw new Error(typeof failure.detail === 'string' ? failure.detail : 'Could not record the decision')
  }
  return res.json()
}

export async function scheduleLoanRate(id: string, rate: number, effectiveOn: string): Promise<FinancialProductData> {
  const res = await authFetch(API_BASE + '/products/' + encodeURIComponent(id) + '/scheduled-rate', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rate, effective_on: effectiveOn }),
  })
  if (!res.ok) {
    const failure = await res.json().catch(() => ({}))
    throw new Error(typeof failure.detail === 'string' ? failure.detail : 'Could not schedule the base rate')
  }
  return res.json()
}
