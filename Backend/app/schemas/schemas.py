from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime
from uuid import UUID


class UserBase(BaseModel):
    credentials_configured: bool = False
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
    sign_in_linked: bool = False
    id: str
    account_number: str
    full_name: str
    phone: str
    email: Optional[str] = None
    occupation: str
    business_location: Optional[str] = None
    residential_address: Optional[str] = None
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
    product_id: str
    amount: float = Field(gt=0, allow_inf_nan=False)
    term_months: int


class LoanQuoteResponse(BaseModel):
    principal: float
    product_id: str
    product_name: str
    term_months: int
    interest_rate: Optional[float]
    interest_calc_method: str
    total_interest: float
    processing_fee: float
    total_repayable: float
    repayment_frequency: str
    installments: list[float]
    pricing_inputs: Optional[dict] = None
    estimated_apr: Optional[float] = None


class AuditEventOut(BaseModel):
    id: str
    timestamp: datetime
    actor_name: str
    actor_role: str
    action: str
    details: str
    correlation_id: str
    target_entity: str
    target_id: str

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

class FieldPaymentAccount(BaseModel):
    id: str
    number: str
    product: str
    balance: float


class FieldAssignedCustomerOut(BaseModel):
    savings_accounts: list[FieldPaymentAccount] = Field(default_factory=list)
    active_loans: list[FieldPaymentAccount] = Field(default_factory=list)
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
    request_id: Optional[UUID] = None
    customer_id: str
    customer_name: str
    account_id: str         # savings account id OR loan id
    amount: float = Field(gt=0, allow_inf_nan=False)
    collection_type: str    # "susu" | "repayment"
    officer_id: str
    officer_name: str
    location: Optional[str] = None


class FieldRepaymentCreate(BaseModel):
    loan_id: str
    request_id: Optional[UUID] = None
    customer_id: str
    customer_name: str
    amount: float = Field(gt=0, allow_inf_nan=False)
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
    handover_reference: Optional[str] = None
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
    assigned_officer_id: Optional[str] = None
    assigned_officer_name: Optional[str] = None


class CustomerUpdate(BaseModel):
    assigned_officer_id: Optional[str] = None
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
    product_id: str
    expected_quote: Optional[LoanQuoteResponse] = None
    amount_requested: float = Field(gt=0, allow_inf_nan=False)
    term_months: int = 6
    purpose: str
    monthly_income_estimate: float
    business_type: str = "Market Trading"


class CustomerGroupInput(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    member_ids: list[str] = Field(min_length=1, max_length=100)
    leader_id: Optional[str] = None


class LoanAssignmentRow(LoanApplicationCreate):
    group_id: Optional[str] = None


class LoanAssignmentBatch(BaseModel):
    batch_id: UUID
    group_total_pesewas: Optional[int] = Field(default=None, gt=0, le=2_147_483_647)
    applications: list[LoanAssignmentRow] = Field(min_length=1, max_length=100)


class LoanApplicationReviewRequest(BaseModel):
    decision: str  # "approved" | "rejected"
    decision_reason: Optional[str] = None
    reviewed_by: str = "David K. Annan (Manager)"
    disbursement_date: Optional[date] = None


class LoanOfferAcceptance(BaseModel):
    offer_id: str
    customer_id: str


class LoanDisbursementRequest(BaseModel):
    offer_id: str
    payment_reference: str = Field(min_length=1, max_length=120)


class LoanApplicationOut(BaseModel):
    id: str
    assignment_batch_id: Optional[str] = None
    assignment_group_total_pesewas: Optional[int] = None
    assignment_group_id: Optional[str] = None
    application_number: str
    customer_id: str
    customer_name: str
    customer_phone: str
    product_name: str
    pricing_terms: Optional[LoanQuoteResponse] = None
    offer: Optional[dict] = None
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
    request_id: Optional[UUID] = None
    customer_id: str
    account_id: str
    amount: float = Field(gt=0, allow_inf_nan=False)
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
    amount: float = Field(gt=0, allow_inf_nan=False)
    payer_name: str
    payer_phone: str
    payment_method: str = "momo_cash"
    officer_id: Optional[str] = None


class UserCreate(BaseModel):
    initial_password: Optional[str] = Field(default=None, min_length=12, max_length=128)
    identifier: str
    full_name: str
    role: str  # field_officer, staff, manager, admin, super_admin
    branch_id: str = "b1a2c3d4-0001-0001-0001-000000000001"


class RecoveryRedemption(BaseModel):
    code: str = Field(min_length=24, max_length=128)
    password: str = Field(min_length=12, max_length=128)


class StaffCredentialSetup(BaseModel):
    password: str = Field(min_length=12, max_length=128)


class ReceiptCorrectionDecision(BaseModel):
    approve: bool
    reason: str = Field(min_length=1, max_length=500)


class ReceiptCorrectionRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=500)


class HandoverDifferenceRequest(BaseModel):
    receipt_ids: list[str] = Field(min_length=1, max_length=500)
    cash_received: float = Field(ge=0, allow_inf_nan=False)
    notes: str = Field(min_length=1, max_length=500)


class BatchReconcileRequest(BaseModel):
    request_id: UUID
    receipt_ids: list[str] = Field(min_length=1, max_length=500)
    cash_received: float = Field(gt=0, allow_inf_nan=False)
    notes: Optional[str] = None


# ── Financial Products Schemas ───────────────────────────────────────────────

class RepaymentOption(BaseModel):
    term_months: int = Field(ge=1, le=120)
    repayment_frequency: Optional[str] = None
    interest_rate: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    fixed_interest_amount: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)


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
    fixed_interest_amount: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    interest_calc_method: str = "flat"
    min_tenure_months: int = 1
    max_tenure_months: int = 12
    repayment_frequency: str = "monthly"
    repayment_options: Optional[list[RepaymentOption]] = None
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
    fixed_interest_amount: Optional[float] = Field(default=None, ge=0, allow_inf_nan=False)
    interest_calc_method: Optional[str] = None
    min_tenure_months: Optional[int] = None
    max_tenure_months: Optional[int] = None
    repayment_frequency: Optional[str] = None
    repayment_options: Optional[list[RepaymentOption]] = None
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


class ScheduledLoanRate(BaseModel):
    rate: float = Field(ge=0, allow_inf_nan=False)
    effective_on: date


class FinancialProductOut(FinancialProductBase):
    scheduled_interest_rate: Optional[float] = None
    pricing_effective_on: Optional[date] = None
    id: str
    branch_id: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

