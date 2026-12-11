from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException

from app.core.loan_pricing import FREQUENCY_DAYS, add_months, payment_dates


def build_offer(pricing, disbursement_date):
    amounts = pricing["installments"]
    frequency = pricing["repayment_frequency"]
    maturity = add_months(disbursement_date, pricing["term_months"])
    if pricing.get("pricing_inputs"):
        dates = payment_dates(disbursement_date, pricing["term_months"], frequency)
    elif frequency == "monthly":
        dates = [add_months(disbursement_date, i) for i in range(1, len(amounts) + 1)]
    else:
        # Keep the agreed payment count and maturity across calendar variations.
        span = (maturity - disbursement_date).days
        interval = FREQUENCY_DAYS[frequency]
        dates = [
            disbursement_date + timedelta(days=min(interval * i, span - (len(amounts) - i)))
            for i in range(1, len(amounts))
        ] + [maturity]
    if dates[0] <= disbursement_date:
        raise HTTPException(422, "The payment schedule needs a new quote for this disbursement date")
    elapsed = [(due - disbursement_date).days / 365 for due in dates]
    lower, upper = 0.0, 1.0

    def present_value(rate):
        return sum(amount / (1 + rate) ** years for amount, years in zip(amounts, elapsed))

    principal = pricing["principal"]
    if pricing["total_repayable"] != principal:
        while present_value(upper) > principal and upper < 1e18:
            upper *= 2
        if present_value(upper) > principal:
            raise HTTPException(422, "The annualized cost is outside the supported range")
        for _ in range(64):
            middle = (lower + upper) / 2
            if present_value(middle) > principal:
                lower = middle
            else:
                upper = middle
    else:
        upper = 0.0

    return {
        "id": str(uuid4()),
        "disbursement_date": disbursement_date.isoformat(),
        "issued_at": datetime.now(timezone.utc).isoformat(),
        "estimated_apr": round(upper * 100, 2),
        "schedule": [
            {"due_date": due.isoformat(), "amount": amount}
            for due, amount in zip(dates, amounts)
        ],
        "accepted_at": None,
    }
