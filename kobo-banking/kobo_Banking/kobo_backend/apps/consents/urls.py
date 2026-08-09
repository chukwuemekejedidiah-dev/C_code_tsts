from django.urls import path

from .views import (
    ConsentListCreateView,
    ConsentRetrieveView,
    ConsentRevokeView,
)

urlpatterns = [

    path(
        "",
        ConsentListCreateView.as_view(),
        name="consent-list-create",
    ),

    path(
        "<uuid:id>/",
        ConsentRetrieveView.as_view(),
        name="consent-detail",
    ),

    path(
        "<uuid:id>/revoke/",
        ConsentRevokeView.as_view(),
        name="consent-revoke",
    ),

]