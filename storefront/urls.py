from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from donation import views as donation_views

urlpatterns = [
    path('admin/', admin.site.urls),

    # JWT Authentication APIs
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Accounts
    path('api/accounts/', include('accounts.urls')),

    # Donation
    path('api/donations/', include('donation.urls')),

    # NGO
    path('api/ngos/', include('ngos.urls')),

    # Matching
    path('api/matching/', include('matching.urls')),

    # Notifications
    path('api/notifications/', include('notifications.urls')),

    # Rewards & Gamification
    path('api/rewards/', include('rewards.urls')),

    # Central Item Catalog
    path('api/items/', donation_views.list_items, name='list-items'),
]