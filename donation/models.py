from django.db import models
from django.contrib.auth.models import User


class Donation(models.Model):

    CATEGORY_CHOICES = [
        ("Food", "Food"),
        ("Clothes", "Clothes"),
        ("Books", "Books"),
        ("Medicine", "Medicine"),
        ("Money", "Money"),
        ("Other", "Other"),
    ]

    STATUS_CHOICES = [
        ("Available", "Available"),
        ("Matched", "Matched"),
        ("Completed", "Completed"),
    ]

    donor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="donations"
    )

    item_name = models.CharField(max_length=200)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    quantity = models.PositiveIntegerField()
    description = models.TextField()

    pickup_address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=6)

    expiry_date = models.DateField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Available"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.item_name


# YOUR DONATION IMAGE API
class CapturedImage(models.Model):
    image = models.ImageField(upload_to="donation_images/")
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.image)


# YOUR DONATION ITEM API
class DonationItem(models.Model):
    item_name = models.CharField(max_length=100)
    quantity = models.IntegerField()
    confidence_score = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.item_name


# YOUR DONATION CART API
class DonationCart(models.Model):
    item_name = models.CharField(max_length=100)
    quantity = models.IntegerField()
    status = models.CharField(
        max_length=50,
        default="Pending"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.item_name