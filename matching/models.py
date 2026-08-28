from django.db import models

class DonationMatch(models.Model):
    STATUS_CHOICES = [
        ("Matched", "Matched"),
        ("Pickup Pending", "Pickup Pending"),
        ("Pickup Confirmed", "Pickup Confirmed"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    ]

    donation = models.ForeignKey(
        'donation.Donation',
        on_delete=models.CASCADE,
        related_name="matches"
    )

    ngo_request = models.ForeignKey(
        'ngos.NGORequest',
        on_delete=models.CASCADE,
        related_name="matches"
    )

    matched_quantity = models.PositiveIntegerField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Matched"
    )

    pickup_time = models.DateTimeField(null=True, blank=True)
    pickup_confirmed = models.BooleanField(default=False)
    pickup_location = models.CharField(max_length=255, null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Match {self.id}: {self.matched_quantity} {self.donation.item.name if self.donation.item else 'Item'} -> {self.ngo_request.ngo.ngo_name}"
