from django.urls import path

from .views import (
    BeneficiaryListCreateView,
    BeneficiaryRetrieveUpdateView,
    BeneficiaryDeleteView,
)

urlpatterns = [

    path(
        "",
        BeneficiaryListCreateView.as_view(),
        name="beneficiary-list-create",
    ),

    path(
        "<uuid:id>/",
        BeneficiaryRetrieveUpdateView.as_view(),
        name="beneficiary-detail",
    ),

    path(
        "<uuid:id>/delete/",
        BeneficiaryDeleteView.as_view(),
        name="beneficiary-delete",
    ),
]