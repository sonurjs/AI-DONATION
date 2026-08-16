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
# ============================================================
# NGO DONATION REQUEST
# ============================================================

class NGORequest(models.Model):

    CATEGORY_CHOICES = [
        ("Clothing", "Clothing"),
        ("Food", "Food"),
        ("Education", "Education"),
        ("Healthcare", "Healthcare"),
        ("Footwear", "Footwear"),
        ("Accessories", "Accessories"),
        ("Other", "Other"),
    ]

    URGENCY_CHOICES = [
        ("Low", "Low"),
        ("Medium", "Medium"),
        ("High", "High"),
    ]

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Matched", "Matched"),
        ("Fulfilled", "Fulfilled"),
        ("Cancelled", "Cancelled"),
    ]

    # NGO who created the request
    ngo = models.ForeignKey(
        NGO,
        on_delete=models.CASCADE,
        related_name="donation_requests"
    )

    # Reference to the central Item catalog
    item = models.ForeignKey(
        'donation.Item',
        on_delete=models.CASCADE,
        related_name="ngo_requests",
        null=True,
        blank=True
    )

    # What the NGO needs (backward compatibility, now nullable)
    item_name = models.CharField(
        max_length=100,
        null=True,
        blank=True
    )

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES
    )

    quantity_required = models.PositiveIntegerField()
    quantity_fulfilled = models.PositiveIntegerField(default=0)
    quantity_remaining = models.PositiveIntegerField(default=0)

    urgency = models.CharField(
        max_length=20,
        choices=URGENCY_CHOICES,
        default="Medium"
    )

    description = models.TextField(
        blank=True
    )

    needed_by = models.DateField(
        null=True,
        blank=True
    )

    location = models.CharField(
        max_length=150
    )

    # Automatically managed by backend
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.item.name if self.item else self.item_name} - {self.ngo.ngo_name}"
