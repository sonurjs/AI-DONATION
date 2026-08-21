from django.db import models
from django.contrib.auth.models import User


class Notification(models.Model):
    NOTIFICATION_TYPES = [
        ("NGO_REQUEST_CREATED", "New Donation Request"),
        ("DONATION_SUBMITTED", "New Donation Available"),
        ("MATCH_CREATED", "Donation Matched"),
        ("PARTIAL_MATCH", "Donation Partially Matched"),
        ("FULL_MATCH", "Donation Fully Matched"),
        ("PICKUP_SCHEDULED", "Pickup Scheduled"),
        ("PICKUP_CONFIRMED", "Pickup Confirmed"),
        ("REQUEST_FULFILLED", "Request Fulfilled"),
    ]

    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPES)
    title = models.CharField(max_length=150)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    related_donation = models.ForeignKey("donation.Donation", on_delete=models.SET_NULL, null=True, blank=True)
    related_ngo_request = models.ForeignKey("ngos.NGORequest", on_delete=models.SET_NULL, null=True, blank=True)
    related_match = models.ForeignKey("matching.DonationMatch", on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"{self.title} to {self.recipient.username}"
