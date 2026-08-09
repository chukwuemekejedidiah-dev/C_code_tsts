from django.db import migrations


def seed_loan_products(apps, schema_editor):
    LoanProduct = apps.get_model("loans", "LoanProduct")

    products = [
        dict(
            loan_type="PERSONAL", name="Personal Loan",
            description="Flexible cash for personal needs, repaid monthly.",
            interest_type="REDUCING_BALANCE", interest_rate="24.00",
            default_repayment_frequency="MONTHLY",
            min_amount="5000.00", max_amount="500000.00",
            min_tenor_months=1, max_tenor_months=12,
            penalty_rate="1.00", grace_period_days=3, processing_fee_rate="1.50",
        ),
        dict(
            loan_type="SALARY_ADVANCE", name="Salary Advance",
            description="Short-term advance against your next salary.",
            interest_type="FLAT", interest_rate="6.00",
            default_repayment_frequency="ONE_TIME",
            min_amount="5000.00", max_amount="150000.00",
            min_tenor_months=1, max_tenor_months=1,
            penalty_rate="1.50", grace_period_days=1, processing_fee_rate="1.00",
        ),
        dict(
            loan_type="BUSINESS", name="Business Loan",
            description="Working capital to grow your business.",
            interest_type="REDUCING_BALANCE", interest_rate="28.00",
            default_repayment_frequency="MONTHLY",
            min_amount="50000.00", max_amount="5000000.00",
            min_tenor_months=3, max_tenor_months=24,
            penalty_rate="1.00", grace_period_days=5, processing_fee_rate="2.00",
        ),
        dict(
            loan_type="EDUCATION", name="Education Loan",
            description="Fund tuition and school fees, repaid over the term.",
            interest_type="REDUCING_BALANCE", interest_rate="18.00",
            default_repayment_frequency="MONTHLY",
            min_amount="10000.00", max_amount="1000000.00",
            min_tenor_months=3, max_tenor_months=24,
            penalty_rate="1.00", grace_period_days=5, processing_fee_rate="1.00",
        ),
        dict(
            loan_type="EMERGENCY", name="Emergency Loan",
            description="Fast access to funds for urgent, unplanned expenses.",
            interest_type="FLAT", interest_rate="20.00",
            default_repayment_frequency="MONTHLY",
            min_amount="2000.00", max_amount="100000.00",
            min_tenor_months=1, max_tenor_months=6,
            penalty_rate="1.50", grace_period_days=2, processing_fee_rate="1.00",
        ),
        dict(
            loan_type="VEHICLE", name="Vehicle Loan",
            description="Finance a new or used vehicle, secured against income history.",
            interest_type="REDUCING_BALANCE", interest_rate="22.00",
            default_repayment_frequency="MONTHLY",
            min_amount="200000.00", max_amount="10000000.00",
            min_tenor_months=6, max_tenor_months=48,
            penalty_rate="1.00", grace_period_days=5, processing_fee_rate="2.00",
        ),
    ]

    for product in products:
        LoanProduct.objects.update_or_create(
            loan_type=product["loan_type"],
            defaults=product,
        )


def unseed_loan_products(apps, schema_editor):
    LoanProduct = apps.get_model("loans", "LoanProduct")
    LoanProduct.objects.filter(
        loan_type__in=[
            "PERSONAL", "SALARY_ADVANCE", "BUSINESS",
            "EDUCATION", "EMERGENCY", "VEHICLE",
        ]
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("loans", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_loan_products, unseed_loan_products),
    ]
