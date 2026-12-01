import uuid
import datetime
from sqlalchemy.orm import Session
from app.models.models import (
    Branch,
    User,
    Customer,
    SavingsAccount,
    Loan,
    Collection,
    JournalEntry,
    JournalLine,
    AuditEvent,
    LoanApplication,
    FinancialProduct,
)


def _uuid():
    return str(uuid.uuid4())


# Fixed seed UUIDs so the seed is deterministic and idempotent
BRANCH_ID       = "b1a2c3d4-0001-0001-0001-000000000001"
USER_FIELD_ID   = "u0000001-f001-f001-f001-000000000001"  # Kwame Osei Mensah (field officer)
USER_CUST_1_ID  = "u0000002-c001-c001-c001-000000000001"  # Akua Serwaa
USER_CUST_2_ID  = "u0000003-c002-c002-c002-000000000002"  # Yaw Mensah
USER_CUST_3_ID  = "u0000004-c003-c003-c003-000000000003"  # Abena Mansa
USER_CUST_4_ID  = "u0000005-c004-c004-c004-000000000004"  # Kofi Boateng
USER_CUST_5_ID  = "u0000006-c005-c005-c005-000000000005"  # Adwoa Asante
USER_STAFF_ID   = "u0000007-s001-s001-s001-000000000001"
USER_MGR_ID     = "u0000008-m001-m001-m001-000000000001"
USER_ADMIN_ID   = "u0000009-a001-a001-a001-000000000001"
USER_SUPER_ID   = "u0000010-x001-x001-x001-000000000001"

CUST_1_ID = "c0000001-0001-0001-0001-000000000001"  # Akua Serwaa
CUST_2_ID = "c0000002-0002-0002-0002-000000000002"  # Yaw Mensah
CUST_3_ID = "c0000003-0003-0003-0003-000000000003"  # Abena Mansa
CUST_4_ID = "c0000004-0004-0004-0004-000000000004"  # Kofi Boateng
CUST_5_ID = "c0000005-0005-0005-0005-000000000005"  # Adwoa Asante

SAV_1_ID = "s0000001-0001-0001-0001-000000000001"  # Akua's susu
SAV_3_ID = "s0000003-0003-0003-0003-000000000003"  # Abena's susu
SAV_4_ID = "s0000004-0004-0004-0004-000000000004"  # Kofi's susu

LOAN_1_ID = "l0000001-0001-0001-0001-000000000001"  # Akua's loan
LOAN_2_ID = "l0000002-0002-0002-0002-000000000002"  # Yaw's loan
LOAN_4_ID = "l0000004-0004-0004-0004-000000000004"  # Kofi's loan
LOAN_5_ID = "l0000005-0005-0005-0005-000000000005"  # Adwoa's loan


def seed_products(db: Session):
    if db.query(FinancialProduct).count() > 0:
        return

    products = [
        FinancialProduct(
            id="p0000001-prod-0001-0001-000000000001",
            code="SUSU-COM-01",
            name="OTUS Commercial Daily Susu",
            category="savings",
            description="Daily deposit collection cycle designed for marketplace traders with end-of-month payout.",
            status="active",
            min_amount=10.0,
            max_amount=5000.0,
            interest_rate=4.5,
            interest_calc_method="flat",
            min_tenure_months=1,
            max_tenure_months=12,
            repayment_frequency="daily",
            processing_fee_pct=0.0,
            grace_period_days=0,
            cycle_days=31,
            fee_deduction_model="first_day_commission",
            allow_emergency_withdrawal=True,
            is_group_loan=False,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
        FinancialProduct(
            id="p0000002-prod-0002-0002-000000000002",
            code="TARGET-TGT-02",
            name="Trader Target Goal Savings",
            category="savings",
            description="High-yield locked target savings account for capital accumulation and equipment upgrades.",
            status="active",
            min_amount=50.0,
            max_amount=50000.0,
            interest_rate=7.0,
            interest_calc_method="flat",
            min_tenure_months=3,
            max_tenure_months=24,
            repayment_frequency="weekly",
            processing_fee_pct=0.0,
            grace_period_days=0,
            cycle_days=90,
            fee_deduction_model="none",
            allow_emergency_withdrawal=False,
            is_group_loan=False,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
        FinancialProduct(
            id="p0000003-prod-0003-0003-000000000003",
            code="LOAN-IND-01",
            name="Market Trader Working Capital",
            category="individual_loan",
            description="Flexible working capital loan for shop inventory, produce procurement, and wholesale goods.",
            status="active",
            min_amount=500.0,
            max_amount=15000.0,
            interest_rate=3.5,
            interest_calc_method="flat",
            min_tenure_months=1,
            max_tenure_months=6,
            repayment_frequency="weekly",
            processing_fee_pct=2.0,
            grace_period_days=7,
            cycle_days=30,
            is_group_loan=False,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
        FinancialProduct(
            id="p0000004-prod-0004-0004-000000000004",
            code="LOAN-EXP-02",
            name="Susu Express Advance Loan",
            category="individual_loan",
            description="Short-term emergency cash bridge secured against verified historical Susu collection records.",
            status="active",
            min_amount=200.0,
            max_amount=4000.0,
            interest_rate=2.8,
            interest_calc_method="flat",
            min_tenure_months=1,
            max_tenure_months=3,
            repayment_frequency="daily",
            processing_fee_pct=1.5,
            grace_period_days=3,
            cycle_days=30,
            is_group_loan=False,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
        FinancialProduct(
            id="p0000005-prod-0005-0005-000000000005",
            code="LOAN-GRP-01",
            name="Makola Solidarity Women Group Loan",
            category="group_loan",
            description="Solidarity lending for women trading clusters. Members act as mutual guarantors with zero collateral required.",
            status="active",
            min_amount=1000.0,
            max_amount=25000.0,
            interest_rate=2.9,
            interest_calc_method="flat",
            min_tenure_months=3,
            max_tenure_months=9,
            repayment_frequency="weekly",
            processing_fee_pct=1.5,
            grace_period_days=14,
            cycle_days=30,
            is_group_loan=True,
            min_group_size=3,
            max_group_size=8,
            peer_guarantee=True,
            compulsory_savings_pct=10.0,
            meeting_cycle="weekly",
            group_leader_approval=True,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
        FinancialProduct(
            id="p0000006-prod-0006-0006-000000000006",
            code="LOAN-GRP-02",
            name="Agri-Produce Cooperative Group Loan",
            category="group_loan",
            description="Cooperative financing for market associations and harvest suppliers with bi-weekly center repayments.",
            status="active",
            min_amount=3000.0,
            max_amount=60000.0,
            interest_rate=2.7,
            interest_calc_method="reducing_balance",
            min_tenure_months=3,
            max_tenure_months=12,
            repayment_frequency="biweekly",
            processing_fee_pct=2.0,
            grace_period_days=14,
            cycle_days=30,
            is_group_loan=True,
            min_group_size=5,
            max_group_size=15,
            peer_guarantee=True,
            compulsory_savings_pct=12.5,
            meeting_cycle="biweekly",
            group_leader_approval=True,
            branch_id=BRANCH_ID,
            created_by=USER_MGR_ID,
        ),
    ]
    db.add_all(products)
    db.commit()


def seed_database(db: Session):
    # Ensure products are always seeded
    seed_products(db)

    # Idempotency check: if branch already seeded, skip
    if db.query(Branch).filter_by(id=BRANCH_ID).first():
        return

    today = datetime.datetime.utcnow().replace(hour=8, minute=0, second=0, microsecond=0)

    # ─── 1. Branch ───────────────────────────────────────────────────────────────
    branch = Branch(
        id=BRANCH_ID,
        name="Accra Central Branch",
        code="ACC-01",
        is_active=True,
    )
    db.add(branch)

    # ─── 2. Users ────────────────────────────────────────────────────────────────
    users = [
        User(id=USER_FIELD_ID, identifier="+233205551212", full_name="Kwame Osei Mensah", role="field_officer", branch_id=BRANCH_ID),
        User(id=USER_CUST_1_ID, identifier="+233241234567", full_name="Akua Serwaa Boateng", role="customer", branch_id=BRANCH_ID),
        User(id=USER_CUST_2_ID, identifier="+233244567890", full_name="Yaw Mensah Asante", role="customer", branch_id=BRANCH_ID),
        User(id=USER_CUST_3_ID, identifier="+233208765432", full_name="Abena Mansa Owusu", role="customer", branch_id=BRANCH_ID),
        User(id=USER_CUST_4_ID, identifier="+233501234567", full_name="Kofi Boateng Agyeman", role="customer", branch_id=BRANCH_ID),
        User(id=USER_CUST_5_ID, identifier="+233247654321", full_name="Adwoa Asante Frimpong", role="customer", branch_id=BRANCH_ID),
        User(id=USER_STAFF_ID, identifier="teller.accra@otus.com.gh", full_name="Emmanuel Adjei", role="staff", branch_id=BRANCH_ID),
        User(id=USER_MGR_ID, identifier="manager.accra@otus.com.gh", full_name="David K. Annan", role="manager", branch_id=BRANCH_ID),
        User(id=USER_ADMIN_ID, identifier="admin.ops@otus.com.gh", full_name="Grace Naa Korkoi", role="admin", branch_id=BRANCH_ID),
        User(id=USER_SUPER_ID, identifier="governance@otus.com.gh", full_name="Dr. Joseph E. Otus", role="super_admin", branch_id=BRANCH_ID),
    ]
    db.add_all(users)

    # ─── 3. Customers (5 assigned to Kwame) ──────────────────────────────────────
    customers = [
        Customer(
            id=CUST_1_ID, user_id=USER_CUST_1_ID,
            account_number="OTUS-ACC-2026-0001",
            full_name="Akua Serwaa Boateng", phone="+233 24 123 4567",
            email="akua.serwaa@gmail.com", date_of_birth="1988-06-14", gender="female",
            residential_address="House 45, Kejetia Crescent, Kokomlemle, Accra",
            gps_address="GA-183-4921",
            occupation="Textiles & Fabrics Trader", business_location="Stall B-12, Makola Market Phase 2",
            ghana_card_number="GHA-718293041-9",
            next_of_kin_name="Kofi Mensah Boateng", next_of_kin_phone="+233 24 998 8776",
            next_of_kin_relationship="Spouse", kyc_status="verified_manual",
            assigned_officer_id=USER_FIELD_ID, assigned_officer_name="Kwame Osei Mensah",
            branch_id=BRANCH_ID,
        ),
        Customer(
            id=CUST_2_ID, user_id=USER_CUST_2_ID,
            account_number="OTUS-ACC-2026-0004",
            full_name="Yaw Mensah Asante", phone="+233 24 456 7890",
            email="yaw.mensah@gmail.com", date_of_birth="1985-02-19", gender="male",
            residential_address="House 12, Adabraka, Accra",
            gps_address="GA-092-1140",
            occupation="Electrical Hardware Merchant", business_location="Opera Square Store #4, Accra",
            ghana_card_number="GHA-829103940-1",
            next_of_kin_name="Mary Mensah", next_of_kin_phone="+233 20 112 3344",
            next_of_kin_relationship="Sister", kyc_status="verified_manual",
            assigned_officer_id=USER_FIELD_ID, assigned_officer_name="Kwame Osei Mensah",
            branch_id=BRANCH_ID,
        ),
        Customer(
            id=CUST_3_ID, user_id=USER_CUST_3_ID,
            account_number="OTUS-ACC-2026-0007",
            full_name="Abena Mansa Owusu", phone="+233 20 876 5432",
            email=None, date_of_birth="1992-11-04", gender="female",
            residential_address="James Town Beach Road, Accra",
            gps_address="GA-301-4421",
            occupation="Vegetables & Farm Produce Wholesaler", business_location="Agbogbloshie Market Row 3, Accra",
            ghana_card_number="GHA-993821049-3",
            next_of_kin_name="Kwesi Appiah", next_of_kin_phone="+233 24 665 4433",
            next_of_kin_relationship="Brother", kyc_status="pending_review",
            assigned_officer_id=USER_FIELD_ID, assigned_officer_name="Kwame Osei Mensah",
            branch_id=BRANCH_ID,
        ),
        Customer(
            id=CUST_4_ID, user_id=USER_CUST_4_ID,
            account_number="OTUS-ACC-2026-0010",
            full_name="Kofi Boateng Agyeman", phone="+233 50 123 4567",
            email=None, date_of_birth="1979-08-22", gender="male",
            residential_address="Circle Odawna, Accra",
            gps_address="GA-442-8810",
            occupation="Mobile Phone Parts Dealer", business_location="Odawna Electronics Market Row 7, Accra",
            ghana_card_number="GHA-554719023-7",
            next_of_kin_name="Ama Boateng", next_of_kin_phone="+233 24 991 2233",
            next_of_kin_relationship="Wife", kyc_status="verified_manual",
            assigned_officer_id=USER_FIELD_ID, assigned_officer_name="Kwame Osei Mensah",
            branch_id=BRANCH_ID,
        ),
        Customer(
            id=CUST_5_ID, user_id=USER_CUST_5_ID,
            account_number="OTUS-ACC-2026-0012",
            full_name="Adwoa Asante Frimpong", phone="+233 24 765 4321",
            email="adwoa.asante@yahoo.com", date_of_birth="1990-03-30", gender="female",
            residential_address="Kaneshie Market Area, Accra",
            gps_address="GA-227-5503",
            occupation="Wholesale Frozen Foods Dealer", business_location="Kaneshie Market, Block C",
            ghana_card_number="GHA-661029384-5",
            next_of_kin_name="Yaw Frimpong", next_of_kin_phone="+233 20 445 6677",
            next_of_kin_relationship="Husband", kyc_status="verified_manual",
            assigned_officer_id=USER_FIELD_ID, assigned_officer_name="Kwame Osei Mensah",
            branch_id=BRANCH_ID,
        ),
    ]
    db.add_all(customers)

    # ─── 4. Savings Accounts (Akua, Abena, Kofi have Susu) ───────────────────────
    savings = [
        SavingsAccount(
            id=SAV_1_ID, customer_id=CUST_1_ID,
            account_number="SUSU-2026-0001",
            product_type="susu_daily", product_name="OTUS Daily Susu",
            target_amount=5000.0, daily_contribution=50.0,
            confirmed_balance=2450.0, pending_balance=50.0, status="active",
        ),
        SavingsAccount(
            id=SAV_3_ID, customer_id=CUST_3_ID,
            account_number="SUSU-2026-0003",
            product_type="susu_daily", product_name="OTUS Daily Susu",
            target_amount=3000.0, daily_contribution=30.0,
            confirmed_balance=820.0, pending_balance=0.0, status="active",
        ),
        SavingsAccount(
            id=SAV_4_ID, customer_id=CUST_4_ID,
            account_number="SUSU-2026-0004",
            product_type="susu_daily", product_name="OTUS Daily Susu",
            target_amount=4000.0, daily_contribution=50.0,
            confirmed_balance=300.0, pending_balance=0.0, status="active",
        ),
    ]
    db.add_all(savings)

    # ─── 5. Loans ────────────────────────────────────────────────────────────────
    loans = [
        Loan(
            id=LOAN_1_ID, loan_number="LN-2026-0001",
            customer_id=CUST_1_ID, customer_name="Akua Serwaa Boateng",
            product_name="Market Trader Working Capital Loan",
            principal=5000.0, interest_rate_percentage=15.0, term_months=6,
            total_repayable=5750.0, total_paid=2150.0,
            outstanding_balance=3600.0, status="active",
            purpose="Bulk purchase of imported GTP fabrics for Christmas season",
        ),
        Loan(
            id=LOAN_2_ID, loan_number="LN-2026-0004",
            customer_id=CUST_2_ID, customer_name="Yaw Mensah Asante",
            product_name="Business Expansion Loan",
            principal=3000.0, interest_rate_percentage=15.0, term_months=6,
            total_repayable=3450.0, total_paid=1450.0,
            outstanding_balance=2000.0, status="active",
            purpose="Expand electronics spare parts inventory for Harmattan season",
        ),
        Loan(
            id=LOAN_4_ID, loan_number="LN-2026-0010",
            customer_id=CUST_4_ID, customer_name="Kofi Boateng Agyeman",
            product_name="Market Trader Working Capital Loan",
            principal=2500.0, interest_rate_percentage=15.0, term_months=6,
            total_repayable=2875.0, total_paid=1375.0,
            outstanding_balance=1500.0, status="active",
            purpose="Restock phone accessories and screen replacements",
        ),
        Loan(
            id=LOAN_5_ID, loan_number="LN-2026-0012",
            customer_id=CUST_5_ID, customer_name="Adwoa Asante Frimpong",
            product_name="Working Capital Loan",
            principal=6000.0, interest_rate_percentage=15.0, term_months=8,
            total_repayable=6900.0, total_paid=2700.0,
            outstanding_balance=4200.0, status="active",
            purpose="Restock frozen chicken and turkey ahead of Christmas peak",
        ),
    ]
    db.add_all(loans)

    # ─── 6. Today's Collections (10 entries seeded for today's field activity) ───
    def make_col(ref, cust_id, cust_name, acct_id, amount, ctype, location, minutes_ago=0):
        return Collection(
            id=_uuid(),
            reference=ref,
            customer_id=cust_id,
            customer_name=cust_name,
            account_id=acct_id,
            amount=amount,
            currency="GHS",
            collection_type=ctype,
            collection_method="cash",
            officer_id=USER_FIELD_ID,
            officer_name="Kwame Osei Mensah",
            status="pending_reconciliation",
            location=location,
            timestamp=today - datetime.timedelta(minutes=minutes_ago),
        )

    collections = [
        # Susu collections
        make_col("COL-2026-1124-S001", CUST_1_ID, "Akua Serwaa Boateng", SAV_1_ID, 50.0, "susu", "Makola Market Stall B-12", 180),
        make_col("COL-2026-1124-S002", CUST_1_ID, "Akua Serwaa Boateng", SAV_1_ID, 50.0, "susu", "Makola Market Stall B-12", 150),
        make_col("COL-2026-1124-S003", CUST_3_ID, "Abena Mansa Owusu",    SAV_3_ID, 30.0, "susu", "Agbogbloshie Market Row 3", 140),
        make_col("COL-2026-1124-S004", CUST_3_ID, "Abena Mansa Owusu",    SAV_3_ID, 30.0, "susu", "Agbogbloshie Market Row 3", 120),
        make_col("COL-2026-1124-S005", CUST_4_ID, "Kofi Boateng Agyeman", SAV_4_ID, 50.0, "susu", "Odawna Electronics Market", 100),
        make_col("COL-2026-1124-S006", CUST_4_ID, "Kofi Boateng Agyeman", SAV_4_ID, 50.0, "susu", "Odawna Electronics Market",  80),
        make_col("COL-2026-1124-S007", CUST_1_ID, "Akua Serwaa Boateng", SAV_1_ID, 50.0, "susu", "Makola Market Stall B-12",   60),
        # Loan repayments
        make_col("COL-2026-1124-R001", CUST_2_ID, "Yaw Mensah Asante",    LOAN_2_ID, 500.0, "repayment", "Opera Square Store #4",    170),
        make_col("COL-2026-1124-R002", CUST_5_ID, "Adwoa Asante Frimpong",LOAN_5_ID, 700.0, "repayment", "Kaneshie Market Block C",   130),
        make_col("COL-2026-1124-R003", CUST_1_ID, "Akua Serwaa Boateng", LOAN_1_ID, 620.0, "repayment", "Makola Market Stall B-12",   90),
    ]
    db.add_all(collections)

    # Also update savings balances to reflect seeded susu collections
    # (Akua +150, Abena +60, Kofi +100 from above)
    # (Already pre-counted in confirmed_balance above, so no DB update needed)

    # ─── 7. Journal Entry ────────────────────────────────────────────────────────
    je_id = _uuid()
    journal = JournalEntry(
        id=je_id,
        reference="JE-2026-1124-001",
        source_type="COLLECTION_RECONCILIATION",
        description="Reconciled Day 17 Field Collection Batch from Kwame Osei",
        is_balanced=True,
    )
    db.add(journal)

    lines = [
        JournalLine(id=_uuid(), entry_id=je_id, account_name="Cash in Vault (1010)", debit_pesewas=528000, credit_pesewas=0),
        JournalLine(id=_uuid(), entry_id=je_id, account_name="Customer Susu Liability (2010)", debit_pesewas=0, credit_pesewas=260000),
        JournalLine(id=_uuid(), entry_id=je_id, account_name="Loan Receivable (1200)", debit_pesewas=0, credit_pesewas=268000),
    ]
    db.add_all(lines)

    # ─── 8. Seed Loan Applications for Manager Review Queue ─────────────────────
    loan_apps = [
        LoanApplication(
            id=_uuid(),
            application_number="APP-2026-081",
            customer_id=CUST_1_ID,
            customer_name="Akua Serwaa Boateng",
            customer_phone="+233 24 123 4567",
            product_name="Market Trader Working Capital Loan",
            amount_requested=3500.0,
            term_months=6,
            purpose="Bulk textile fabric imports for upcoming Easter market festival",
            monthly_income_estimate=3200.0,
            business_type="Textiles & Fabrics Retail",
            status="under_review",
        ),
        LoanApplication(
            id=_uuid(),
            application_number="APP-2026-082",
            customer_id=CUST_2_ID,
            customer_name="Yaw Mensah Asante",
            customer_phone="+233 24 456 7890",
            product_name="Business Expansion Loan",
            amount_requested=5000.0,
            term_months=6,
            purpose="Bulk purchase of wholesale circuit breakers and power cables",
            monthly_income_estimate=4800.0,
            business_type="Electrical Hardware",
            status="under_review",
        ),
        LoanApplication(
            id=_uuid(),
            application_number="APP-2026-083",
            customer_id=CUST_4_ID,
            customer_name="Kofi Boateng Agyeman",
            customer_phone="+233 50 123 4567",
            product_name="Market Trader Working Capital Loan",
            amount_requested=2000.0,
            term_months=3,
            purpose="Procure replacement phone screens and charging port ICs",
            monthly_income_estimate=2100.0,
            business_type="Electronics Parts",
            status="under_review",
        ),
    ]
    db.add_all(loan_apps)

    # ─── 9. Audit Events ─────────────────────────────────────────────────────────
    audit = AuditEvent(
        id=_uuid(),
        actor_id=USER_FIELD_ID,
        actor_name="Kwame Osei Mensah",
        actor_role="field_officer",
        action="RECORD_CASH_COLLECTION_BATCH",
        target_entity="Collection",
        target_id="batch-2026-1124",
        details="Recorded 10 provisional cash collections totalling GH₵ 2,130.00 (Susu: 310, Loan: 1,820). Pending reconciliation.",
        correlation_id="req-batch-2026-1124-001",
    )
    db.add(audit)

    db.commit()
