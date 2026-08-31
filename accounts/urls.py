from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('verify-otp/', views.verify_otp, name='verify_otp'),
    path('send-login-otp/', views.send_login_otp, name='send_login_otp'),
    path('profile/', views.profile, name='profile'),
    path('update-profile/', views.update_profile, name='update_profile'),

    # Admin Dashboard URL patterns
    path('admin/stats/', views.admin_stats, name='admin_stats'),
    path('admin/donors/', views.admin_donors, name='admin_donors'),
    path('admin/donors/<int:user_id>/toggle-active/', views.admin_toggle_donor_active, name='admin_toggle_donor_active'),
    path('admin/ngos/', views.admin_ngos, name='admin_ngos'),
    path('admin/ngos/<int:ngo_id>/verify/', views.admin_verify_ngo, name='admin_verify_ngo'),
    path('admin/ngos/<int:user_id>/toggle-active/', views.admin_toggle_ngo_active, name='admin_toggle_ngo_active'),
    path('admin/deliveries/', views.admin_deliveries, name='admin_deliveries'),
    path('admin/deliveries/<int:match_id>/update-status/', views.admin_update_delivery_status, name='admin_update_delivery_status'),
    path('admin/donations/', views.admin_donations, name='admin_donations'),
]