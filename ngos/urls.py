from django.urls import path
from . import views

urlpatterns = [
    path("register/", views.register),
    path('login/', views.login, name='ngo-login'),
    path("update-profile/", views.update_profile),
    path("requests/", views.create_request, name="create-request"),
    path("requests/<int:pk>/", views.request_detail, name="request-detail"),
    path("approved/", views.list_approved_ngos, name="approved-ngos"),
]