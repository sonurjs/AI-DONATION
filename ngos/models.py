from django.db import models
from django.contrib.auth.models import User


class NGO(models.Model):

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="ngo"
    )

    ngo_name = models.CharField(max_length=200)

    picture = models.ImageField(
        upload_to="ngo_profiles/",
        blank=True,
        null=True
    )

    description = models.TextField(
        blank=True,
        null=True
    )

    registration_number = models.CharField(
        max_length=100,
        unique=True,
        blank=True,
        null=True
    )

    phone_number = models.CharField(
        max_length=10,
        blank=True,
        null=True
    )

    website_link = models.URLField(
        blank=True,
        null=True
    )

    address = models.TextField(
        blank=True,
        null=True
    )

    city = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    state = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    pincode = models.CharField(
        max_length=6,
        blank=True,
        null=True
    )

    language = models.CharField(
        max_length=50,
        blank=True,
        null=True
    )

    certificate_file = models.FileField(
        upload_to="ngo_certificates/",
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending"
    )

    registered_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.ngo_name