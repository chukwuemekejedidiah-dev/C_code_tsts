from rest_framework.pagination import PageNumberPagination


class StandardResultsPagination(PageNumberPagination):
    """
    Default pagination for list endpoints (e.g. transaction history,
    beneficiary list). Without this, DRF returns ALL rows in one
    response, which is slow and risky once a customer has thousands
    of transactions.

    Usage in a view:
        pagination_class = StandardResultsPagination

    Client controls page size with ?page_size=20, capped at 100.
    """

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100
