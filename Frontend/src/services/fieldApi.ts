import { authFetch } from './session'
import { API_BASE } from '../config/api'
export { API_BASE }

export type FieldPaymentAccount = { id: string; number: string; product: string; balance: number }

export interface FieldAssignedCustomer {
  savings_accounts?: FieldPaymentAccount[]
  active_loans?: FieldPaymentAccount[]
  id: string
  account_number: string
  full_name: string
  phone: string
  occupation: string
  business_location?: string
  gps_address?: string
  ghana_card_number: string
  kyc_status: string
  outstanding_loan?: number | null
  susu_balance?: number | null
  susu_account_id?: string | null
  loan_id?: string | null
  products: string
}

export interface CollectionRecord {
  handover_reference?: string | null
  id: string
  reference: string
  customer_id: string
  customer_name: string
  account_id: string
  amount: number
  currency: string
  collection_type: string
  collection_method: string
  officer_id: string
  officer_name: string
  status: string
  location?: string
  timestamp: string
}

export interface DailySummary {
  susu_total: number
  repayment_total: number
  total_collected: number
  receipts_count: number
  susu_count: number
  repayment_count: number
  date: string
  officer_id: string
  officer_name: string
  receipts: CollectionRecord[]
}

export async function fetchFieldAssignedCustomers(officerId?: string): Promise<FieldAssignedCustomer[]> {
  const url = officerId
    ? `${API_BASE}/field/assigned-customers?officer_id=${encodeURIComponent(officerId)}`
    : `${API_BASE}/field/assigned-customers`
  const res = await authFetch(url)
  if (!res.ok) {
    throw new Error(`Failed to fetch assigned customers: ${res.statusText}`)
  }
  return res.json()
}

export async function fetchTodayCollections(officerId?: string): Promise<CollectionRecord[]> {
  const url = officerId
    ? `${API_BASE}/field/collections/today?officer_id=${encodeURIComponent(officerId)}`
    : `${API_BASE}/field/collections/today`
  const res = await authFetch(url)
  if (!res.ok) {
    throw new Error(`Failed to fetch today's collections: ${res.statusText}`)
  }
  return res.json()
}

export async function fetchFieldDailySummary(officerId?: string): Promise<DailySummary> {
  const url = officerId
    ? `${API_BASE}/field/daily-summary?officer_id=${encodeURIComponent(officerId)}`
    : `${API_BASE}/field/daily-summary`
  const res = await authFetch(url)
  if (!res.ok) {
    throw new Error(`Failed to fetch daily summary: ${res.statusText}`)
  }
  return res.json()
}

export async function recordFieldCollection(payload: {
  request_id?: string
  customer_id: string
  customer_name: string
  account_id: string
  amount: number
  collection_type: 'susu' | 'repayment'
  officer_id: string
  officer_name: string
  location?: string
}): Promise<CollectionRecord> {
  const res = await authFetch(`${API_BASE}/field/collections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to record collection')
  }
  return res.json()
}

export async function recordFieldRepayment(payload: {
  request_id?: string
  loan_id: string
  customer_id: string
  customer_name: string
  amount: number
  officer_id: string
  officer_name: string
  location?: string
}): Promise<CollectionRecord> {
  const res = await authFetch(`${API_BASE}/field/repayments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Failed to record loan repayment')
  }
  return res.json()
}
