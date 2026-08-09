from django.urls import path

from .views import (
    CustomerProfileView,
    CustomerUpdateView,
)

urlpatterns = [

    path(
        "me/",
        CustomerProfileView.as_view(),
        name="customer-profile",
    ),

    path(
        "update/",
        CustomerUpdateView.as_view(),
        name="customer-update",
    ),
]