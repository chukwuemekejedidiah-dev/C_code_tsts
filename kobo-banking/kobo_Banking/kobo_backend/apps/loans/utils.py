import uuid


def generate_loan_reference():
    """
    Generates a unique, human-shareable loan reference, e.g. LN-9F3A2B7C1D4E.
    """
    return f"LN-{uuid.uuid4().hex[:12].upper()}"


def generate_repayment_reference():
    """
    Generates a unique reference for a single loan repayment transaction.
    """
    return f"LNR-{uuid.uuid4().hex[:12].upper()}"
