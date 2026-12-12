from sqlalchemy import Numeric, cast, func
import hashlib
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace
import json
import math
import random
import secrets
import uuid

from app.db.session import get_db
from app.models.models import (
    User,
    Customer,
    CustomerGroup,
    GroupLoanSplit,
    SavingsAccount,
    Loan,
    Collection,
    AuditEvent,
    JournalEntry,
    JournalLine,
    Branch,
    LoanApplication,
    FinancialProduct,
)
from app.schemas.schemas import (
    LoginRequest,
    CustomerOut,
    CustomerCreate,
    CustomerUpdate,
    CustomerKYCUpdate,
    CollectionCreate,
    LoanQuoteRequest,
    LoanQuoteResponse,
    LoanApplicationCreate,
    LoanAssignmentBatch,
    CustomerGroupInput,
    LoanApplicationReviewRequest,
    LoanApplicationOut,
    LoanOfferAcceptance,
    LoanDisbursementRequest,
    SavingsDepositCreate,
    SavingsAccountCreate,
    LoanRepayRequest,
    UserCreate,
    HandoverDifferenceRequest,
    StaffCredentialSetup,
    RecoveryRedemption,
    ReceiptCorrectionRequest,
    ReceiptCorrectionDecision,
    UserBase,
    BatchReconcileRequest,
    AuditEventOut,
    PaystackChargeInitRequest,
    PaystackVerifyRequest,
    FieldAssignedCustomerOut,
    FieldCollectionCreate,
    FieldRepaymentCreate,
    CollectionOut,
    FieldDailySummaryOut,
    FinancialProductCreate,
    FinancialProductUpdate,
    ScheduledLoanRate,
    FinancialProductOut,
)
from app.core.config import settings
from app.core.auth import DEMO_AUTH, current_user, customer_for_user, hash_password, issue_session, password_record, require_roles, verify_password
from app.core.loan_pricing import installment_share, money, price_product, quote_product, recalculate, validate_options
from app.core.loan_offers import build_offer

api_router = APIRouter()


def ghana_today():
    return datetime.now(timezone.utc).date()


# ── 1. Authentication ─────────────────────────────────────────────────────────

def session_user(db, user):
    customer = customer_for_user(db, user) if user.role == "customer" else None
    return {
        "id": user.id,
        "identifier": user.identifier,
        "full_name": user.full_name,
        "role": user.role,
        "branch": settings.SINGLE_BRANCH_NAME,
        "customer_id": customer.id if customer else None,
    }


@api_router.get("/auth/config")
def auth_config():
    return {"demo_enabled": DEMO_AUTH}


@api_router.post("/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    if DEMO_AUTH and req.password == "demo-pass" and req.role:
        user = db.query(User).filter_by(role=req.role, is_active=True).order_by(User.id).first()
    else:
        identifier = req.identifier.strip()
        if identifier.startswith("+"):
            identifier = identifier.replace(" ", "")
        user = db.query(User).filter_by(identifier=identifier, is_active=True).first()
        if not verify_password(identifier, req.password, user.password_hash if user else None):
            user = None
    if not user:
        raise HTTPException(401, "Invalid sign-in credentials")
    return {
        "access_token": issue_session(user.id, user.session_version),
        "token_type": "bearer",
        "user": session_user(db, user),
    }


@api_router.post("/auth/recovery/redeem")
def redeem_recovery(req: RecoveryRedemption, db: Session = Depends(get_db)):
    digest = hashlib.sha256(req.code.strip().encode()).hexdigest()
    now = datetime.utcnow()
    target = db.query(User).filter(User.recovery_digest == digest, User.recovery_expires_at > now,
                                   User.is_active.is_(True)).first()
    if not target:
        raise HTTPException(400, "This recovery code is invalid or expired")
    updated = db.query(User).filter(User.id == target.id, User.recovery_digest == digest,
                                   User.recovery_expires_at > datetime.utcnow(), User.is_active.is_(True)).update({
        "password_hash": hash_password(req.password), "session_version": User.session_version + 1,
        "recovery_digest": None, "recovery_expires_at": None,
    }, synchronize_session=False)
    if updated != 1:
        raise HTTPException(400, "This recovery code is invalid or expired")
    db.add(AuditEvent(actor_id=target.id, actor_name=target.full_name, actor_role=target.role,
        action="REDEEM_RECOVERY_CODE", target_entity="User", target_id=target.id,
        correlation_id=target.id, details="Password changed and previous sessions revoked"))
    db.commit()
    return {"status": "ok"}


@api_router.post("/auth/recovery/customers/{customer_id}")
def issue_customer_recovery(customer_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
):
    customer = db.query(Customer).filter_by(id=customer_id, branch_id=user.branch_id).first()
    target = db.get(User, customer.user_id) if customer and customer.user_id else None
    if not target or target.branch_id != user.branch_id or target.role != "customer" or not target.is_active:
        raise HTTPException(404, "Active customer sign-in not found")
    if customer.kyc_status not in {"verified", "verified_manual"}:
        raise HTTPException(422, "Verify the customer's identity before issuing recovery")
    code = secrets.token_urlsafe(24)
    target.recovery_digest = hashlib.sha256(code.encode()).hexdigest()
    target.recovery_expires_at = datetime.utcnow() + timedelta(minutes=15)
    db.add(AuditEvent(actor_id=user.id, actor_name=user.full_name, actor_role=user.role,
        action="ISSUE_RECOVERY_CODE", target_entity="User", target_id=target.id,
        correlation_id=target.id, details="Issued a branch recovery code after identity check"))
    db.commit()
    return {"code": code, "expires_in_minutes": 15}


@api_router.get("/auth/me")
def get_me(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return session_user(db, user)


@api_router.get("/customers", response_model=List[CustomerOut])
def list_customers(db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    return db.query(Customer).filter_by(branch_id=user.branch_id).all()


@api_router.get("/customers/{customer_id}")
def get_customer(customer_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin", "field_officer")),
):
    return authorize_customer_record(db, user, customer_id)


@api_router.post("/customers", response_model=CustomerOut)
def create_customer(req: CustomerCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    officer = db.get(User, req.assigned_officer_id) if req.assigned_officer_id else None
    if req.assigned_officer_id and (
        not officer or officer.role != "field_officer" or officer.branch_id != user.branch_id or not officer.is_active
    ):
        raise HTTPException(422, "Select an active field officer from your branch")
    acct_num = f"OTUS-ACC-{ghana_today().year}-{uuid.uuid4().hex[:10].upper()}"
    cust_id = str(uuid.uuid4())
    cust = Customer(
        id=cust_id,
        account_number=acct_num,
        full_name=req.full_name,
        phone=req.phone,
        email=req.email,
        date_of_birth=req.date_of_birth,
        gender=req.gender,
        residential_address=req.residential_address,
        gps_address=req.gps_address or "GA-183-4921",
        occupation=req.occupation,
        business_location=req.business_location or "Makola Market",
        ghana_card_number=req.ghana_card_number,
        next_of_kin_name=req.next_of_kin_name,
        next_of_kin_phone=req.next_of_kin_phone,
        next_of_kin_relationship=req.next_of_kin_relationship,
        kyc_status="pending_review",
        assigned_officer_id=req.assigned_officer_id,
        assigned_officer_name=officer.full_name if officer else None,
        branch_id=user.branch_id,
    )
    db.add(cust)

    # Automatically create default Susu account for the new customer
    sav = SavingsAccount(
        id=str(uuid.uuid4()),
        customer_id=cust_id,
        account_number=f"SUSU-2026-{random.randint(1000, 9999)}",
        product_type="susu_daily",
        product_name="OTUS Daily Susu Plan",
        target_amount=3000.0,
        daily_contribution=50.0,
        confirmed_balance=0.0,
        pending_balance=0.0,
        status="active",
    )
    db.add(sav)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="CREATE_CUSTOMER",
        target_entity="Customer",
        target_id=cust_id,
        details=f"Registered customer {req.full_name} ({acct_num})",
        correlation_id=str(uuid.uuid4()),
    )
    db.add(audit)
    db.commit()
    db.refresh(cust)
    return cust


@api_router.post("/customers/{customer_id}/credential-setup", response_model=CustomerOut)
def setup_customer_credentials(customer_id: str, req: StaffCredentialSetup, db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
):
    customer = db.query(Customer).filter_by(id=customer_id, branch_id=user.branch_id).first()
    if not customer:
        raise HTTPException(404, "Customer not found")
    if customer.kyc_status not in {"verified", "verified_manual"}:
        raise HTTPException(422, "Verify the customer's identity before setting up sign-in")
    if customer.user_id:
        raise HTTPException(409, "This customer already has a linked sign-in account")
    identifier = "".join(customer.phone.split())
    if not identifier or db.query(User).filter_by(identifier=identifier).first():
        raise HTTPException(409, "This phone number cannot be used for a new sign-in")
    account = User(id=str(uuid.uuid4()), identifier=identifier, full_name=customer.full_name,
                   role="customer", branch_id=user.branch_id, is_active=True, password_hash=hash_password(req.password))
    db.add(account)
    try:
        db.flush()
        changed = db.query(Customer).filter(
            Customer.id == customer.id, Customer.user_id.is_(None), Customer.kyc_status.in_(["verified", "verified_manual"]),
        ).update({"user_id": account.id}, synchronize_session=False)
        if changed != 1:
            raise HTTPException(409, "The customer record changed. Refresh the record and try again")
        db.add(AuditEvent(
            actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="SET_UP_CUSTOMER_CREDENTIALS",
            target_entity="Customer", target_id=customer.id, correlation_id=customer.id, details="Customer sign-in created after identity verification",
        ))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "This phone number is already linked to a sign-in")
    except HTTPException:
        db.rollback()
        raise
    db.refresh(customer)
    return customer


@api_router.put("/customers/{customer_id}", response_model=CustomerOut)
def update_customer(customer_id: str, req: CustomerUpdate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin")),
):
    cust = authorize_customer_record(db, user, customer_id)
    if user.role == "customer" and (req.model_fields_set - {"phone", "email", "residential_address"}):
        raise HTTPException(403, "You can update your contact details only")
    if "assigned_officer_id" in req.model_fields_set:
        if user.role not in {"manager", "admin"}:
            raise HTTPException(403, "Only managers and admins can assign a field officer")
        officer = db.get(User, req.assigned_officer_id) if req.assigned_officer_id else None
        if req.assigned_officer_id and (
            not officer or officer.role != "field_officer" or officer.branch_id != user.branch_id or not officer.is_active
        ):
            raise HTTPException(422, "Select an active field officer from your branch")
        cust.assigned_officer_id = officer.id if officer else None
        cust.assigned_officer_name = officer.full_name if officer else None
    db.add(AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="UPDATE_CUSTOMER",
        target_entity="Customer", target_id=cust.id, details="Updated customer details", correlation_id=cust.id,
    ))
    if req.full_name is not None: cust.full_name = req.full_name
    if req.phone is not None: cust.phone = req.phone
    if req.email is not None: cust.email = req.email
    if req.occupation is not None: cust.occupation = req.occupation
    if req.business_location is not None: cust.business_location = req.business_location
    if req.gps_address is not None: cust.gps_address = req.gps_address
    if req.residential_address is not None: cust.residential_address = req.residential_address
    if req.next_of_kin_name is not None: cust.next_of_kin_name = req.next_of_kin_name
    if req.next_of_kin_phone is not None: cust.next_of_kin_phone = req.next_of_kin_phone
    db.commit()
    db.refresh(cust)
    return cust


@api_router.patch("/customers/{customer_id}/kyc")
def update_customer_kyc(customer_id: str, req: CustomerKYCUpdate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    cust = authorize_customer_record(db, user, customer_id)
    if req.kyc_status not in {"pending_review", "verified_manual", "rejected"}:
        raise HTTPException(422, "Choose a valid identity review status")
    cust.kyc_status = req.kyc_status
    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="UPDATE_CUSTOMER_KYC",
        target_entity="Customer",
        target_id=customer_id,
        details=f"Updated customer {cust.full_name} KYC status to {req.kyc_status}. Notes: {req.notes or 'None'}",
        correlation_id=str(uuid.uuid4()),
    )
    db.add(audit)
    db.commit()
    return {"status": "ok", "customer_id": customer_id, "kyc_status": cust.kyc_status}


# ── 3. Savings & Susu CRUD ────────────────────────────────────────────────────

@api_router.get("/savings/accounts")
def list_savings(db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    return db.query(SavingsAccount).join(Customer, SavingsAccount.customer_id == Customer.id).filter(Customer.branch_id == user.branch_id).all()


@api_router.get("/savings/accounts/{account_id}")
def get_savings_account(account_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin", "field_officer")),
):
    sav = db.query(SavingsAccount).filter(SavingsAccount.id == account_id).first()
    if not sav:
        raise HTTPException(status_code=404, detail="Account not found")
    authorize_customer_record(db, user, sav.customer_id)
    return sav


@api_router.get("/savings/accounts/customer/{customer_id}")
def get_customer_savings(customer_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin", "field_officer")),
):
    authorize_customer_record(db, user, customer_id)
    return db.query(SavingsAccount).filter(SavingsAccount.customer_id == customer_id).all()


@api_router.post("/savings/accounts")
def create_savings_account(req: SavingsAccountCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    authorize_customer_record(db, user, req.customer_id)
    sav_id = str(uuid.uuid4())
    acct_num = f"SUSU-2026-{random.randint(1000, 9999)}"
    sav = SavingsAccount(
        id=sav_id,
        customer_id=req.customer_id,
        account_number=acct_num,
        product_type=req.product_type,
        product_name=req.product_name,
        target_amount=req.target_amount,
        daily_contribution=req.daily_contribution,
        confirmed_balance=0.0,
        pending_balance=0.0,
        status="active",
    )
    db.add(sav)
    db.commit()
    db.refresh(sav)
    return sav


@api_router.post("/savings/deposits")
def teller_counter_deposit(req: SavingsDepositCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager")),
):
    customer = authorize_customer_record(db, user, req.customer_id)
    sav = db.query(SavingsAccount).filter_by(id=req.account_id, customer_id=customer.id, status="active").first()
    if not sav:
        raise HTTPException(404, "Active savings account not found for this customer")
    amount = cash_amount(req.amount)
    reference = cash_reference("DEP", user, req.request_id)
    existing = existing_cash_receipt(db, reference, sav.id, amount)
    if not existing:
        increment_savings(db, sav.id, amount)
        post_cash_receipt(db, reference, user, customer, sav.id, amount, "susu", "teller_cash", "posted", req.location)
        add_cash_journal(db, reference, "TELLER_DEPOSIT", "Cash in Vault", "Customer Savings Liability", amount)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            if not existing_cash_receipt(db, reference, sav.id, amount):
                raise
    db.refresh(sav)
    return {"status": "success", "reference": reference, "amount": float(amount), "confirmed_balance": sav.confirmed_balance}



# ── 4. Loans & Credit Applications CRUD ───────────────────────────────────────

def published_loan_quote(db, product_id, amount, months):
    start = ghana_today()
    pricing = quote_product(db, product_id, amount, months, start)
    return {**pricing, "estimated_apr": build_offer(pricing, start)["estimated_apr"]}


@api_router.post("/loans/quotes", response_model=LoanQuoteResponse)
def calculate_quote(req: LoanQuoteRequest, db: Session = Depends(get_db)):
    product = db.get(FinancialProduct, req.product_id)
    if not product or product.category != "individual_loan" or product.is_group_loan:
        raise HTTPException(404, "This product is not available for borrower estimates")
    return published_loan_quote(db, req.product_id, req.amount, req.term_months)


@api_router.post("/loan-assignments/quote", response_model=LoanQuoteResponse)
def assignment_quote(
    req: LoanQuoteRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin", "staff")),
):
    product = db.get(FinancialProduct, req.product_id)
    if not product or product.branch_id != user.branch_id:
        raise HTTPException(404, "Loan product not found")
    return published_loan_quote(db, req.product_id, req.amount, req.term_months)


@api_router.post("/products/loan-preview", response_model=LoanQuoteResponse)
def preview_product_quote(
    req: LoanQuoteRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    product = db.get(FinancialProduct, req.product_id)
    if not product or product.branch_id != user.branch_id or product.category not in {"individual_loan", "group_loan"}:
        raise HTTPException(404, "Loan product not found")
    start = ghana_today()
    pricing = price_product(product, req.amount, req.term_months, start)
    return {**pricing, "estimated_apr": build_offer(pricing, start)["estimated_apr"]}


@api_router.get("/loans")
def list_loans(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager", "admin")),
):
    return db.query(Loan).join(Customer, Loan.customer_id == Customer.id).filter(Customer.branch_id == user.branch_id).all()


@api_router.get("/loans/customer/{customer_id}")
def get_customer_loans(
    customer_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin")),
):
    authorize_customer_record(db, user, customer_id)
    return db.query(Loan).filter(Loan.customer_id == customer_id).all()


@api_router.post("/loans/applications", response_model=LoanApplicationOut)
def create_loan_application(
    req: LoanApplicationCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager")),
):
    return save_loan_application(req, db, user, str(uuid.uuid4()))


def save_loan_application(req, db, user, app_id, batch_id=None, group_id=None, *, split_total=None):
    customer = db.get(Customer, req.customer_id)
    if not customer or (user.role == "customer" and customer.user_id != user.id) or customer.branch_id != user.branch_id:
        raise HTTPException(404, "Customer not found")
    product = db.get(FinancialProduct, req.product_id)
    if not product or product.branch_id != user.branch_id:
        raise HTTPException(404, "Loan product not found")
    if user.role == "customer" and (product.category != "individual_loan" or product.is_group_loan):
        raise HTTPException(422, "Ask your branch about this loan product")
    pricing = published_loan_quote(db, req.product_id, req.amount_requested, req.term_months)
    if req.expected_quote and req.expected_quote.model_dump(exclude_none=True) != LoanQuoteResponse.model_validate(pricing).model_dump(exclude_none=True):
        raise HTTPException(409, "The quote changed. Refresh it before applying.")
    app_num = f"APP-{ghana_today().year}-{app_id[:12].upper()}"
    loan_app = LoanApplication(
        id=app_id,
        application_number=app_num,
        assignment_batch_id=batch_id,
        assignment_group_id=group_id,
        assignment_group_total_pesewas=split_total,
        customer_id=req.customer_id,
        customer_name=customer.full_name,
        customer_phone=customer.phone,
        product_name=pricing["product_name"],
        pricing_terms=pricing,
        amount_requested=req.amount_requested,
        term_months=req.term_months,
        purpose=req.purpose,
        monthly_income_estimate=req.monthly_income_estimate,
        business_type=req.business_type,
        status="under_review",
    )
    db.add(loan_app)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="SUBMIT_LOAN_APPLICATION",
        target_entity="LoanApplication",
        target_id=app_id,
        details=f"Application {app_num} submitted for GH₵ {req.amount_requested:,.2f} ({req.purpose})",
        correlation_id=app_num,
    )
    db.add(audit)
    if split_total is None:
        db.commit()
        db.refresh(loan_app)
    return loan_app


@api_router.get("/loan-assignments/customers")
def assignment_customers(
    db: Session = Depends(get_db), user: User = Depends(require_roles("manager", "admin")),
):
    return [
        {"id": customer.id, "name": customer.full_name, "account_number": customer.account_number}
        for customer in db.query(Customer).filter_by(branch_id=user.branch_id).order_by(Customer.full_name)
    ]


@api_router.get("/loan-assignments/groups")
def list_assignment_groups(
    db: Session = Depends(get_db), user: User = Depends(require_roles("manager", "admin")),
):
    return db.query(CustomerGroup).filter_by(branch_id=user.branch_id).order_by(CustomerGroup.name).all()


@api_router.post("/loan-assignments/groups")
@api_router.put("/loan-assignments/groups/{group_id}")
def save_assignment_group(
    req: CustomerGroupInput, group_id: Optional[str] = None,
    db: Session = Depends(get_db), user: User = Depends(require_roles("manager", "admin")),
):
    name = req.name.strip()
    if not name:
        raise HTTPException(422, "Enter a group name")
    ids = list(dict.fromkeys(req.member_ids))
    eligible = db.query(Customer).filter(Customer.branch_id == user.branch_id, Customer.id.in_(ids)).count()
    if eligible != len(ids) or (req.leader_id and req.leader_id not in ids):
        raise HTTPException(422, "Select valid branch members and a leader from the group")
    if group_id:
        group = db.query(CustomerGroup).filter_by(id=group_id, branch_id=user.branch_id).first()
        if not group:
            raise HTTPException(404, "Customer group not found")
    else:
        group = CustomerGroup(branch_id=user.branch_id)
        db.add(group)
    group.name = name
    group.member_ids = ids
    group.leader_id = req.leader_id
    db.commit()
    db.refresh(group)
    return group


def assignment_id(batch_id, user, customer_id):
    return str(uuid.uuid5(batch_id, f"{user.branch_id}:{customer_id}"))


def submit_group_split(req, db, user):
    members = req.applications
    member_ids = [entry.customer_id for entry in members]
    group_ids = {entry.group_id for entry in members}
    if len(member_ids) < 2 or len(set(member_ids)) != len(member_ids):
        raise HTTPException(422, "Select at least two distinct group members")
    if len(group_ids) != 1 or not next(iter(group_ids)) or len({entry.product_id for entry in members}) != 1:
        raise HTTPException(422, "Use one saved group and one loan product per split")
    group_id = next(iter(group_ids))
    split_id = str(uuid.uuid5(req.batch_id, f"group-split:{user.branch_id}"))
    payload = {
        "total": req.group_total_pesewas,
        "members": [
            entry.model_dump(mode="json", exclude={"expected_quote", "customer_name", "customer_phone"})
            for entry in sorted(members, key=lambda member: member.customer_id)
        ],
    }
    fingerprint = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()

    def saved_result(record):
        if record.request_fingerprint != fingerprint:
            raise HTTPException(409, "This batch was already submitted with different allocations")
        return {"rows": [
            {"customer_id": customer_id, "application_id": assignment_id(req.batch_id, user, customer_id)}
            for customer_id in record.customer_ids
        ]}

    existing = db.get(GroupLoanSplit, split_id)
    if existing:
        return saved_result(existing)
    allocations = [Decimal(str(entry.amount_requested)) * 100 for entry in members]
    if any(value != value.to_integral_value() for value in allocations) or sum(allocations) != req.group_total_pesewas:
        raise HTTPException(422, "Member amounts must add up exactly to the group total")

    group = db.query(CustomerGroup).filter_by(id=group_id, branch_id=user.branch_id).first()
    if not group:
        raise HTTPException(404, "Saved group not found")
    errors = []
    for entry in members:
        try:
            if entry.customer_id not in group.member_ids:
                raise HTTPException(422, "This customer is no longer a member of the selected group")
            if entry.expected_quote is None:
                raise HTTPException(422, "Preview the current quote before assigning the product")
            if not entry.purpose.strip() or entry.monthly_income_estimate < 0:
                raise HTTPException(422, "Enter a purpose and a nonnegative monthly income")
            with db.no_autoflush:
                save_loan_application(entry, db, user, assignment_id(req.batch_id, user, entry.customer_id),
                                      str(req.batch_id), group_id, split_total=req.group_total_pesewas)
        except HTTPException as error:
            errors.append({"customer_id": entry.customer_id, "error": error.detail})
    if errors:
        db.rollback()
        return {"rows": errors}

    record = GroupLoanSplit(id=split_id, request_fingerprint=fingerprint, customer_ids=member_ids)
    db.add(record)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        existing = db.get(GroupLoanSplit, split_id)
        if existing:
            return saved_result(existing)
        raise HTTPException(409, "Could not save this split as one batch") from error
    return saved_result(record)


@api_router.post("/loan-assignments")
def submit_loan_assignments(
    req: LoanAssignmentBatch, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    if req.group_total_pesewas is not None:
        return submit_group_split(req, db, user)
    if db.get(GroupLoanSplit, str(uuid.uuid5(req.batch_id, f"group-split:{user.branch_id}"))):
        raise HTTPException(409, "This batch was already submitted as a group split")
    rows = []
    seen = set()
    for entry in req.applications:
        if entry.customer_id in seen:
            continue
        seen.add(entry.customer_id)
        key = assignment_id(req.batch_id, user, entry.customer_id)
        existing = db.get(LoanApplication, key)
        if existing:
            rows.append({"customer_id": entry.customer_id, "application_id": existing.id})
            continue
        try:
            if entry.expected_quote is None:
                raise HTTPException(422, "Preview the current quote before assigning the product")
            if entry.group_id:
                group = db.query(CustomerGroup).filter_by(id=entry.group_id, branch_id=user.branch_id).first()
                if not group or entry.customer_id not in group.member_ids:
                    raise HTTPException(422, "This customer is no longer a member of the selected group")
            application = save_loan_application(entry, db, user, key, str(req.batch_id), entry.group_id)
            rows.append({"customer_id": entry.customer_id, "application_id": application.id})
        except HTTPException as error:
            db.rollback()
            rows.append({"customer_id": entry.customer_id, "error": error.detail})
        except IntegrityError:
            db.rollback()
            existing = db.get(LoanApplication, key)
            rows.append({"customer_id": entry.customer_id, **(
                {"application_id": key} if existing else {"error": "Could not save this assignment"}
            )})
    return {"rows": rows}


@api_router.get("/loans/applications", response_model=List[LoanApplicationOut])
def list_loan_applications(
    status: Optional[str] = None,
    customer_id: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin", "super_admin")),
):
    query = db.query(LoanApplication).join(Customer, LoanApplication.customer_id == Customer.id)
    if user.role == "customer":
        query = query.filter(Customer.user_id == user.id)
    elif user.role != "super_admin":
        query = query.filter(Customer.branch_id == user.branch_id)
    if status:
        query = query.filter(LoanApplication.status == status)
    if customer_id:
        query = query.filter(LoanApplication.customer_id == customer_id)
    return query.order_by(LoanApplication.submitted_at.desc()).all()


def application_or_404(db, application_id, user):
    application = db.get(LoanApplication, application_id)
    customer = db.get(Customer, application.customer_id) if application else None
    if not customer or customer.branch_id != user.branch_id or (user.role == "customer" and customer.user_id != user.id):
        raise HTTPException(404, "Loan application not found")
    return application


def application_audit(db, application, user, action, details):
    db.add(AuditEvent(
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action=action,
        target_entity="LoanApplication",
        target_id=application.id,
        details=details,
        correlation_id=application.application_number,
    ))


def application_transition(db, application, allowed_statuses, changes):
    updated = db.query(LoanApplication).filter(
        LoanApplication.id == application.id,
        LoanApplication.status.in_(allowed_statuses),
        LoanApplication.reviewed_at == application.reviewed_at,
    ).update(changes, synchronize_session=False)
    if updated != 1:
        raise HTTPException(409, "The application changed. Refresh it and try again.")


def legacy_pricing(application):
    principal = money(application.amount_requested)
    interest = money(principal * 15 / 100)
    total = principal + interest
    months = application.term_months
    return {
        "product_id": "legacy",
        "product_name": application.product_name,
        "principal": float(principal),
        "term_months": months,
        "interest_rate": 0.15,
        "interest_calc_method": "legacy_flat_for_term",
        "total_interest": float(interest),
        "processing_fee": 0.0,
        "total_repayable": float(total),
        "repayment_frequency": "monthly",
        "installments": [float(installment_share(total, months, index)) for index in range(months)],
    }


@api_router.post("/loans/applications/{application_id}/review", response_model=LoanApplicationOut)
def review_loan_application(
    application_id: str, req: LoanApplicationReviewRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    application = application_or_404(db, application_id, user)
    if req.decision not in {"approved", "rejected"}:
        raise HTTPException(422, "Choose approved or rejected")
    changes = {
        "reviewed_by": user.full_name,
        "decision_reason": req.decision_reason,
        "reviewed_at": datetime.utcnow(),
    }
    if req.decision == "approved":
        if application.amount_requested > settings.MANAGER_APPROVAL_LIMIT_GHS:
            raise HTTPException(403, "This loan exceeds the branch manager approval limit")
        if not req.disbursement_date or req.disbursement_date < ghana_today():
            raise HTTPException(422, "Choose a disbursement date of today or later")
        allowed = {"under_review", "offer_ready", "offer_accepted"}
        pricing = application.pricing_terms or legacy_pricing(application)
        if pricing.get("pricing_inputs"):
            pricing = recalculate(pricing, req.disbursement_date)
        offer = build_offer(pricing, req.disbursement_date)
        changes.update(status="offer_ready", offer=offer, pricing_terms={**pricing, "estimated_apr": offer["estimated_apr"]})
        action = "LOAN_OFFER_ISSUED"
    else:
        allowed = {"under_review"}
        changes["status"] = "rejected"
        action = "LOAN_APPLICATION_REJECTED"
    application_transition(db, application, allowed, changes)
    application_audit(db, application, user, action, req.decision_reason or "Policy criteria")
    db.commit()
    db.refresh(application)
    return application


@api_router.post("/loans/applications/{application_id}/accept-offer", response_model=LoanApplicationOut)
def accept_loan_offer(
    application_id: str, req: LoanOfferAcceptance, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer")),
):
    application = application_or_404(db, application_id, user)
    if application.customer_id != req.customer_id:
        raise HTTPException(404, "Loan application not found")
    offer = application.offer
    if not offer or offer["id"] != req.offer_id:
        raise HTTPException(409, "This offer has changed. Review the latest offer.")
    if application.status in {"offer_accepted", "disbursed"}:
        return application
    if date.fromisoformat(offer["disbursement_date"]) < ghana_today():
        raise HTTPException(409, "This offer has expired. Ask the branch for an updated offer.")
    signed_offer = {**offer, "accepted_at": datetime.utcnow().isoformat() + "Z"}
    application_transition(db, application, {"offer_ready"}, {"status": "offer_accepted", "offer": signed_offer})
    application_audit(db, application, user, "LOAN_OFFER_ACCEPTED", offer["id"])
    db.commit()
    db.refresh(application)
    return application


@api_router.post("/loans/applications/{application_id}/disburse", response_model=LoanApplicationOut)
def disburse_loan(
    application_id: str, req: LoanDisbursementRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    application = application_or_404(db, application_id, user)
    offer = application.offer
    reference = req.payment_reference.strip()
    if not reference:
        raise HTTPException(422, "Enter the confirmed payment reference")
    if not offer or offer["id"] != req.offer_id:
        raise HTTPException(409, "This offer has changed. Refresh the application.")
    if application.status == "disbursed" and offer.get("payment_reference") == reference:
        return application
    if not offer["accepted_at"] or application.status != "offer_accepted":
        raise HTTPException(409, "The customer must accept the offer before disbursement")
    if date.fromisoformat(offer["disbursement_date"]) != ghana_today():
        raise HTTPException(409, "Confirm on the agreed disbursement date. Issue an updated offer if the date changes.")

    pricing = application.pricing_terms
    loan_id = str(uuid.uuid4())
    disbursed_offer = {**offer, "loan_id": loan_id, "payment_reference": reference}
    application_transition(db, application, {"offer_accepted"}, {"status": "disbursed", "offer": disbursed_offer})
    db.add(Loan(
        id=loan_id,
        loan_number=f"LN-{ghana_today().year}-{loan_id[:8].upper()}",
        customer_id=application.customer_id,
        customer_name=application.customer_name,
        product_name=application.product_name,
        principal=pricing["principal"],
        interest_rate_percentage=round((pricing["interest_rate"] or 0) * 100, 8),
        pricing_terms={**pricing, "schedule": offer["schedule"]},
        term_months=application.term_months,
        total_repayable=pricing["total_repayable"],
        total_paid=0.0,
        outstanding_balance=pricing["total_repayable"],
        status="active",
        purpose=application.purpose,
        disbursed_at=datetime.utcnow(),
    ))
    entry_id = str(uuid.uuid4())
    principal_pesewas = int(money(pricing["principal"]) * 100)
    db.add(JournalEntry(
        id=entry_id, reference=f"LOAN-DISB-{reference}", source_type="loan_disbursement",
        description=f"Confirmed disbursement for {application.application_number}",
    ))
    db.add_all([
        JournalLine(entry_id=entry_id, account_name="Loan Principal Receivable", debit_pesewas=principal_pesewas),
        JournalLine(entry_id=entry_id, account_name="Disbursement Clearing", credit_pesewas=principal_pesewas),
    ])
    application_audit(db, application, user, "LOAN_DISBURSED", reference)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "This payment reference has already been used") from error
    db.refresh(application)
    return application


def authorize_customer_record(db, user, customer_id):
    customer = db.get(Customer, customer_id)
    if not customer or customer.branch_id != user.branch_id or (user.role == "customer" and customer.user_id != user.id):
        raise HTTPException(404, "Customer record not found")
    if user.role == "field_officer" and customer.assigned_officer_id != user.id:
        raise HTTPException(404, "Customer is not assigned to you")
    return customer


def loan_installments(loan, as_of):
    terms = loan.pricing_terms or {}
    unapplied = money(loan.total_paid)
    installments = []
    for item in terms.get("schedule", []):
        due = money(item["amount"])
        paid = min(due, unapplied)
        unapplied -= paid
        status = "paid" if paid == due else "overdue" if item["due_date"] < as_of.isoformat() else "upcoming"
        installments.append({**item, "paid": float(paid), "remaining": float(due - paid), "status": status})

    return installments


@api_router.get("/loans/{loan_id}/statement")
def loan_statement(
    loan_id: str, customer_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin")),
):
    authorize_customer_record(db, user, customer_id)
    loan = db.query(Loan).filter_by(id=loan_id, customer_id=customer_id).first()
    if not loan:
        raise HTTPException(404, "Loan not found")
    installments = loan_installments(loan, ghana_today())
    payments = db.query(Collection).filter_by(account_id=loan.id, collection_type="repayment").order_by(
        Collection.timestamp, Collection.id
    ).all()
    return {
        "loan_number": loan.loan_number,
        "total_paid": loan.total_paid,
        "outstanding_balance": loan.outstanding_balance,
        "installments": installments,
        "payments": [
            {"reference": item.reference, "amount": item.amount, "timestamp": item.timestamp, "status": item.status}
            for item in payments
        ],
    }


def apply_loan_payment(db, loan, amount):
    payment = money(amount)
    if payment <= 0 or payment != Decimal(str(amount)):
        raise HTTPException(422, "Enter a positive repayment with up to two decimal places")
    outstanding = money(loan.outstanding_balance)
    if payment > outstanding or loan.status not in {"active", "in_arrears", "overdue"}:
        raise HTTPException(422, "The repayment exceeds the balance or the loan is closed")
    remaining = outstanding - payment
    updated = db.query(Loan).filter_by(
        id=loan.id, outstanding_balance=loan.outstanding_balance, total_paid=loan.total_paid, status=loan.status
    ).update({
        "total_paid": float(money(loan.total_paid) + payment),
        "outstanding_balance": float(remaining),
        "status": "completed" if not remaining else loan.status,
    })
    if updated != 1:
        raise HTTPException(409, "The loan balance changed. Refresh it before posting the repayment.")


@api_router.post("/loans/{loan_id}/repay")
def repay_loan(
    loan_id: str, req: LoanRepayRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager")),
):
    if user.role == "customer":
        raise HTTPException(403, "Customer repayments require a verified payment")
    loan = db.query(Loan).filter(Loan.id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    authorize_customer_record(db, user, loan.customer_id)

    apply_loan_payment(db, loan, req.amount)

    ref = f"REP-{ghana_today().year}-{uuid.uuid4().hex[:12].upper()}"
    col = Collection(
        id=str(uuid.uuid4()),
        reference=ref,
        customer_id=loan.customer_id,
        customer_name=loan.customer_name,
        account_id=loan.id,
        amount=req.amount,
        currency="GHS",
        collection_type="repayment",
        collection_method=req.payment_method,
        officer_id=req.officer_id or "gateway-momo",
        officer_name="Mobile Money / Cash",
        status="posted",
        location="Accra Central",
    )
    db.add(col)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="LOAN_REPAYMENT",
        target_entity="Loan",
        target_id=loan_id,
        details=f"Loan repayment GH₵ {req.amount:,.2f} recorded for {loan.customer_name}. Outstanding: GH₵ {loan.outstanding_balance:,.2f}",
        correlation_id=ref,
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "reference": ref,
        "amount": req.amount,
        "outstanding_balance": loan.outstanding_balance,
        "total_paid": loan.total_paid,
    }


# ── 5. Field Officer Specific Endpoints ──────────────────────────────────────

def cash_amount(value):
    amount = money(value)
    if amount <= 0 or amount != Decimal(str(value)):
        raise HTTPException(422, "Enter a positive amount with up to two decimal places")
    return amount


def cash_reference(prefix, user, request_id):
    identifier = uuid.uuid5(request_id, f"{prefix}:{user.id}") if request_id else uuid.uuid4()
    return f"{prefix}-{identifier.hex.upper()}"


def existing_cash_receipt(db, reference, account_id, amount):
    item = db.query(Collection).filter_by(reference=reference).first()
    if item and (item.account_id != account_id or money(item.amount) != amount):
        raise HTTPException(409, "This receipt reference was already used for different payment details")
    return item


def increment_savings(db, account_id, amount):
    db.query(SavingsAccount).filter_by(id=account_id).update({
        SavingsAccount.confirmed_balance: func.round(cast(SavingsAccount.confirmed_balance + float(amount), Numeric), 2),
    })


def post_cash_receipt(db, reference, user, customer, account_id, amount, kind, method, status, location):
    receipt = Collection(
        id=str(uuid.uuid4()), reference=reference, customer_id=customer.id, customer_name=customer.full_name,
        account_id=account_id, amount=float(amount), currency="GHS", collection_type=kind,
        collection_method=method, officer_id=user.id, officer_name=user.full_name, status=status, location=location,
    )
    db.add(receipt)
    db.add(AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="RECORD_CASH_RECEIPT",
        target_entity="Collection", target_id=receipt.id, details=f"{kind} cash received: GHS {amount}",
        correlation_id=reference,
    ))
    return receipt


def add_cash_journal(db, reference, source, debit, credit, amount):
    entry = JournalEntry(id=str(uuid.uuid4()), reference=reference, source_type=source, description=source)
    db.add(entry)
    pesewas = int(amount * 100)
    db.add_all([
        JournalLine(entry_id=entry.id, account_name=debit, debit_pesewas=pesewas),
        JournalLine(entry_id=entry.id, account_name=credit, credit_pesewas=pesewas),
    ])
    return entry


def today_receipts(db, user):
    start = datetime.combine(ghana_today(), time.min)
    return db.query(Collection).filter(
        Collection.officer_id == user.id,
        Collection.timestamp >= start,
        Collection.timestamp < start + timedelta(days=1),
    ).order_by(Collection.timestamp.desc())


@api_router.get("/field/assigned-customers", response_model=List[FieldAssignedCustomerOut])
def get_assigned_customers(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    customers = db.query(Customer).filter_by(branch_id=user.branch_id, assigned_officer_id=user.id).all()

    results = []
    for c in customers:
        savings = db.query(SavingsAccount).filter_by(customer_id=c.id, status="active").order_by(SavingsAccount.account_number).all()
        loans = db.query(Loan).filter(Loan.customer_id == c.id, Loan.outstanding_balance > 0).order_by(Loan.loan_number).all()
        sav = savings[0] if savings else None
        loan = loans[0] if loans else None

        products = []
        if loan:
            products.append("Loan")
        if sav:
            products.append("Susu")

        results.append(
            FieldAssignedCustomerOut(
                id=c.id,
                account_number=c.account_number,
                full_name=c.full_name,
                phone=c.phone,
                occupation=c.occupation,
                business_location=c.business_location,
                gps_address=c.gps_address,
                ghana_card_number=c.ghana_card_number,
                kyc_status=c.kyc_status,
                outstanding_loan=loan.outstanding_balance if loan else None,
                susu_balance=sav.confirmed_balance if sav else None,
                savings_accounts=[dict(id=item.id, number=item.account_number, product=item.product_name, balance=item.confirmed_balance) for item in savings],
                active_loans=[dict(id=item.id, number=item.loan_number, product=item.product_name, balance=item.outstanding_balance) for item in loans],
                susu_account_id=sav.id if sav else None,
                loan_id=loan.id if loan else None,
                products=", ".join(products) if products else "None",
            )
        )
    return results


@api_router.get("/field/collections/today", response_model=List[CollectionOut])
def get_today_collections(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    return today_receipts(db, user).all()


@api_router.post("/field/collections", response_model=CollectionOut)
def record_field_collection(
    req: FieldCollectionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    customer = authorize_customer_record(db, user, req.customer_id)
    if req.collection_type != "susu":
        raise HTTPException(422, "Use loan repayment to record a loan payment")
    account = db.query(SavingsAccount).filter_by(id=req.account_id, customer_id=customer.id, status="active").first()
    if not account:
        raise HTTPException(404, "Active savings account not found for this customer")
    amount = cash_amount(req.amount)
    reference = cash_reference("COL", user, req.request_id)
    existing = existing_cash_receipt(db, reference, account.id, amount)
    if existing:
        return existing
    increment_savings(db, account.id, amount)
    receipt = post_cash_receipt(db, reference, user, customer, account.id, amount, "susu", "cash",
                                "pending_reconciliation", req.location)
    add_cash_journal(db, reference, "FIELD_COLLECTION", "Field Cash Clearing", "Customer Savings Liability", amount)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = existing_cash_receipt(db, reference, account.id, amount)
        if existing:
            return existing
        raise
    db.refresh(receipt)
    return receipt


@api_router.post("/field/repayments", response_model=CollectionOut)
def record_field_repayment(
    req: FieldRepaymentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    customer = authorize_customer_record(db, user, req.customer_id)
    loan = db.query(Loan).filter_by(id=req.loan_id, customer_id=customer.id).first()
    if not loan:
        raise HTTPException(404, "Loan not found for this customer")
    amount = cash_amount(req.amount)
    reference = cash_reference("COL-REP", user, req.request_id)
    existing = existing_cash_receipt(db, reference, loan.id, amount)
    if existing:
        return existing
    apply_loan_payment(db, loan, req.amount)
    receipt = post_cash_receipt(db, reference, user, customer, loan.id, amount, "repayment", "cash",
                                "pending_reconciliation", req.location)
    add_cash_journal(db, reference, "FIELD_REPAYMENT", "Field Cash Clearing", "Loan Repayment Clearing", amount)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = existing_cash_receipt(db, reference, loan.id, amount)
        if existing:
            return existing
        raise
    db.refresh(receipt)
    return receipt


@api_router.get("/field/daily-summary", response_model=FieldDailySummaryOut)
def get_field_daily_summary(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    receipts = today_receipts(db, user).all()
    posted_receipts = [receipt for receipt in receipts if receipt.status != "reversed"]

    susu_total = sum(c.amount for c in posted_receipts if c.collection_type == "susu")
    repayment_total = sum(c.amount for c in posted_receipts if c.collection_type == "repayment")
    total_collected = susu_total + repayment_total

    susu_count = sum(1 for c in posted_receipts if c.collection_type == "susu")
    repayment_count = sum(1 for c in posted_receipts if c.collection_type == "repayment")

    return FieldDailySummaryOut(
        susu_total=susu_total,
        repayment_total=repayment_total,
        total_collected=total_collected,
        receipts_count=len(posted_receipts),
        susu_count=susu_count,
        repayment_count=repayment_count,
        date=str(ghana_today()),
        officer_id=user.id,
        officer_name=user.full_name,
        receipts=receipts,
    )


# ── 6. Manager Reconciliation to General Ledger ──────────────────────────────

@api_router.get("/manager/handover-differences", response_model=List[AuditEventOut])
def list_handover_differences(db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    return db.query(AuditEvent).join(User, AuditEvent.target_id == User.id).filter(
        User.branch_id == user.branch_id, AuditEvent.action == "RECORD_HANDOVER_DIFFERENCE",
    ).order_by(AuditEvent.timestamp.desc()).limit(100).all()


@api_router.post("/manager/handover-differences", response_model=AuditEventOut)
def record_handover_difference(req: HandoverDifferenceRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    receipt_ids = sorted(set(req.receipt_ids))
    receipts = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
        Customer.branch_id == user.branch_id, Collection.id.in_(receipt_ids),
        Collection.status == "pending_reconciliation", Collection.collection_method == "cash",
    ).all()
    if len(receipts) != len(receipt_ids) or len({item.officer_id for item in receipts}) != 1:
        raise HTTPException(409, "Refresh the handover and select one officer's pending receipts")
    expected = sum((money(item.amount) for item in receipts), Decimal(0))
    received = money(req.cash_received)
    if expected == received or not req.notes.strip():
        raise HTTPException(422, "Record a difference and enter a follow-up note")
    event = AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="RECORD_HANDOVER_DIFFERENCE",
        target_entity="User", target_id=receipts[0].officer_id,
        correlation_id=f"DIFF-{uuid.uuid4().hex[:12].upper()}",
        details=json.dumps({"expected": str(expected), "received": str(received),
                            "difference": str(received - expected), "receipt_references": sorted(item.reference for item in receipts),
                            "note": req.notes.strip()}),
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@api_router.post("/manager/reconcile-batch")
def reconcile_manager_batch(req: BatchReconcileRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    reference = cash_reference("HANDOVER", user, req.request_id)
    amount = cash_amount(req.cash_received)
    receipt_ids = sorted(set(req.receipt_ids))
    signature = hashlib.sha256(json.dumps([receipt_ids, str(amount)]).encode()).hexdigest()

    def result():
        return {"status": "success", "reference": reference, "reconciled_count": len(receipt_ids), "total_amount": float(amount)}

    existing = db.query(JournalEntry).filter_by(reference=reference).first()
    if existing:
        if existing.description != signature:
            raise HTTPException(409, "This handover reference was already used for a different batch")
        return result()
    pending = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
        Customer.branch_id == user.branch_id, Collection.id.in_(receipt_ids),
        Collection.status == "pending_reconciliation", Collection.collection_method == "cash",
    ).all()
    if len(pending) != len(receipt_ids):
        raise HTTPException(409, "The receipt list changed. Refresh it before confirming cash.")
    if sum(money(item.amount) for item in pending) != amount:
        raise HTTPException(422, "Cash received must match the receipt total")
    changed = db.query(Collection).filter(
        Collection.id.in_(receipt_ids), Collection.status == "pending_reconciliation",
    ).update({"status": "reconciled", "handover_reference": reference}, synchronize_session=False)
    if changed != len(receipt_ids):
        db.rollback()
        existing = db.query(JournalEntry).filter_by(reference=reference).first()
        if existing and existing.description == signature:
            return result()
        raise HTTPException(409, "The receipt list changed. Refresh it before confirming cash.")
    journal = JournalEntry(id=str(uuid.uuid4()), reference=reference, source_type="CASH_HANDOVER", description=signature)
    db.add(journal)
    db.add(JournalLine(entry_id=journal.id, account_name="Cash in Vault", debit_pesewas=int(amount * 100)))
    ledger_refs = {
        ref for (ref,) in db.query(JournalEntry.reference).filter(JournalEntry.reference.in_([item.reference for item in pending]))
    }
    credits = {}
    for item in pending:
        account = "Field Cash Clearing" if item.reference in ledger_refs else (
            "Loan Repayment Clearing" if item.collection_type == "repayment" else "Customer Savings Liability"
        )
        credits[account] = credits.get(account, 0) + int(money(item.amount) * 100)
    db.add_all([JournalLine(entry_id=journal.id, account_name=account, credit_pesewas=value) for account, value in credits.items()])
    db.add(AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="CONFIRM_CASH_HANDOVER",
        target_entity="JournalEntry", target_id=journal.id, correlation_id=reference,
        details=f"Received GHS {amount} for {len(receipt_ids)} receipts. {req.notes or ''}".strip(),
    ))
    db.commit()
    return result()


def user_access_view(target):
    return UserBase(
        id=target.id, identifier=target.identifier, full_name=target.full_name, role=target.role,
        is_active=target.is_active, credentials_configured=bool(target.password_hash or password_record(target.identifier)),
    )


@api_router.get("/users", response_model=List[UserBase])
def list_users(role: Optional[str] = None, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin", "super_admin")),
):
    query = db.query(User)
    if user.role != "super_admin":
        query = query.filter(User.branch_id == user.branch_id, User.role != "super_admin")
    if role:
        query = query.filter(User.role == role)
    return [user_access_view(target) for target in query.all()]


@api_router.post("/users", response_model=UserBase)
def create_user(req: UserCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "super_admin")),
):
    actor = user
    allowed = {"field_officer", "staff", "manager"} if actor.role == "admin" else {"field_officer", "staff", "manager", "admin"}
    if req.role not in allowed:
        raise HTTPException(403, "You cannot create a user with that role")
    if db.query(User).filter_by(identifier=req.identifier).first():
        raise HTTPException(409, "An account already uses that sign-in identifier")
    u_id = str(uuid.uuid4())
    user = User(
        id=u_id,
        identifier=req.identifier,
        password_hash=hash_password(req.initial_password) if req.initial_password else None,
        full_name=req.full_name,
        role=req.role,
        branch_id=actor.branch_id,
        is_active=True,
    )
    db.add(user)
    db.add(AuditEvent(
        actor_id=actor.id, actor_name=actor.full_name, actor_role=actor.role, action="CREATE_STAFF_ACCOUNT",
        target_entity="User", target_id=user.id, details=f"Created {user.role} account", correlation_id=user.id,
    ))
    db.commit()
    db.refresh(user)
    return user_access_view(user)


@api_router.post("/users/{user_id}/credential-setup", response_model=UserBase)
def setup_staff_credentials(user_id: str, req: StaffCredentialSetup, db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "super_admin")),
):
    target = db.get(User, user_id)
    if not target or target.branch_id != user.branch_id:
        raise HTTPException(404, "Staff account not found")
    roles = {"staff", "field_officer", "manager"} | ({"admin"} if user.role == "super_admin" else set())
    if target.role not in roles or target.id == user.id:
        raise HTTPException(403, "You cannot set up access for this account")
    if password_record(target.identifier) or target.password_hash:
        raise HTTPException(409, "This account already has sign-in credentials")
    changed = db.query(User).filter(User.id == user_id, User.password_hash.is_(None)).update(
        {"password_hash": hash_password(req.password)}, synchronize_session=False,
    )
    if changed != 1:
        raise HTTPException(409, "This account already has sign-in credentials")
    db.add(AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="SET_UP_STAFF_CREDENTIALS",
        target_entity="User", target_id=user_id, correlation_id=user_id, details="Initial sign-in credentials configured",
    ))
    db.commit()
    db.refresh(target)
    return user_access_view(target)


@api_router.patch("/users/{user_id}/toggle-active")
def toggle_user_active(user_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "super_admin")),
):
    target = db.get(User, user_id)
    if not target or target.branch_id != user.branch_id:
        raise HTTPException(404, "User not found")
    if target.id == user.id or target.role == "super_admin" or (user.role == "admin" and target.role == "admin"):
        raise HTTPException(403, "You cannot change access for this user")
    target.is_active = not target.is_active
    db.add(AuditEvent(
        actor_id=user.id, actor_name=user.full_name, actor_role=user.role, action="SET_STAFF_ACCESS",
        target_entity="User", target_id=target.id, details="Access enabled" if target.is_active else "Access disabled",
        correlation_id=target.id,
    ))
    db.commit()
    return {"status": "ok", "user_id": target.id, "is_active": target.is_active}


# ── 8. Collections & Reconciliation General Endpoints ────────────────────────

@api_router.get("/collections")
def list_collections(db: Session = Depends(get_db),
    user: User = Depends(require_roles("customer", "staff", "manager", "admin")),
):
    query = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(Customer.branch_id == user.branch_id)
    if user.role == "customer":
        query = query.filter(Customer.user_id == user.id)
    return query.order_by(Collection.timestamp.desc()).all()


@api_router.post("/collections")
def create_collection(req: CollectionCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("field_officer")),
):
    return record_field_collection(FieldCollectionCreate(
        **req.model_dump(), collection_type="susu",
    ), db, user)


@api_router.get("/manager/receipt-corrections", response_model=List[AuditEventOut])
def list_receipt_corrections(db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    decided = db.query(AuditEvent.target_id).filter(AuditEvent.target_entity == "Collection",
        AuditEvent.action.in_(["APPROVE_RECEIPT_REVERSAL", "DECLINE_RECEIPT_CORRECTION"]))
    return db.query(AuditEvent).join(Collection, AuditEvent.target_id == Collection.id).join(
        Customer, Collection.customer_id == Customer.id,
    ).filter(Customer.branch_id == user.branch_id, AuditEvent.action == "REQUEST_RECEIPT_CORRECTION",
             ~AuditEvent.target_id.in_(decided)).order_by(
        AuditEvent.timestamp.desc(),
    ).limit(100).all()


@api_router.post("/collections/{receipt_id}/correction-request", response_model=AuditEventOut)
def request_receipt_correction(receipt_id: str, req: ReceiptCorrectionRequest, db: Session = Depends(get_db),
    user: User = Depends(require_roles("staff", "manager")),
):
    receipt = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
        Collection.id == receipt_id, Customer.branch_id == user.branch_id,
    ).first()
    if not receipt:
        raise HTTPException(404, "Receipt not found")
    if not req.reason.strip():
        raise HTTPException(422, "Enter the reason for requesting a correction")
    event_id = str(uuid.uuid5(uuid.NAMESPACE_URL, "otus:cash-correction:" + receipt.id))
    if db.get(AuditEvent, event_id):
        raise HTTPException(409, "This receipt already has a correction request")
    event = AuditEvent(
        id=event_id, actor_id=user.id, actor_name=user.full_name, actor_role=user.role,
        action="REQUEST_RECEIPT_CORRECTION", target_entity="Collection", target_id=receipt.id,
        details=req.reason.strip(), correlation_id=receipt.reference,
    )
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "This receipt already has a correction request")
    db.refresh(event)
    return event


@api_router.post("/manager/receipt-corrections/{request_id}/decision", response_model=AuditEventOut)
def decide_receipt_correction(request_id: str, req: ReceiptCorrectionDecision, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager")),
):
    original = db.get(AuditEvent, request_id)
    receipt = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
        Collection.id == original.target_id, Customer.branch_id == user.branch_id,
    ).first() if original and original.action == "REQUEST_RECEIPT_CORRECTION" else None
    if not receipt:
        raise HTTPException(404, "Correction request not found")
    if not req.reason.strip():
        raise HTTPException(422, "Enter the reason for your decision")
    decision_id = str(uuid.uuid5(uuid.NAMESPACE_URL, "otus:cash-correction-decision:" + request_id))
    if db.get(AuditEvent, decision_id):
        raise HTTPException(409, "A decision is already recorded")
    reversal = None
    try:
        if req.approve:
            reversal = reverse_cash_receipt(db, receipt)
        event = AuditEvent(id=decision_id, actor_id=user.id, actor_name=user.full_name, actor_role=user.role,
            action="APPROVE_RECEIPT_REVERSAL" if req.approve else "DECLINE_RECEIPT_CORRECTION",
            target_entity="Collection", target_id=receipt.id, correlation_id=receipt.reference,
            details=f"{req.reason.strip()} | Reversal {reversal}" if reversal else req.reason.strip())
        db.add(event)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A decision is already recorded")
    except HTTPException:
        db.rollback()
        raise
    db.refresh(event)
    return event


def reverse_cash_receipt(db, receipt):
    sources = {
        ("susu", "pending_reconciliation", "cash"): "FIELD_COLLECTION",
        ("susu", "posted", "teller_cash"): "TELLER_DEPOSIT",
        ("repayment", "pending_reconciliation", "cash"): "FIELD_REPAYMENT",
    }
    source = sources.get((receipt.collection_type, receipt.status, receipt.collection_method))
    journal = db.query(JournalEntry).filter_by(reference=receipt.reference, source_type=source, is_balanced=True).first() if source else None
    if not journal:
        raise HTTPException(422, "This receipt requires a separate accounting review")
    lines = db.query(JournalLine).filter_by(entry_id=journal.id).all()
    amount = cash_amount(receipt.amount)
    if (sum(line.debit_pesewas for line in lines) != int(amount * 100)
            or sum(line.credit_pesewas for line in lines) != int(amount * 100)):
        raise HTTPException(409, "The receipt does not match its journal")
    changed = db.query(Collection).filter_by(id=receipt.id, status=receipt.status).update(
        {"status": "reversed"}, synchronize_session=False)
    if changed != 1:
        raise HTTPException(409, "The receipt changed before it could be reversed")
    if receipt.collection_type == "susu":
        changed = db.query(SavingsAccount).filter(
            SavingsAccount.id == receipt.account_id, SavingsAccount.customer_id == receipt.customer_id,
            SavingsAccount.confirmed_balance >= float(amount),
        ).update({SavingsAccount.confirmed_balance: func.round(
            cast(SavingsAccount.confirmed_balance - float(amount), Numeric), 2)})
    else:
        loan = db.query(Loan).filter_by(id=receipt.account_id, customer_id=receipt.customer_id).first()
        if not loan or loan.status not in {"active", "in_arrears", "overdue"} or money(loan.total_paid) < amount:
            raise HTTPException(422, "This loan requires a separate accounting review")
        changed = db.query(Loan).filter_by(id=loan.id, status=loan.status,
            outstanding_balance=loan.outstanding_balance, total_paid=loan.total_paid).update({
                "total_paid": float(money(loan.total_paid) - amount),
                "outstanding_balance": float(money(loan.outstanding_balance) + amount),
            })
    if changed != 1:
        raise HTTPException(409, "The account balance changed or cannot cover the reversal")
    entry = JournalEntry(id=str(uuid.uuid4()), reference="REV-" + receipt.id, source_type="RECEIPT_REVERSAL",
                         description="Reversal of " + receipt.reference)
    db.add(entry)
    db.add_all([JournalLine(entry_id=entry.id, account_name=line.account_name,
                            debit_pesewas=line.credit_pesewas, credit_pesewas=line.debit_pesewas) for line in lines])
    return entry.reference


@api_router.get("/audit-events", response_model=List[AuditEventOut])
def list_audit_events(db: Session = Depends(get_db),
    user: User = Depends(require_roles("super_admin")),
):
    return db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).all()


# ── 10. Reports & Institutional Stats ────────────────────────────────────────

@api_router.get("/reports/loan-collections")
def loan_collections_report(
    days_ahead: int = 30,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    today = ghana_today()
    if not 0 <= days_ahead <= 90:
        raise HTTPException(422, "Choose a reporting window from 0 to 90 days")
    horizon = today + timedelta(days=days_ahead)
    upcoming = Decimal(0)
    rows = []
    due_today = Decimal(0)
    overdue = Decimal(0)
    without_schedule = 0
    active_loans = db.query(Loan).join(Customer, Loan.customer_id == Customer.id).filter(
        Customer.branch_id == user.branch_id, Loan.outstanding_balance > 0
    )
    for loan in active_loans:
        schedule = loan_installments(loan, today)
        if not schedule:
            without_schedule += 1
        for installment in schedule:
            due_date = date.fromisoformat(installment["due_date"])
            remaining = money(installment["remaining"])
            if due_date > horizon or not remaining:
                continue
            if due_date == today:
                due_today += remaining
            elif due_date < today:
                overdue += remaining
            else:
                upcoming += remaining
            rows.append({
                "loan_id": loan.id,
                "loan_number": loan.loan_number,
                "customer_name": loan.customer_name,
                "product_name": loan.product_name,
                "due_date": installment["due_date"],
                "days_overdue": max(0, (today - due_date).days),
                "amount_due": float(remaining),
            })
    return {
        "as_of": today.isoformat(),
        "due_today": float(due_today),
        "overdue": float(overdue),
        "upcoming": float(upcoming),
        "through": horizon.isoformat(),
        "loans_without_schedule": without_schedule,
        "installments": sorted(rows, key=lambda row: (row["due_date"], row["loan_number"])),
    }


@api_router.get("/reports/daily-summary")
def get_daily_summary(db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    start = datetime.combine(ghana_today(), time.min)
    collections = db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
        Customer.branch_id == user.branch_id, Collection.timestamp >= start,
        Collection.timestamp < start + timedelta(days=1),
    ).all()
    total_amount = sum(c.amount for c in collections)
    return {
        "branch": "Accra Central Branch",
        "date": ghana_today().isoformat(),
        "total_collections_ghs": total_amount,
        "collections_count": len(collections),
        "status": "online_single_branch",
    }


@api_router.get("/governance/permissions")
def governance_permissions(user: User = Depends(require_roles("super_admin"))):
    actions = {
        ("GET", "/customers"): "List branch customers",
        ("POST", "/customers"): "Register a customer",
        ("POST", "/users"): "Create a staff account",
        ("PATCH", "/users/{user_id}/toggle-active"): "Change staff access",
        ("POST", "/products"): "Create a product",
        ("PUT", "/products/{product_id}"): "Edit a product",
        ("POST", "/loans/applications"): "Submit a loan application",
        ("POST", "/savings/deposits"): "Record a counter deposit",
        ("POST", "/field/collections"): "Record field savings",
        ("POST", "/field/repayments"): "Record field repayment",
        ("POST", "/loans/applications/{application_id}/review"): "Review a loan application",
        ("POST", "/manager/reconcile-batch"): "Confirm cash handover",
        ("GET", "/reports/loan-collections"): "View loan collections report",
        ("GET", "/audit-events"): "View audit history",
    }
    rows = []
    for route in api_router.routes:
        for method in getattr(route, "methods", set()):
            label = actions.get((method, route.path))
            if not label:
                continue
            for dependency in route.dependant.dependencies:
                roles = getattr(dependency.call, "allowed_roles", None)
                if roles:
                    rows.append({"action": label, "roles": roles})
    return rows


@api_router.get("/governance/stats")
def get_governance_stats(db: Session = Depends(get_db),
    user: User = Depends(require_roles("super_admin")),
):
    customer_count = db.query(Customer).count()
    loan_count = db.query(Loan).filter(Loan.outstanding_balance > 0).count()
    collection_count = db.query(Collection).count()
    audit_count = db.query(AuditEvent).count()
    branch_counts = []
    for branch in db.query(Branch).order_by(Branch.name).all():
        branch_counts.append({
            "id": branch.id, "name": branch.name,
            "customers": db.query(Customer).filter_by(branch_id=branch.id).count(),
            "open_loans": db.query(Loan).join(Customer, Loan.customer_id == Customer.id).filter(
                Customer.branch_id == branch.id, Loan.outstanding_balance > 0,
            ).count(),
            "receipts": db.query(Collection).join(Customer, Collection.customer_id == Customer.id).filter(
                Customer.branch_id == branch.id,
            ).count(),
        })
    return {
        "as_of": ghana_today().isoformat(),
        "branches": branch_counts,
        "active_clients": customer_count,
        "active_loans": loan_count,
        "total_collections": collection_count,
        "audit_events_count": audit_count,
        "system_status": "Healthy - Single Branch",
    }


# ── 11. Paystack Mobile Money Contribution Gateway ───────────────────────────

@api_router.post("/payments/paystack/initialize")
def initialize_paystack_momo(req: PaystackChargeInitRequest, user: User = Depends(current_user)):
    raise HTTPException(503, "Mobile Money is unavailable. Please use the branch cash service.")


@api_router.post("/payments/paystack/verify")
def verify_paystack_momo(req: PaystackVerifyRequest, user: User = Depends(current_user)):
    raise HTTPException(503, "Mobile Money verification is unavailable. Contact your branch about an existing payment.")


@api_router.get("/products", response_model=List[FinancialProductOut])
def list_products(
    category: Optional[str] = None,
    status: Optional[str] = None,
    is_group_loan: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(FinancialProduct)
    if category:
        query = query.filter(FinancialProduct.category == category)
    if status:
        query = query.filter(FinancialProduct.status == status)
    if is_group_loan is not None:
        query = query.filter(FinancialProduct.is_group_loan == is_group_loan)
    return query.order_by(FinancialProduct.created_at.desc()).all()


@api_router.get("/products/{product_id}", response_model=FinancialProductOut)
def get_product(product_id: str, db: Session = Depends(get_db)):
    prod = db.query(FinancialProduct).filter(FinancialProduct.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")
    return prod


@api_router.post("/products/preview")
def preview_product(
    req: FinancialProductCreate, amount: float = Query(gt=0, allow_inf_nan=False),
    user: User = Depends(require_roles("manager", "admin")),
):
    validate_product_amounts(req.min_amount, req.max_amount, req.category)
    values = req.model_dump()
    validate_options(req.model_dump()["repayment_options"], req.min_tenure_months,
                     req.max_tenure_months, req.repayment_frequency, req.interest_calc_method)
    validate_fixed_interest(req.category, req.interest_calc_method, req.fixed_interest_amount)
    product = SimpleNamespace(id="preview", **values)
    terms = [entry["term_months"] for entry in values["repayment_options"] or []] or [req.min_tenure_months]
    start = ghana_today()
    quotes = [price_product(product, amount, term, start) for term in sorted(terms)]
    return [
        {**quote, "estimated_apr": build_offer(quote, start)["estimated_apr"]}
        for quote in quotes
    ]


def validate_fixed_interest(category, method, amount):
    if method == "fixed" and (category == "savings" or amount is None):
        raise HTTPException(422, "Enter a fixed interest amount for a loan product")


def validate_product_amounts(minimum, maximum, category):
    if minimum is None or maximum is None or not math.isfinite(minimum) or not math.isfinite(maximum):
        raise HTTPException(422, "Enter valid minimum and maximum amounts")
    if minimum < 0 or maximum < minimum or (category != "savings" and minimum == 0):
        raise HTTPException(422, "Enter a valid amount range with the maximum at or above the minimum")


@api_router.post("/products", response_model=FinancialProductOut)
def create_product(
    req: FinancialProductCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    validate_product_amounts(req.min_amount, req.max_amount, req.category)
    validate_fixed_interest(req.category, req.interest_calc_method, req.fixed_interest_amount)
    validate_options(req.model_dump()["repayment_options"], req.min_tenure_months,
                     req.max_tenure_months, req.repayment_frequency, req.interest_calc_method)
    # Check code uniqueness
    existing = db.query(FinancialProduct).filter(FinancialProduct.code == req.code).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Product with code '{req.code}' already exists")

    prod_id = str(uuid.uuid4())
    prod = FinancialProduct(
        id=prod_id,
        code=req.code,
        name=req.name,
        category=req.category,
        description=req.description,
        status=req.status,
        min_amount=req.min_amount,
        max_amount=req.max_amount,
        interest_rate=req.interest_rate,
        interest_calc_method=req.interest_calc_method,
        fixed_interest_amount=req.fixed_interest_amount,
        repayment_options=req.model_dump()["repayment_options"],
        min_tenure_months=req.min_tenure_months,
        max_tenure_months=req.max_tenure_months,
        repayment_frequency=req.repayment_frequency,
        processing_fee_pct=req.processing_fee_pct,
        grace_period_days=req.grace_period_days,
        cycle_days=req.cycle_days,
        fee_deduction_model=req.fee_deduction_model,
        allow_emergency_withdrawal=req.allow_emergency_withdrawal,
        is_group_loan=req.is_group_loan,
        min_group_size=req.min_group_size,
        max_group_size=req.max_group_size,
        peer_guarantee=req.peer_guarantee,
        compulsory_savings_pct=req.compulsory_savings_pct,
        meeting_cycle=req.meeting_cycle,
        group_leader_approval=req.group_leader_approval,
        branch_id=user.branch_id,
        created_by=user.id,
    )
    db.add(prod)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="CREATE_FINANCIAL_PRODUCT",
        target_entity="FinancialProduct",
        target_id=prod_id,
        details=f"Created {req.category.upper()} product: '{req.name}' ({req.code})",
        correlation_id=prod_id,
    )
    db.add(audit)
    db.commit()
    db.refresh(prod)
    return prod


@api_router.put("/products/{product_id}", response_model=FinancialProductOut)
def update_product(
    product_id: str, req: FinancialProductUpdate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    prod = db.query(FinancialProduct).filter_by(id=product_id, branch_id=user.branch_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")

    update_data = req.model_dump(exclude_unset=True)
    if {"min_amount", "max_amount", "category"} & update_data.keys():
        validate_product_amounts(
            update_data.get("min_amount", prod.min_amount),
            update_data.get("max_amount", prod.max_amount),
            update_data.get("category", prod.category),
        )
    validate_fixed_interest(
        update_data.get("category", prod.category),
        update_data.get("interest_calc_method", prod.interest_calc_method),
        update_data.get("fixed_interest_amount", prod.fixed_interest_amount),
    )
    validate_options(*(update_data.get(field, getattr(prod, field)) for field in (
        "repayment_options", "min_tenure_months", "max_tenure_months", "repayment_frequency", "interest_calc_method",
    )))
    changes = {field: {"before": getattr(prod, field), "after": value}
               for field, value in update_data.items() if getattr(prod, field) != value}
    if not changes:
        return prod
    for field, val in update_data.items():
        setattr(prod, field, val)

    if "interest_rate" in changes or prod.interest_calc_method == "fixed" or prod.category == "savings":
        if prod.pricing_effective_on:
            changes["pricing_effective_on"] = {"before": str(prod.pricing_effective_on), "after": None}
            changes["scheduled_interest_rate"] = {"before": prod.scheduled_interest_rate, "after": None}
        prod.pricing_effective_on = None
        prod.scheduled_interest_rate = None
    prod.updated_at = datetime.utcnow()

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="UPDATE_FINANCIAL_PRODUCT",
        target_entity="FinancialProduct",
        target_id=product_id,
        details=json.dumps(changes),
        correlation_id=product_id,
    )
    db.add(audit)
    db.commit()
    db.refresh(prod)
    return prod


@api_router.put("/products/{product_id}/scheduled-rate", response_model=FinancialProductOut)
def schedule_loan_rate(product_id: str, req: ScheduledLoanRate, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    product = db.query(FinancialProduct).filter_by(id=product_id, branch_id=user.branch_id).first()
    if not product:
        raise HTTPException(404, "Loan product not found")
    if product.category not in {"individual_loan", "group_loan"} or product.interest_calc_method == "fixed" or product.status == "archived":
        raise HTTPException(422, "Only percentage-priced loan products can schedule a base rate")
    if req.effective_on <= ghana_today():
        raise HTTPException(422, "Choose a future date in Ghana")
    old_rate = product.scheduled_interest_rate
    old_date = product.pricing_effective_on
    if old_date and old_date <= ghana_today() and old_rate is not None:
        product.interest_rate = old_rate
    product.scheduled_interest_rate = req.rate
    product.pricing_effective_on = req.effective_on
    db.add(AuditEvent(actor_id=user.id, actor_name=user.full_name, actor_role=user.role,
        action="SCHEDULE_LOAN_BASE_RATE", target_entity="FinancialProduct", target_id=product.id, correlation_id=product.id,
        details=json.dumps({"scheduled_interest_rate": {"before": old_rate, "after": req.rate},
                            "pricing_effective_on": {"before": str(old_date) if old_date else None, "after": str(req.effective_on)}})))
    db.commit()
    db.refresh(product)
    return product


@api_router.get("/products/{product_id}/history", response_model=List[AuditEventOut])
def product_history(product_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    if not db.query(FinancialProduct).filter_by(id=product_id, branch_id=user.branch_id).first():
        raise HTTPException(404, "Financial product not found")
    return db.query(AuditEvent).filter_by(target_entity="FinancialProduct", target_id=product_id).order_by(
        AuditEvent.timestamp.desc(), AuditEvent.id.desc()
    ).limit(100).all()


@api_router.patch("/products/{product_id}/toggle-status")
def toggle_product_status(
    product_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
    available: Optional[bool] = None,
):
    prod = db.query(FinancialProduct).filter_by(id=product_id, branch_id=user.branch_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")

    if prod.status == "archived":
        raise HTTPException(409, "Archived products cannot be activated")
    if available is None:
        available = prod.status != "active"
    new_status = "active" if available else "inactive"
    if new_status == prod.status:
        return {"id": prod.id, "name": prod.name, "status": prod.status}
    prod.status = new_status
    prod.updated_at = datetime.utcnow()

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="TOGGLE_PRODUCT_STATUS",
        target_entity="FinancialProduct",
        target_id=product_id,
        details=f"Toggled status of '{prod.name}' ({prod.code}) to {new_status}",
        correlation_id=product_id,
    )
    db.add(audit)
    db.commit()
    return {"id": prod.id, "name": prod.name, "status": prod.status}


@api_router.delete("/products/{product_id}")
def delete_product(
    product_id: str, db: Session = Depends(get_db),
    user: User = Depends(require_roles("manager", "admin")),
):
    prod = db.query(FinancialProduct).filter_by(id=product_id, branch_id=user.branch_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")
    if prod.status == "active":
        raise HTTPException(409, "Disable this product before deleting it")

    name = prod.name
    code = prod.code
    removed = db.query(FinancialProduct).filter_by(
        id=product_id, branch_id=user.branch_id, status=prod.status,
    ).delete(synchronize_session=False)
    if removed != 1:
        raise HTTPException(409, "The product changed. Refresh the catalog and try again")

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="DELETE_FINANCIAL_PRODUCT",
        target_entity="FinancialProduct",
        target_id=product_id,
        details=f"Deleted product '{name}' ({code})",
        correlation_id=product_id,
    )
    db.add(audit)
    db.commit()
    return {"status": "success", "message": f"Product '{name}' deleted"}

