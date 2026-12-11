import uuid
import datetime
from sqlalchemy import (
    Column,
    String,
    Float,
    Integer,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Text,
    JSON,
)
from sqlalchemy.orm import relationship
from app.db.session import Base


def _uuid():
    return str(uuid.uuid4())


class Branch(Base):
    __tablename__ = "branches"
    id = Column(String, primary_key=True, default=_uuid)
    name = Column(String, nullable=False)
    code = Column(String, default="ACC-01")
    is_active = Column(Boolean, default=True)


class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=_uuid)
    password_hash = Column(String, nullable=True)
    session_version = Column(Integer, nullable=False, default=0)
    recovery_digest = Column(String, nullable=True, unique=True)
    recovery_expires_at = Column(DateTime, nullable=True)
    identifier = Column(String, unique=True, nullable=False)  # Phone or email
    full_name = Column(String, nullable=False)
    role = Column(String, nullable=False)  # customer, field_officer, staff, manager, admin, super_admin
    branch_id = Column(String, ForeignKey("branches.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class Customer(Base):
    __tablename__ = "customers"

    @property
    def sign_in_linked(self):
        return bool(self.user_id)
    id = Column(String, primary_key=True, default=_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    account_number = Column(String, unique=True, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, nullable=True)
    date_of_birth = Column(String, nullable=False)
    gender = Column(String, default="female")
    residential_address = Column(String, nullable=False)
    gps_address = Column(String, nullable=True)
    occupation = Column(String, nullable=False)
    business_location = Column(String, nullable=True)
    ghana_card_number = Column(String, nullable=False)
    next_of_kin_name = Column(String, nullable=False)
    next_of_kin_phone = Column(String, nullable=False)
    next_of_kin_relationship = Column(String, nullable=False)
    kyc_status = Column(String, default="pending_review")  # not_submitted, pending_review, verified_manual, rejected
    assigned_officer_id = Column(String, nullable=True)
    assigned_officer_name = Column(String, nullable=True)
    branch_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class SavingsAccount(Base):
    __tablename__ = "savings_accounts"
    id = Column(String, primary_key=True, default=_uuid)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    account_number = Column(String, unique=True, nullable=False)
    product_type = Column(String, default="susu_daily")
    product_name = Column(String, nullable=False)
    target_amount = Column(Float, default=3000.0)
    daily_contribution = Column(Float, default=50.0)
    confirmed_balance = Column(Float, default=0.0)
    pending_balance = Column(Float, default=0.0)
    status = Column(String, default="active")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class Loan(Base):
    __tablename__ = "loans"
    pricing_terms = Column(JSON, nullable=True)
    id = Column(String, primary_key=True, default=_uuid)
    loan_number = Column(String, unique=True, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    product_name = Column(String, nullable=False)
    principal = Column(Float, nullable=False)
    interest_rate_percentage = Column(Float, default=15.0)
    term_months = Column(Integer, default=6)
    total_repayable = Column(Float, nullable=False)
    total_paid = Column(Float, default=0.0)
    outstanding_balance = Column(Float, nullable=False)
    status = Column(String, default="active")
    purpose = Column(String, nullable=False)
    disbursed_at = Column(DateTime, default=datetime.datetime.utcnow)


class Collection(Base):
    __tablename__ = "collections"
    id = Column(String, primary_key=True, default=_uuid)
    reference = Column(String, unique=True, nullable=False)
    customer_id = Column(String, nullable=False)
    customer_name = Column(String, nullable=False)
    account_id = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="GHS")
    collection_type = Column(String, default="susu")  # "susu" | "repayment"
    collection_method = Column(String, default="cash")
    officer_id = Column(String, nullable=False)
    officer_name = Column(String, nullable=False)
    status = Column(String, default="pending_reconciliation")  # pending_reconciliation, handed_over, reconciled, posted
    handover_reference = Column(String, nullable=True)
    location = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


class JournalEntry(Base):
    __tablename__ = "journal_entries"
    id = Column(String, primary_key=True, default=_uuid)
    reference = Column(String, unique=True, nullable=False)
    source_type = Column(String, nullable=False)
    description = Column(String, nullable=False)
    posted_at = Column(DateTime, default=datetime.datetime.utcnow)
    is_balanced = Column(Boolean, default=True)


class JournalLine(Base):
    __tablename__ = "journal_lines"
    id = Column(String, primary_key=True, default=_uuid)
    entry_id = Column(String, ForeignKey("journal_entries.id"), nullable=False)
    account_name = Column(String, nullable=False)  # e.g. Cash in Vault, Customer Susu Liability
    debit_pesewas = Column(Integer, default=0)
    credit_pesewas = Column(Integer, default=0)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    id = Column(String, primary_key=True, default=_uuid)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    actor_id = Column(String, nullable=True)
    actor_name = Column(String, nullable=False)
    actor_role = Column(String, nullable=False)
    action = Column(String, nullable=False)
    target_entity = Column(String, nullable=False)
    target_id = Column(String, nullable=False)
    details = Column(Text, nullable=False)
    correlation_id = Column(String, nullable=False)


class CustomerGroup(Base):
    __tablename__ = "customer_groups"
    id = Column(String, primary_key=True, default=_uuid)
    branch_id = Column(String, ForeignKey("branches.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    member_ids = Column(JSON, nullable=False)
    leader_id = Column(String, ForeignKey("customers.id"), nullable=True)


class GroupLoanSplit(Base):
    __tablename__ = "group_loan_splits"
    id = Column(String, primary_key=True)
    request_fingerprint = Column(String, nullable=False)
    customer_ids = Column(JSON, nullable=False)


class LoanApplication(Base):
    __tablename__ = "loan_applications"
    assignment_batch_id = Column(String, nullable=True)
    assignment_group_total_pesewas = Column(Integer, nullable=True)
    assignment_group_id = Column(String, ForeignKey("customer_groups.id"), nullable=True)
    offer = Column(JSON, nullable=True)
    pricing_terms = Column(JSON, nullable=True)
    id = Column(String, primary_key=True, default=_uuid)
    application_number = Column(String, unique=True, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    customer_phone = Column(String, nullable=False)
    product_name = Column(String, nullable=False)
    amount_requested = Column(Float, nullable=False)
    term_months = Column(Integer, default=6)
    purpose = Column(String, nullable=False)
    monthly_income_estimate = Column(Float, nullable=False)
    business_type = Column(String, nullable=False)
    status = Column(String, default="under_review")  # under_review, approved, rejected
    reviewed_by = Column(String, nullable=True)
    decision_reason = Column(String, nullable=True)
    submitted_at = Column(DateTime, default=datetime.datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)


class FinancialProduct(Base):
    __tablename__ = "financial_products"

    id = Column(String, primary_key=True, default=_uuid)
    code = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)  # 'savings', 'individual_loan', 'group_loan'
    description = Column(Text, nullable=True)
    status = Column(String, default="active")  # 'active', 'draft', 'archived'

    # Financial Terms
    min_amount = Column(Float, default=100.0)
    max_amount = Column(Float, default=10000.0)
    scheduled_interest_rate = Column(Float, nullable=True)
    pricing_effective_on = Column(Date, nullable=True)
    interest_rate = Column(Float, default=3.5)  # Monthly % for loans, Annual % for savings
    repayment_options = Column(JSON, nullable=True)
    fixed_interest_amount = Column(Float, nullable=True)
    interest_calc_method = Column(String, default="flat")  # 'flat', 'reducing_balance'
    min_tenure_months = Column(Integer, default=1)
    max_tenure_months = Column(Integer, default=12)
    repayment_frequency = Column(String, default="monthly")  # 'daily', 'weekly', 'biweekly', 'monthly'
    processing_fee_pct = Column(Float, default=2.0)
    grace_period_days = Column(Integer, default=7)

    # Savings specific
    cycle_days = Column(Integer, default=31)
    fee_deduction_model = Column(String, default="first_day_commission")  # 'first_day_commission', 'monthly_maintenance', 'none'
    allow_emergency_withdrawal = Column(Boolean, default=False)

    # Group Loan specific
    is_group_loan = Column(Boolean, default=False)
    min_group_size = Column(Integer, default=3)
    max_group_size = Column(Integer, default=10)
    peer_guarantee = Column(Boolean, default=True)  # Joint Liability
    compulsory_savings_pct = Column(Float, default=10.0)  # Security deposit % of loan
    meeting_cycle = Column(String, default="weekly")  # 'weekly', 'biweekly', 'monthly'
    group_leader_approval = Column(Boolean, default=True)

    # Branch ownership & Audit
    branch_id = Column(String, ForeignKey("branches.id"), nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

