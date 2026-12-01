from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class UserBase(BaseModel):
    id: str
    identifier: str
    full_name: str
    role: str
    is_active: bool


class LoginRequest(BaseModel):
    identifier: str
    password: str
    role: Optional[str] = None


class CustomerOut(BaseModel):
    id: str
    account_number: str
    full_name: str
    phone: str
    email: Optional[str] = None
    occupation: str
    business_location: Optional[str] = None
    ghana_card_number: str
    kyc_status: str
    assigned_officer_id: Optional[str] = None
    assigned_officer_name: Optional[str] = None

    class Config:
        from_attributes = True


class CollectionCreate(BaseModel):
    customer_id: str
    customer_name: str
    account_id: str
    amount: float
    officer_id: str
    officer_name: str
    location: Optional[str] = None


class LoanQuoteRequest(BaseModel):
    amount: float
    term_months: int


class LoanQuoteResponse(BaseModel):
    principal: float
    interest_rate: float
    total_interest: float
    total_repayable: float
    monthly_instalment: float


class AuditEventOut(BaseModel):
    id: str
    timestamp: datetime
    actor_name: str
    actor_role: str
    action: str
    details: str
    correlation_id: str

    class Config:
        from_attributes = True


class PaystackChargeInitRequest(BaseModel):
    customer_id: str = "cust-001"
    account_id: str = "sav-001"
    amount: float
    phone: str
    network: str  # "mtn" | "telecel" | "at"
    email: Optional[str] = "customer@otus.com.gh"


class PaystackVerifyRequest(BaseModel):
    reference: str
    account_id: str = "sav-001"
    customer_id: str = "cust-001"
    customer_name: str = "Akua Serwaa Boateng"
    amount: float
    network: str
    phone: str


# ── Field Officer Schemas ────────────────────────────────────────────────────

class FieldAssignedCustomerOut(BaseModel):
    id: str
    account_number: str
    full_name: str
    phone: str
    occupation: str
    business_location: Optional[str] = None
    gps_address: Optional[str] = None
    ghana_card_number: str
    kyc_status: str
    # enriched from joined tables:
    outstanding_loan: Optional[float] = None
    susu_balance: Optional[float] = None
    susu_account_id: Optional[str] = None
    loan_id: Optional[str] = None
    products: str = ""

    class Config:
        from_attributes = True


class FieldCollectionCreate(BaseModel):
    customer_id: str
    customer_name: str
    account_id: str         # savings account id OR loan id
    amount: float
    collection_type: str    # "susu" | "repayment"
    officer_id: str
    officer_name: str
    location: Optional[str] = None


class FieldRepaymentCreate(BaseModel):
    loan_id: str
    customer_id: str
    customer_name: str
    amount: float
    officer_id: str
    officer_name: str
    location: Optional[str] = None


class CollectionOut(BaseModel):
    id: str
    reference: str
    customer_id: str
    customer_name: str
    account_id: str
    amount: float
    currency: str
    collection_type: str
    collection_method: str
    officer_id: str
    officer_name: str
    status: str
    location: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True


class FieldDailySummaryOut(BaseModel):
    susu_total: float
    repayment_total: float
    total_collected: float
    receipts_count: int
    susu_count: int
    repayment_count: int
    date: str
    officer_id: str
    officer_name: str
    receipts: List[CollectionOut]


# ── Full CRUD Schemas ────────────────────────────────────────────────────────

class CustomerCreate(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    date_of_birth: str = "1990-01-01"
    gender: str = "female"
    residential_address: str = "Accra"
    gps_address: Optional[str] = "GA-000-0000"
    occupation: str
    business_location: Optional[str] = "Makola Market"
    ghana_card_number: str
    next_of_kin_name: str = "Next of Kin"
    next_of_kin_phone: str = "+233 24 000 0000"
    next_of_kin_relationship: str = "Relative"
    assigned_officer_id: Optional[str] = "u0000001-f001-f001-f001-000000000001"
    assigned_officer_name: Optional[str] = "Kwame Osei Mensah"


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    occupation: Optional[str] = None
    business_location: Optional[str] = None
    gps_address: Optional[str] = None
    residential_address: Optional[str] = None
    next_of_kin_name: Optional[str] = None
    next_of_kin_phone: Optional[str] = None


class CustomerKYCUpdate(BaseModel):
    kyc_status: str  # verified_manual, pending_review, rejected
    notes: Optional[str] = None


class LoanApplicationCreate(BaseModel):
    customer_id: str
    customer_name: str
    customer_phone: str
    product_name: str = "Market Trader Working Capital Loan"
    amount_requested: float
    term_months: int = 6
    purpose: str
    monthly_income_estimate: float
    business_type: str = "Market Trading"


class LoanApplicationReviewRequest(BaseModel):
    decision: str  # "approved" | "rejected"
    decision_reason: Optional[str] = None
    reviewed_by: str = "David K. Annan (Manager)"


class LoanApplicationOut(BaseModel):
    id: str
    application_number: str
    customer_id: str
    customer_name: str
    customer_phone: str
    product_name: str
    amount_requested: float
    term_months: int
    purpose: str
    monthly_income_estimate: float
    business_type: str
    status: str
    reviewed_by: Optional[str] = None
    decision_reason: Optional[str] = None
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class SavingsDepositCreate(BaseModel):
    customer_id: str
    account_id: str
    amount: float
    teller_id: str = "user-staff-001"
    teller_name: str = "Emmanuel Adjei"
    location: str = "Accra Central Counter"


class SavingsAccountCreate(BaseModel):
    customer_id: str
    product_type: str = "susu_daily"
    product_name: str = "OTUS Daily Susu Plan"
    target_amount: float = 3000.0
    daily_contribution: float = 50.0


class LoanRepayRequest(BaseModel):
    amount: float
    payer_name: str
    payer_phone: str
    payment_method: str = "momo_cash"
    officer_id: Optional[str] = None


class UserCreate(BaseModel):
    identifier: str
    full_name: str
    role: str  # field_officer, staff, manager, admin, super_admin
    branch_id: str = "b1a2c3d4-0001-0001-0001-000000000001"


class BatchReconcileRequest(BaseModel):
    manager_id: str = "u0000008-m001-m001-m001-000000000001"
    manager_name: str = "David K. Annan"
    notes: Optional[str] = "Physical cash count verified and posted"


# ── Financial Products Schemas ───────────────────────────────────────────────

class FinancialProductBase(BaseModel):
    code: str
    name: str
    category: str  # 'savings', 'individual_loan', 'group_loan'
    description: Optional[str] = None
    status: str = "active"  # 'active', 'draft', 'archived'

    # Financial Terms
    min_amount: float = 100.0
    max_amount: float = 10000.0
    interest_rate: float = 3.5
    interest_calc_method: str = "flat"
    min_tenure_months: int = 1
    max_tenure_months: int = 12
    repayment_frequency: str = "monthly"
    processing_fee_pct: float = 2.0
    grace_period_days: int = 7

    # Savings specific
    cycle_days: int = 31
    fee_deduction_model: str = "first_day_commission"
    allow_emergency_withdrawal: bool = False

    # Group Loan specific
    is_group_loan: bool = False
    min_group_size: int = 3
    max_group_size: int = 10
    peer_guarantee: bool = True
    compulsory_savings_pct: float = 10.0
    meeting_cycle: str = "weekly"
    group_leader_approval: bool = True


class FinancialProductCreate(FinancialProductBase):
    branch_id: Optional[str] = None
    created_by: Optional[str] = None


class FinancialProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    min_amount: Optional[float] = None
    max_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    interest_calc_method: Optional[str] = None
    min_tenure_months: Optional[int] = None
    max_tenure_months: Optional[int] = None
    repayment_frequency: Optional[str] = None
    processing_fee_pct: Optional[float] = None
    grace_period_days: Optional[int] = None
    cycle_days: Optional[int] = None
    fee_deduction_model: Optional[str] = None
    allow_emergency_withdrawal: Optional[bool] = None
    is_group_loan: Optional[bool] = None
    min_group_size: Optional[int] = None
    max_group_size: Optional[int] = None
    peer_guarantee: Optional[bool] = None
    compulsory_savings_pct: Optional[float] = None
    meeting_cycle: Optional[str] = None
    group_leader_approval: Optional[bool] = None


class FinancialProductOut(FinancialProductBase):
    id: str
    branch_id: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

