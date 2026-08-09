"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse
from django.conf import settings
from django.conf.urls.static import static



def api_root(request):
    return JsonResponse({
        "name": "Open Banking API",
        "version": "v1",
        "status": "running",
    })


urlpatterns = [
    # --------------------------------------------------
    # Admin
    # --------------------------------------------------
    path("admin/", admin.site.urls),

    # --------------------------------------------------
    # API Root
    # --------------------------------------------------
    path("", api_root),

    # --------------------------------------------------
    # Authentication
    # --------------------------------------------------
    path(
        "api/v1/auth/",
        include("apps.authentication.urls"),
    ),

    # --------------------------------------------------
    # Users & Customers
    # --------------------------------------------------
    path(
        "api/v1/users/",
        include("apps.users.urls"),
    ),

    path(
        "api/v1/customers/",
        include("apps.customers.urls"),
    ),

    # --------------------------------------------------
    # Banking
    # --------------------------------------------------
    path(
        "api/v1/accounts/",
        include("apps.accounts.urls"),
    ),

    path(
        "api/v1/transactions/",
        include("apps.transactions.urls"),
    ),

    path(
        "api/v1/beneficiaries/",
        include("apps.beneficiaries.urls"),
    ),

    path(
        "api/v1/consents/",
        include("apps.consents.urls"),
    ),

    # --------------------------------------------------
    # Fintech
    # --------------------------------------------------
    path(
        "api/v1/fintechs/",
        include("apps.fintechs.urls"),
    ),

    # --------------------------------------------------
    # Notifications
    # --------------------------------------------------
    path(
        "api/v1/notifications/",
        include("apps.notifications.urls"),
    ),

    # --------------------------------------------------
    # Business Banking
    # --------------------------------------------------
    path(
        "api/v1/business/",
        include("apps.business.urls"),
    ),

    # --------------------------------------------------
    # Audit
    # --------------------------------------------------
    path(
        "api/v1/audit/",
        include("apps.audit.urls"),
    ),

    # --------------------------------------------------
    # Loans
    # --------------------------------------------------
    path(
        "api/v1/loans/",
        include("apps.loans.urls"),
    ),

    # --------------------------------------------------
    # Mono Integration
    # --------------------------------------------------
    path(
        "api/v1/mono/",
        include("apps.mono.urls"),
    ),
]



if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )





