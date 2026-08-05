from django.urls import path
from . import views

urlpatterns = [
    path("register/", views.register),
    path('login/', views.login, name='ngo-login'),
    path("update-profile/", views.update_profile),


]