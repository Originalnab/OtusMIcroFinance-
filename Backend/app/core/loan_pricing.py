from datetime import date, timedelta
from bisect import bisect_right
from calendar import monthrange
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException

from app.models.models import FinancialProduct

CENT = Decimal("0.01")
FREQUENCY_DAYS = {"daily": 1, "weekly": 7, "biweekly": 14}


def money(value):
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def installment_share(total, count, index):
    base, extra = divmod(int(total / CENT), count)
    return (base + (index >= count - extra)) * CENT


def add_months(start, months):
    year, month = divmod(start.year * 12 + start.month - 1 + months, 12)
    month += 1
    return date(year, month, min(start.day, monthrange(year, month)[1]))


FREQUENCY_MONTHS = {"monthly": 1, "quarterly": 3, "semiannual": 6, "yearly": 12}


def payment_dates(start, months, frequency):
    maturity = add_months(start, months)
    if frequency in FREQUENCY_MONTHS:
        step = FREQUENCY_MONTHS[frequency]
        if months < step:
            raise HTTPException(422, "The term must fit at least one payment interval")
        return [add_months(start, month) for month in range(step, months, step)] + [maturity]
    if frequency not in FREQUENCY_DAYS:
        raise HTTPException(422, "Unsupported repayment frequency")
    step = FREQUENCY_DAYS[frequency]
    span = (maturity - start).days
    if span < step:
        raise HTTPException(422, "The term must fit at least one payment interval")
    return [start + timedelta(days=day) for day in range(step, span, step)] + [maturity]


def validate_options(options, minimum, maximum, frequency, method):
    if frequency not in FREQUENCY_DAYS and frequency not in FREQUENCY_MONTHS:
        raise HTTPException(422, "Choose a valid repayment frequency")
    seen = set()
    for option in options or []:
        months = option["term_months"]
        if months in seen or not minimum <= months <= maximum:
            raise HTTPException(422, "Repayment options must have distinct terms within the product limits")
        seen.add(months)
        selected = option.get("repayment_frequency") or frequency
        payment_dates(date(2025, 2, 1), months, selected)
        if ((method == "fixed" and option.get("interest_rate") is not None)
                or (method != "fixed" and option.get("fixed_interest_amount") is not None)):
            raise HTTPException(422, "The override must match the product pricing method")
    if not seen and frequency in FREQUENCY_MONTHS and minimum < FREQUENCY_MONTHS[frequency]:
        raise HTTPException(422, "The minimum term must fit at least one payment interval")


def elapsed_months(day, anniversaries):
    index = bisect_right(anniversaries, day) - 1
    if day == anniversaries[index]:
        return Decimal(index)
    return Decimal(index) + Decimal((day - anniversaries[index]).days) / (anniversaries[index + 1] - anniversaries[index]).days


def quote_product(db, product_id, amount, months, start=None):
    product = db.get(FinancialProduct, product_id)
    if not product or product.status != "active" or product.category not in {"individual_loan", "group_loan"}:
        raise HTTPException(422, "Choose an active loan product")
    return price_product(product, amount, months, start or date.today())


def price_product(product, amount, months, start):
    principal = money(amount)
    if principal <= 0 or principal != Decimal(str(amount)) or not product.min_amount <= amount <= product.max_amount:
        raise HTTPException(422, "Enter a loan amount within the product limits, with up to two decimal places")
    if not 1 <= months <= 120 or not product.min_tenure_months <= months <= product.max_tenure_months:
        raise HTTPException(422, "Enter a loan term within the product limits")

    options = product.repayment_options or []
    option = next((item for item in options if item["term_months"] == months), None)
    if options and option is None:
        raise HTTPException(422, "Choose a published repayment option")
    option = option or {}
    effective_on = getattr(product, "pricing_effective_on", None)
    active_rate = (product.scheduled_interest_rate
                   if effective_on and effective_on <= start and product.scheduled_interest_rate is not None
                   else product.interest_rate)
    inputs = {
        "rate": active_rate if option.get("interest_rate") is None else option["interest_rate"],
        "fixed_interest": product.fixed_interest_amount if option.get("fixed_interest_amount") is None else option["fixed_interest_amount"],
        "fee_rate": product.processing_fee_pct,
    }
    return recalculate({
        "product_id": product.id,
        "product_name": product.name,
        "principal": float(principal),
        "term_months": months,
        "interest_calc_method": product.interest_calc_method,
        "repayment_frequency": option.get("repayment_frequency") or product.repayment_frequency,
        "pricing_inputs": inputs,
    }, start)


def recalculate(pricing, start):
    inputs = pricing["pricing_inputs"]
    principal = money(pricing["principal"])
    months = pricing["term_months"]
    method = pricing["interest_calc_method"]
    rate = Decimal(str(inputs["rate"]))
    fee_rate = Decimal(str(inputs["fee_rate"]))
    dates = payment_dates(start, months, pricing["repayment_frequency"])
    count = len(dates)
    if rate < 0 or fee_rate < 0 or principal < CENT * count:
        raise HTTPException(422, "The product pricing or installment amount is invalid")
    fee = money(principal * fee_rate / 100)
    if method == "fixed":
        if inputs["fixed_interest"] is None or inputs["fixed_interest"] < 0:
            raise HTTPException(422, "The product needs a valid fixed interest amount")
        interest = money(inputs["fixed_interest"])
    elif method == "flat":
        interest = money(principal * rate * months / 100)
    elif method != "reducing_balance":
        raise HTTPException(422, "Unsupported interest calculation method")

    anniversaries = [add_months(start, month) for month in range(months + 1)]
    previous = Decimal(0)
    total_interest = Decimal(0)
    outstanding = principal
    installments = []
    for index, due in enumerate(dates):
        principal_due = installment_share(principal, count, index)
        elapsed = elapsed_months(due, anniversaries)
        interest_due = (
            money(outstanding * rate * (elapsed - previous) / 100)
            if method == "reducing_balance"
            else installment_share(interest, count, index)
        )
        installments.append(float(principal_due + interest_due + installment_share(fee, count, index)))
        total_interest += interest_due
        outstanding -= principal_due
        previous = elapsed

    return {
        **pricing,
        "interest_rate": float(rate / 100) if method != "fixed" else None,
        "total_interest": float(total_interest),
        "processing_fee": float(fee),
        "total_repayable": float(principal + total_interest + fee),
        "installments": installments,
    }
