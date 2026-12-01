import { API_BASE } from '../config/api'
export { API_BASE }

// ── Types ────────────────────────────────────────────────────────────────────

export interface CustomerData {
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

export interface LoanApplicationData {
  id: string
  application_number: string
  customer_id: string
  customer_name: string
  customer_phone: string
  product_name: string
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
  id: string
  identifier: string
  full_name: string
  role: string
  is_active: boolean
}

export interface FinancialProductData {
  id: string
  code: string
  name: string
  category: 'savings' | 'individual_loan' | 'group_loan'
  description?: string | null
  status: 'active' | 'draft' | 'archived'
  min_amount: number
  max_amount: number
  interest_rate: number
  interest_calc_method: string
  min_tenure_months: number
  max_tenure_months: number
  repayment_frequency: string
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
  const res = await fetch(`${API_BASE}/customers`)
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
  const res = await fetch(`${API_BASE}/customers`, {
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
  const res = await fetch(`${API_BASE}/customers/${id}`, {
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

  const res = await fetch(`${API_BASE}/customers/${id}/kyc`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kyc_status, notes: finalNotes }),
  })
  if (!res.ok) throw new Error('Failed to update KYC')
  return res.json()
}

// ── Savings & Susu CRUD ──────────────────────────────────────────────────────

export async function fetchSavingsAccounts(): Promise<SavingsAccountData[]> {
  const res = await fetch(`${API_BASE}/savings/accounts`)
  if (!res.ok) throw new Error('Failed to fetch savings accounts')
  return res.json()
}

export async function fetchCustomerSavings(customerId: string): Promise<SavingsAccountData[]> {
  const res = await fetch(`${API_BASE}/savings/accounts/customer/${customerId}`)
  if (!res.ok) throw new Error('Failed to fetch customer savings')
  return res.json()
}

export async function createSavingsDeposit(payload: {
  customer_id?: string
  account_id?: string
  savings_account_id?: string
  amount: number
  teller_id?: string
  teller_name?: string
  location?: string
  channel?: string
  payment_method?: string
  reference?: string
  notes?: string
}): Promise<{ status: string; reference: string; amount: number; confirmed_balance: number }> {
  const res = await fetch(`${API_BASE}/savings/deposits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customer_id: payload.customer_id || 'c0000001-0001-0001-0001-000000000001',
      account_id: payload.account_id || payload.savings_account_id || 'acct-susu-001',
      amount: payload.amount,
      teller_id: payload.teller_id,
      teller_name: payload.teller_name || 'Accra Central Counter',
      location: payload.location || 'Accra Central',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to deposit savings')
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
  const res = await fetch(`${API_BASE}/savings/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create savings account')
  return res.json()
}

// ── Loans CRUD ───────────────────────────────────────────────────────────────

export async function fetchLoans(): Promise<LoanData[]> {
  const res = await fetch(`${API_BASE}/loans`)
  if (!res.ok) throw new Error('Failed to fetch loans')
  return res.json()
}

export async function fetchCustomerLoans(customerId: string): Promise<LoanData[]> {
  const res = await fetch(`${API_BASE}/loans/customer/${customerId}`)
  if (!res.ok) throw new Error('Failed to fetch customer loans')
  return res.json()
}

export async function fetchLoanApplications(status?: string): Promise<LoanApplicationData[]> {
  const url = status
    ? `${API_BASE}/loans/applications?status=${encodeURIComponent(status)}`
    : `${API_BASE}/loans/applications`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch loan applications')
  return res.json()
}

export async function createLoanApplication(payload: {
  customer_id: string
  customer_name?: string
  customer_phone?: string
  product_name?: string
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
    product_name: payload.product_name || 'Market Trader Working Capital Loan',
    amount_requested: payload.amount_requested,
    term_months: payload.term_months || 6,
    purpose: payload.purpose,
    monthly_income_estimate: payload.monthly_income_estimate || Math.round(payload.amount_requested * 0.4),
    business_type: payload.business_type || 'Retail & Market Trading',
  }
  const res = await fetch(`${API_BASE}/loans/applications`, {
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

export async function reviewLoanApplication(
  applicationId: string,
  payload: {
    decision: 'approved' | 'rejected'
    decision_reason?: string
    notes?: string
    reviewed_by?: string
  }
): Promise<{ status: string; decision: string; application_id: string; loan_id?: string }> {
  const res = await fetch(`${API_BASE}/loans/applications/${applicationId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      decision: payload.decision,
      decision_reason: payload.decision_reason || payload.notes || 'Maker-checker review',
      reviewed_by: payload.reviewed_by || 'David K. Annan (Branch Manager)',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to review loan application')
  }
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
  const res = await fetch(`${API_BASE}/loans/${loanId}/repay`, {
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

export async function reconcileManagerBatch(payload?: {
  manager_id?: string
  manager_name?: string
  batch_reference?: string
  total_amount?: number
  notes?: string
}): Promise<{ status: string; reference: string; reconciled_count: number; total_amount: number }> {
  const res = await fetch(`${API_BASE}/manager/reconcile-batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      manager_id: payload?.manager_id || 'u0000002-m001-m001-m001-000000000001',
      manager_name: payload?.manager_name || 'David K. Annan',
      notes: payload?.notes || 'Accra Central physical cash handover reconciliation',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to reconcile batch')
  }
  return res.json()
}

// ── Users & Staff CRUD ───────────────────────────────────────────────────────

export async function fetchUsers(role?: string): Promise<UserData[]> {
  const url = role ? `${API_BASE}/users?role=${encodeURIComponent(role)}` : `${API_BASE}/users`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch users')
  return res.json()
}

export async function createUser(payload: {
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
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier,
      full_name: payload.full_name,
      role: payload.role,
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
  const res = await fetch(`${API_BASE}/users/${userId}/toggle-active`, {
    method: 'PATCH',
  })
  if (!res.ok) throw new Error('Failed to toggle user active status')
  return res.json()
}

// ── Governance & Audit ───────────────────────────────────────────────────────

export async function fetchGovernanceStats(): Promise<{
  active_clients: number
  active_loans: number
  total_collections: number
  audit_events_count: number
  system_status: string
}> {
  const res = await fetch(`${API_BASE}/governance/stats`)
  if (!res.ok) throw new Error('Failed to fetch governance stats')
  return res.json()
}

export async function fetchAuditEvents(): Promise<AuditEventData[]> {
  const res = await fetch(`${API_BASE}/audit-events`)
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
  const res = await fetch(`${API_BASE}/products`, {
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
  const res = await fetch(`${API_BASE}/products/${id}`, {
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

export async function toggleProductStatus(id: string): Promise<{ id: string; name: string; status: string }> {
  const res = await fetch(`${API_BASE}/products/${id}/toggle-status`, {
    method: 'PATCH',
  })
  if (!res.ok) throw new Error('Failed to toggle product status')
  return res.json()
}

export async function deleteProduct(id: string): Promise<{ status: string; message: string }> {
  const res = await fetch(`${API_BASE}/products/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error('Failed to delete product')
  return res.json()
}

