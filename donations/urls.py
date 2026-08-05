from django.urls import path
from .views import (
    RegisterView, LoginView, ProfileView, NGORegisterView, NGOLoginView,
    register_page, login_page, welcome_page, dashboard_page
)

urlpatterns = [
    # API endpoints
    path('api/register/', RegisterView.as_view(), name='api_register'),
    path('api/login/', LoginView.as_view(), name='api_login'),
    path('api/profile/', ProfileView.as_view(), name='api_profile'),
    path('api/ngo/register/', NGORegisterView.as_view(), name='api_ngo_register'),
    path('api/ngo/login/', NGOLoginView.as_view(), name='api_ngo_login'),

    # Frontend Page Views
    path('', welcome_page, name='welcome'),
    path('welcome/', welcome_page, name='welcome_alt'),
    
    # Core Frontend Routes
    path('login/', login_page, name='login_page'),
    path('register/', register_page, name='register_page'),
    path('dashboard/', dashboard_page, name='dashboard_page'),

    # Alias / Compatible Paths
    path('donations/login/', login_page, name='donor_login'),
    path('donations/register/', register_page, name='donor_register'),
    path('donations/dashboard/', dashboard_page, name='donor_dashboard'),
]