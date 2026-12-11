export type Role =
  | 'customer'
  | 'field_officer'
  | 'staff'
  | 'manager'
  | 'admin'
  | 'super_admin'

export type KYCStatus =
  | 'not_submitted'
  | 'pending_review'
  | 'verified_manual'
  | 'rejected'

export interface User {
  id: string
  identifier: string // Phone or email
  fullName: string
  role: Role
  branch: string
  avatarUrl?: string
  lastLoginAt: string
}

export interface CustomerProfile {
  id: string
  userId: string
  accountNumber: string
  fullName: string
  phone: string
  email?: string
  dateOfBirth: string
  gender: 'female' | 'male' | 'other'
  residentialAddress: string
  gpsAddress?: string
  occupation: string
  businessLocation?: string
  ghanaCardNumber: string
  ghanaCardImageFront?: string
  ghanaCardImageBack?: string
  nextOfKinName: string
  nextOfKinPhone: string
  nextOfKinRelationship: string
  kycStatus: KYCStatus
  assignedOfficerId?: string
  assignedOfficerName?: string
  branchId: string
  branchName: string
  createdAt: string
}

export interface SusuScheduleItem {
  id: string
  dayIndex: number
  date: string
  expectedAmount: number
  paidAmount: number
  status: 'paid' | 'pending' | 'missed' | 'upcoming'
  collectionRef?: string
}

export interface SavingsPlan {
  id: string
  customerId: string
  accountNumber: string
  productType: 'susu_daily' | 'target_savings' | 'regular_savings'
  productName: string
  targetAmount: number
  dailyContribution: number
  confirmedBalance: number
  pendingBalance: number
  startDate: string
  endDate: string
  status: 'active' | 'completed' | 'suspended'
  schedules: SusuScheduleItem[]
}

export interface LoanInstalment {
  id: string
  loanId: string
  instalmentNumber: number
  dueDate: string
  principalAmount: number
  interestAmount: number
  feeAmount: number
  totalDue: number
  paidAmount: number
  status: 'paid' | 'upcoming' | 'overdue'
  paidDate?: string
}

export interface Loan {
  id: string
  loanNumber: string
  customerId: string
  customerName: string
  productName: string
  principal: number
  interestRatePercentage: number
  termMonths: number
  totalRepayable: number
  totalPaid: number
  outstandingBalance: number
  disbursedDate: string
  maturityDate: string
  status: 'active' | 'in_arrears' | 'fully_paid' | 'approved_pending_disbursement'
  instalments: LoanInstalment[]
  purpose: string
}

export interface LoanApplication {
  id: string
  applicationNumber: string
  customerId: string
  customerName: string
  customerPhone: string
  productName: string
  amountRequested: number
  termMonths: number
  purpose: string
  monthlyIncomeEstimate: number
  businessType: string
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'offer_ready' | 'offer_accepted' | 'disbursed'
  submittedAt: string
  reviewedBy?: string
  reviewedAt?: string
  decisionReason?: string
}

export type TransactionType =
  | 'susu_deposit'
  | 'loan_disbursement'
  | 'loan_repayment'
  | 'withdrawal'
  | 'fee'

export type TransactionStatus =
  | 'pending_reconciliation'
  | 'reconciled'
  | 'posted'
  | 'rejected'

export interface Transaction {
  id: string
  reference: string
  accountId: string
  customerId: string
  customerName: string
  type: TransactionType
  amount: number
  currency: string
  channel: 'cash_handover' | 'branch_teller' | 'field_deposit'
  status: TransactionStatus
  description: string
  recordedBy: string
  recordedByRole: string
  reconciledBy?: string
  reconciledAt?: string
  timestamp: string
}

export interface CollectionRecord {
  id: string
  reference: string
  customerId: string
  customerName: string
  customerPhone: string
  accountId: string
  planName: string
  amount: number
  currency: string
  collectionMethod: 'cash'
  officerId: string
  officerName: string
  status: 'pending_reconciliation' | 'handed_over' | 'reconciled'
  location: string
  timestamp: string
}

export interface DailySummary {
  officerId: string
  date: string
  totalRecordedCash: number
  totalCollectionsCount: number
  pendingHandoverAmount: number
  reconciledAmount: number
  customersVisited: number
}

export interface AuditEvent {
  id: string
  timestamp: string
  actorId: string
  actorName: string
  actorRole: Role
  action: string
  targetEntity: string
  targetId: string
  details: string
  correlationId: string
}

export interface PermissionItem {
  id: string
  module: string
  name: string
  description: string
  roles: Role[]
}
