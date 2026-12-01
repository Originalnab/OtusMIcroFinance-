from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date
import json
import random
import uuid
import urllib.request
import urllib.error

from app.db.session import get_db
from app.models.models import (
    User,
    Customer,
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
    LoanApplicationReviewRequest,
    LoanApplicationOut,
    SavingsDepositCreate,
    SavingsAccountCreate,
    LoanRepayRequest,
    UserCreate,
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
    FinancialProductOut,
)
from app.core.config import settings

api_router = APIRouter()


# ── 1. Authentication ─────────────────────────────────────────────────────────

@api_router.post("/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.identifier == req.identifier).first()
    if not user:
        user = db.query(User).filter(User.role == (req.role or "customer")).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid identifier or role")
    return {
        "access_token": f"mock-token-{user.id}",
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "identifier": user.identifier,
            "full_name": user.full_name,
            "role": user.role,
            "branch": "Accra Central Branch",
        },
    }


@api_router.get("/auth/me")
def get_me(db: Session = Depends(get_db)):
    user = db.query(User).first()
    return user


# ── 2. Customers CRUD ─────────────────────────────────────────────────────────

@api_router.get("/customers", response_model=List[CustomerOut])
def list_customers(db: Session = Depends(get_db)):
    return db.query(Customer).all()


@api_router.get("/customers/{customer_id}")
def get_customer(customer_id: str, db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    return cust


@api_router.post("/customers", response_model=CustomerOut)
def create_customer(req: CustomerCreate, db: Session = Depends(get_db)):
    acct_num = f"OTUS-ACC-2026-{random.randint(1000, 9999)}"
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
        kyc_status="verified_manual",
        assigned_officer_id=req.assigned_officer_id,
        assigned_officer_name=req.assigned_officer_name,
        branch_id="b1a2c3d4-0001-0001-0001-000000000001",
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
        actor_name=req.assigned_officer_name or "System",
        actor_role="admin",
        action="CREATE_CUSTOMER",
        target_entity="Customer",
        target_id=cust_id,
        details=f"Registered customer {req.full_name} ({acct_num}) with Ghana Card {req.ghana_card_number}",
        correlation_id=str(uuid.uuid4()),
    )
    db.add(audit)
    db.commit()
    db.refresh(cust)
    return cust


@api_router.put("/customers/{customer_id}", response_model=CustomerOut)
def update_customer(customer_id: str, req: CustomerUpdate, db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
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
def update_customer_kyc(customer_id: str, req: CustomerKYCUpdate, db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    cust.kyc_status = req.kyc_status
    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name="Compliance Officer",
        actor_role="admin",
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
def list_savings(db: Session = Depends(get_db)):
    return db.query(SavingsAccount).all()


@api_router.get("/savings/accounts/{account_id}")
def get_savings_account(account_id: str, db: Session = Depends(get_db)):
    sav = db.query(SavingsAccount).filter(SavingsAccount.id == account_id).first()
    if not sav:
        raise HTTPException(status_code=404, detail="Account not found")
    return sav


@api_router.get("/savings/accounts/customer/{customer_id}")
def get_customer_savings(customer_id: str, db: Session = Depends(get_db)):
    return db.query(SavingsAccount).filter(SavingsAccount.customer_id == customer_id).all()


@api_router.post("/savings/accounts")
def create_savings_account(req: SavingsAccountCreate, db: Session = Depends(get_db)):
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
def teller_counter_deposit(req: SavingsDepositCreate, db: Session = Depends(get_db)):
    sav = db.query(SavingsAccount).filter(
        (SavingsAccount.id == req.account_id) | (SavingsAccount.customer_id == req.customer_id)
    ).first()
    if not sav:
        raise HTTPException(status_code=404, detail="Savings account not found")

    cust = db.query(Customer).filter(Customer.id == sav.customer_id).first()
    cust_name = cust.full_name if cust else "Valued Client"

    sav.confirmed_balance = round(sav.confirmed_balance + req.amount, 2)
    ref = f"DEP-2026-{random.randint(1000, 9999)}"
    col_id = str(uuid.uuid4())

    col = Collection(
        id=col_id,
        reference=ref,
        customer_id=sav.customer_id,
        customer_name=cust_name,
        account_id=sav.id,
        amount=req.amount,
        currency="GHS",
        collection_type="susu",
        collection_method="teller_cash",
        officer_id=req.teller_id,
        officer_name=req.teller_name,
        status="posted",
        location=req.location,
    )
    db.add(col)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name=req.teller_name,
        actor_role="staff",
        action="TELLER_COUNTER_DEPOSIT",
        target_entity="SavingsAccount",
        target_id=sav.id,
        details=f"Teller received counter cash deposit GH₵ {req.amount:,.2f} for {cust_name}. Ref: {ref}",
        correlation_id=ref,
    )
    db.add(audit)
    db.commit()
    return {
        "status": "success",
        "reference": ref,
        "amount": req.amount,
        "confirmed_balance": sav.confirmed_balance,
    }


# ── 4. Loans & Credit Applications CRUD ───────────────────────────────────────

@api_router.post("/loans/quotes", response_model=LoanQuoteResponse)
def calculate_quote(req: LoanQuoteRequest):
    rate = 0.15
    interest = req.amount * rate
    total = req.amount + interest
    monthly = total / req.term_months if req.term_months > 0 else total
    return LoanQuoteResponse(
        principal=req.amount,
        interest_rate=rate,
        total_interest=interest,
        total_repayable=total,
        monthly_instalment=round(monthly, 2),
    )


@api_router.get("/loans")
def list_loans(db: Session = Depends(get_db)):
    return db.query(Loan).all()


@api_router.get("/loans/customer/{customer_id}")
def get_customer_loans(customer_id: str, db: Session = Depends(get_db)):
    return db.query(Loan).filter(Loan.customer_id == customer_id).all()


@api_router.post("/loans/applications", response_model=LoanApplicationOut)
def create_loan_application(req: LoanApplicationCreate, db: Session = Depends(get_db)):
    app_id = str(uuid.uuid4())
    app_num = f"APP-2026-{random.randint(100, 999)}"
    loan_app = LoanApplication(
        id=app_id,
        application_number=app_num,
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        customer_phone=req.customer_phone,
        product_name=req.product_name,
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
        actor_name=req.customer_name,
        actor_role="customer",
        action="SUBMIT_LOAN_APPLICATION",
        target_entity="LoanApplication",
        target_id=app_id,
        details=f"Application {app_num} submitted for GH₵ {req.amount_requested:,.2f} ({req.purpose})",
        correlation_id=app_num,
    )
    db.add(audit)
    db.commit()
    db.refresh(loan_app)
    return loan_app


@api_router.get("/loans/applications", response_model=List[LoanApplicationOut])
def list_loan_applications(status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(LoanApplication)
    if status:
        query = query.filter(LoanApplication.status == status)
    return query.order_by(LoanApplication.submitted_at.desc()).all()


@api_router.post("/loans/applications/{application_id}/review")
def review_loan_application(
    application_id: str,
    req: LoanApplicationReviewRequest,
    db: Session = Depends(get_db)
):
    loan_app = db.query(LoanApplication).filter(LoanApplication.id == application_id).first()
    if not loan_app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    loan_app.status = req.decision
    loan_app.reviewed_by = req.reviewed_by
    loan_app.decision_reason = req.decision_reason
    loan_app.reviewed_at = datetime.utcnow()

    created_loan_id = None
    if req.decision == "approved":
        interest_rate = 15.0
        interest = loan_app.amount_requested * (interest_rate / 100.0)
        total_repayable = round(loan_app.amount_requested + interest, 2)
        created_loan_id = str(uuid.uuid4())
        new_loan = Loan(
            id=created_loan_id,
            loan_number=f"LN-2026-{random.randint(1000, 9999)}",
            customer_id=loan_app.customer_id,
            customer_name=loan_app.customer_name,
            product_name=loan_app.product_name,
            principal=loan_app.amount_requested,
            interest_rate_percentage=interest_rate,
            term_months=loan_app.term_months,
            total_repayable=total_repayable,
            total_paid=0.0,
            outstanding_balance=total_repayable,
            status="active",
            purpose=loan_app.purpose,
            disbursed_at=datetime.utcnow(),
        )
        db.add(new_loan)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name=req.reviewed_by,
        actor_role="manager",
        action=f"LOAN_APPLICATION_{req.decision.upper()}",
        target_entity="LoanApplication",
        target_id=application_id,
        details=f"Manager {req.reviewed_by} marked {loan_app.application_number} as {req.decision}. Reason: {req.decision_reason or 'Policy criteria'}",
        correlation_id=loan_app.application_number,
    )
    db.add(audit)
    db.commit()
    return {
        "status": "success",
        "decision": req.decision,
        "application_id": application_id,
        "loan_id": created_loan_id,
    }


@api_router.post("/loans/{loan_id}/repay")
def repay_loan(loan_id: str, req: LoanRepayRequest, db: Session = Depends(get_db)):
    loan = db.query(Loan).filter(Loan.id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Repayment must be positive")

    loan.total_paid = round(loan.total_paid + req.amount, 2)
    loan.outstanding_balance = max(0.0, round(loan.outstanding_balance - req.amount, 2))
    if loan.outstanding_balance == 0:
        loan.status = "completed"

    ref = f"REP-2026-{random.randint(1000, 9999)}"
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
        actor_name=req.payer_name,
        actor_role="customer",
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

@api_router.get("/field/assigned-customers", response_model=List[FieldAssignedCustomerOut])
def get_assigned_customers(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Customer)
    if officer_id:
        query = query.filter(Customer.assigned_officer_id == officer_id)
    customers = query.all()

    results = []
    for c in customers:
        sav = db.query(SavingsAccount).filter(SavingsAccount.customer_id == c.id).first()
        loan = db.query(Loan).filter(Loan.customer_id == c.id).first()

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
                susu_account_id=sav.id if sav else None,
                loan_id=loan.id if loan else None,
                products=", ".join(products) if products else "None",
            )
        )
    return results


@api_router.get("/field/collections/today", response_model=List[CollectionOut])
def get_today_collections(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Collection)
    if officer_id:
        query = query.filter(Collection.officer_id == officer_id)
    return query.order_by(Collection.timestamp.desc()).all()


@api_router.post("/field/collections", response_model=CollectionOut)
def record_field_collection(
    req: FieldCollectionCreate,
    db: Session = Depends(get_db)
):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Collection amount must be greater than zero")

    ref = f"COL-2026-{random.randint(1000, 9999)}"
    col_id = str(uuid.uuid4())

    col = Collection(
        id=col_id,
        reference=ref,
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        account_id=req.account_id,
        amount=req.amount,
        currency="GHS",
        collection_type=req.collection_type,
        collection_method="cash",
        officer_id=req.officer_id,
        officer_name=req.officer_name,
        status="pending_reconciliation",
        location=req.location or "Accra Field",
        timestamp=datetime.utcnow(),
    )
    db.add(col)

    if req.collection_type == "susu":
        sav = db.query(SavingsAccount).filter(
            (SavingsAccount.id == req.account_id) | (SavingsAccount.customer_id == req.customer_id)
        ).first()
        if sav:
            sav.confirmed_balance = round(sav.confirmed_balance + req.amount, 2)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=req.officer_id,
        actor_name=req.officer_name,
        actor_role="field_officer",
        action="RECORD_FIELD_SUSU_COLLECTION",
        target_entity="Collection",
        target_id=col_id,
        details=f"Field officer collected cash GH₵ {req.amount:,.2f} ({req.collection_type}) from {req.customer_name}. Ref: {ref}",
        correlation_id=ref,
    )
    db.add(audit)
    db.commit()
    db.refresh(col)
    return col


@api_router.post("/field/repayments", response_model=CollectionOut)
def record_field_repayment(
    req: FieldRepaymentCreate,
    db: Session = Depends(get_db)
):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Repayment amount must be greater than zero")

    loan = db.query(Loan).filter(
        (Loan.id == req.loan_id) | (Loan.customer_id == req.customer_id)
    ).first()

    if not loan:
        raise HTTPException(status_code=404, detail="Active loan record not found for this customer")

    ref = f"COL-2026-REP-{random.randint(1000, 9999)}"
    col_id = str(uuid.uuid4())

    col = Collection(
        id=col_id,
        reference=ref,
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        account_id=loan.id,
        amount=req.amount,
        currency="GHS",
        collection_type="repayment",
        collection_method="cash",
        officer_id=req.officer_id,
        officer_name=req.officer_name,
        status="pending_reconciliation",
        location=req.location or "Accra Field",
        timestamp=datetime.utcnow(),
    )
    db.add(col)

    loan.total_paid = round(loan.total_paid + req.amount, 2)
    loan.outstanding_balance = max(0.0, round(loan.outstanding_balance - req.amount, 2))
    if loan.outstanding_balance == 0:
        loan.status = "completed"

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_id=req.officer_id,
        actor_name=req.officer_name,
        actor_role="field_officer",
        action="RECORD_FIELD_LOAN_REPAYMENT",
        target_entity="Collection",
        target_id=col_id,
        details=f"Collected loan cash repayment GH₵ {req.amount:,.2f} from {req.customer_name}. Outstanding: GH₵ {loan.outstanding_balance:,.2f}. Ref: {ref}",
        correlation_id=ref,
    )
    db.add(audit)
    db.commit()
    db.refresh(col)
    return col


@api_router.get("/field/daily-summary", response_model=FieldDailySummaryOut)
def get_field_daily_summary(
    officer_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Collection)
    if officer_id:
        query = query.filter(Collection.officer_id == officer_id)
    receipts = query.order_by(Collection.timestamp.desc()).all()

    susu_total = sum(c.amount for c in receipts if c.collection_type == "susu")
    repayment_total = sum(c.amount for c in receipts if c.collection_type == "repayment")
    total_collected = susu_total + repayment_total

    susu_count = sum(1 for c in receipts if c.collection_type == "susu")
    repayment_count = sum(1 for c in receipts if c.collection_type == "repayment")

    return FieldDailySummaryOut(
        susu_total=susu_total,
        repayment_total=repayment_total,
        total_collected=total_collected,
        receipts_count=len(receipts),
        susu_count=susu_count,
        repayment_count=repayment_count,
        date=str(date.today()),
        officer_id=officer_id or "u0000001-f001-f001-f001-000000000001",
        officer_name="Kwame Osei Mensah",
        receipts=receipts,
    )


# ── 6. Manager Reconciliation to General Ledger ──────────────────────────────

@api_router.post("/manager/reconcile-batch")
def reconcile_manager_batch(req: BatchReconcileRequest, db: Session = Depends(get_db)):
    pending = db.query(Collection).filter(Collection.status == "pending_reconciliation").all()
    count = len(pending)
    total_amt = sum(c.amount for c in pending)
    for c in pending:
        c.status = "reconciled"

    je_id = str(uuid.uuid4())
    ref = f"JE-2026-REC-{random.randint(1000, 9999)}"
    journal = JournalEntry(
        id=je_id,
        reference=ref,
        source_type="COLLECTION_RECONCILIATION",
        description=f"Batch reconciliation by {req.manager_name} ({count} receipts, GH₵ {total_amt:,.2f})",
        is_balanced=True,
    )
    db.add(journal)

    # Balanced debit / credit lines
    pesewas = int(round(total_amt * 100))
    line1 = JournalLine(id=str(uuid.uuid4()), entry_id=je_id, account_name="Cash in Vault (1010)", debit_pesewas=pesewas, credit_pesewas=0)
    line2 = JournalLine(id=str(uuid.uuid4()), entry_id=je_id, account_name="Customer Susu Liability (2010)", debit_pesewas=0, credit_pesewas=pesewas)
    db.add(line1)
    db.add(line2)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name=req.manager_name,
        actor_role="manager",
        action="POST_BATCH_RECONCILIATION",
        target_entity="JournalEntry",
        target_id=je_id,
        details=f"Posted reconciled batch {ref}: GH₵ {total_amt:,.2f} across {count} receipts. Balanced with vault.",
        correlation_id=ref,
    )
    db.add(audit)
    db.commit()
    return {
        "status": "success",
        "reference": ref,
        "reconciled_count": count,
        "total_amount": total_amt,
    }


# ── 7. Users & Staff CRUD ─────────────────────────────────────────────────────

@api_router.get("/users", response_model=List[UserBase])
def list_users(role: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.all()


@api_router.post("/users", response_model=UserBase)
def create_user(req: UserCreate, db: Session = Depends(get_db)):
    u_id = str(uuid.uuid4())
    user = User(
        id=u_id,
        identifier=req.identifier,
        full_name=req.full_name,
        role=req.role,
        branch_id=req.branch_id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@api_router.patch("/users/{user_id}/toggle-active")
def toggle_user_active(user_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    return {"status": "ok", "user_id": user.id, "is_active": user.is_active}


# ── 8. Collections & Reconciliation General Endpoints ────────────────────────

@api_router.get("/collections")
def list_collections(db: Session = Depends(get_db)):
    return db.query(Collection).order_by(Collection.timestamp.desc()).all()


@api_router.post("/collections")
def create_collection(req: CollectionCreate, db: Session = Depends(get_db)):
    ref = f"COL-2026-1124-{random.randint(100, 999)}"
    col_id = str(uuid.uuid4())
    col = Collection(
        id=col_id,
        reference=ref,
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        account_id=req.account_id,
        amount=req.amount,
        currency="GHS",
        collection_type="susu",
        collection_method="cash",
        officer_id=req.officer_id,
        officer_name=req.officer_name,
        status="pending_reconciliation",
        location=req.location or "Accra Field",
    )
    db.add(col)
    db.commit()
    return col


# ── 9. Audit Events ──────────────────────────────────────────────────────────

@api_router.get("/audit-events", response_model=List[AuditEventOut])
def list_audit_events(db: Session = Depends(get_db)):
    return db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).all()


# ── 10. Reports & Institutional Stats ────────────────────────────────────────

@api_router.get("/reports/daily-summary")
def get_daily_summary(db: Session = Depends(get_db)):
    collections = db.query(Collection).all()
    total_amount = sum(c.amount for c in collections)
    return {
        "branch": "Accra Central Branch",
        "date": "2026-11-24",
        "total_collections_ghs": total_amount,
        "collections_count": len(collections),
        "status": "online_single_branch",
    }


@api_router.get("/governance/stats")
def get_governance_stats(db: Session = Depends(get_db)):
    customer_count = db.query(Customer).count()
    loan_count = db.query(Loan).count()
    collection_count = db.query(Collection).count()
    audit_count = db.query(AuditEvent).count()
    return {
        "active_clients": customer_count,
        "active_loans": loan_count,
        "total_collections": collection_count,
        "audit_events_count": audit_count,
        "system_status": "Healthy - Single Branch",
    }


# ── 11. Paystack Mobile Money Contribution Gateway ───────────────────────────

@api_router.post("/payments/paystack/initialize")
def initialize_paystack_momo(req: PaystackChargeInitRequest):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Contribution amount must be greater than zero")

    normalized_digits = "".join(ch for ch in req.phone if ch.isdigit())
    if len(normalized_digits) < 9:
        raise HTTPException(status_code=400, detail="Please enter a valid Ghanaian Mobile Money number")

    provider_map = {"mtn": "mtn", "telecel": "vod", "at": "tgo"}
    provider = provider_map.get(req.network.lower())
    if not provider:
        raise HTTPException(status_code=400, detail="Unsupported Mobile Money network")

    reference = f"PSK-OTUS-{random.randint(100000, 999999)}"
    momo_phone = f"0{normalized_digits[-9:]}"

    if settings.PAYSTACK_SECRET_KEY:
        payload = json.dumps({
            "email": req.email or "customer@otus.com.gh",
            "amount": int(round(req.amount * 100)),
            "currency": "GHS",
            "reference": reference,
            "mobile_money": {"phone": momo_phone, "provider": provider},
        }).encode("utf-8")
        request_obj = urllib.request.Request(
            f"{settings.PAYSTACK_BASE_URL}/charge",
            data=payload,
            headers={
                "Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request_obj, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return {
                    "mode": "live",
                    "reference": data.get("data", {}).get("reference", reference),
                    "status": data.get("data", {}).get("status", "pay_offline"),
                    "display_text": data.get("data", {}).get("display_text", "Please approve the Mobile Money prompt on your phone."),
                    "amount": req.amount,
                    "currency": "GHS",
                    "network": req.network,
                    "phone": momo_phone,
                }
        except urllib.error.HTTPError as exc:
            raise HTTPException(status_code=502, detail=f"Paystack gateway error: {exc.reason}")

    return {
        "mode": "sandbox",
        "reference": reference,
        "status": "pay_offline",
        "display_text": f"Approve the GH₵ {req.amount:,.2f} prompt sent to {momo_phone} ({req.network.upper()}).",
        "amount": req.amount,
        "currency": "GHS",
        "network": req.network,
        "phone": momo_phone,
    }


@api_router.post("/payments/paystack/verify")
def verify_paystack_momo(req: PaystackVerifyRequest, db: Session = Depends(get_db)):
    if settings.PAYSTACK_SECRET_KEY:
        request_obj = urllib.request.Request(
            f"{settings.PAYSTACK_BASE_URL}/transaction/verify/{req.reference}",
            headers={"Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(request_obj, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                tx_status = data.get("data", {}).get("status")
                if tx_status != "success":
                    raise HTTPException(status_code=402, detail=f"Payment not completed yet (status: {tx_status})")
        except urllib.error.HTTPError as exc:
            raise HTTPException(status_code=502, detail=f"Paystack verification error: {exc.reason}")

    sav = db.query(SavingsAccount).filter(SavingsAccount.id == req.account_id).first()
    if sav:
        sav.confirmed_balance = round(sav.confirmed_balance + req.amount, 2)

    col = Collection(
        id=str(uuid.uuid4()),
        reference=req.reference,
        customer_id=req.customer_id,
        customer_name=req.customer_name,
        account_id=req.account_id,
        amount=req.amount,
        currency="GHS",
        collection_type="susu",
        collection_method=f"paystack_momo_{req.network}",
        officer_id="gateway-paystack",
        officer_name="Paystack MoMo",
        status="posted",
        location="Online Mobile Money",
    )
    db.add(col)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name=req.customer_name,
        actor_role="customer",
        action="PAYSTACK_MOMO_CONTRIBUTION",
        details=f"Verified GH₵ {req.amount:,.2f} via {req.network.upper()} ({req.phone}) ref {req.reference}",
        correlation_id=req.reference,
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "reference": req.reference,
        "amount": req.amount,
        "currency": "GHS",
        "network": req.network,
        "phone": req.phone,
        "confirmed_balance": sav.confirmed_balance if sav else None,
    }


# ── 12. Financial Products Management (Branch Manager & Core Catalog) ───────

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


@api_router.post("/products", response_model=FinancialProductOut)
def create_product(req: FinancialProductCreate, db: Session = Depends(get_db)):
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
        branch_id=req.branch_id,
        created_by=req.created_by,
    )
    db.add(prod)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name="David K. Annan",
        actor_role="manager",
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
def update_product(product_id: str, req: FinancialProductUpdate, db: Session = Depends(get_db)):
    prod = db.query(FinancialProduct).filter(FinancialProduct.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")

    update_data = req.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(prod, field, val)

    prod.updated_at = datetime.utcnow()

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name="David K. Annan",
        actor_role="manager",
        action="UPDATE_FINANCIAL_PRODUCT",
        target_entity="FinancialProduct",
        target_id=product_id,
        details=f"Updated product parameters for '{prod.name}' ({prod.code})",
        correlation_id=product_id,
    )
    db.add(audit)
    db.commit()
    db.refresh(prod)
    return prod


@api_router.patch("/products/{product_id}/toggle-status")
def toggle_product_status(product_id: str, db: Session = Depends(get_db)):
    prod = db.query(FinancialProduct).filter(FinancialProduct.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")

    new_status = "draft" if prod.status == "active" else "active"
    prod.status = new_status
    prod.updated_at = datetime.utcnow()

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name="David K. Annan",
        actor_role="manager",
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
def delete_product(product_id: str, db: Session = Depends(get_db)):
    prod = db.query(FinancialProduct).filter(FinancialProduct.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Financial product not found")

    name = prod.name
    code = prod.code
    db.delete(prod)

    audit = AuditEvent(
        id=str(uuid.uuid4()),
        actor_name="David K. Annan",
        actor_role="manager",
        action="DELETE_FINANCIAL_PRODUCT",
        target_entity="FinancialProduct",
        target_id=product_id,
        details=f"Deleted product '{name}' ({code})",
        correlation_id=product_id,
    )
    db.add(audit)
    db.commit()
    return {"status": "success", "message": f"Product '{name}' deleted"}

