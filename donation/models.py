from django.db import models
from django.contrib.auth.models import User


class Item(models.Model):
    UNIT_CHOICES = [
        ("kg", "kg"),
        ("gram", "g"),
        ("litre", "L"),
        ("ml", "ml"),
        ("unit", "unit"),
        ("piece", "pieces"),
        ("pair", "pairs"),
        ("packet", "packets"),
        ("box", "boxes"),
        ("strip", "strips"),
        ("bottle", "bottles"),
    ]

    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=100)
    default_unit = models.CharField(
        max_length=20,
        choices=UNIT_CHOICES,
        default="unit"
    )
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.category})"


class Donation(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    item = models.ForeignKey(
        Item,
        on_delete=models.CASCADE,
        related_name="donations",
        null=True,
        blank=True
    )

    quantity = models.PositiveIntegerField(default=1)
    quantity_remaining = models.PositiveIntegerField(default=1)

    image = models.ImageField(
        upload_to="donations/",
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Donation {self.id} - {self.item.name if self.item else 'No Item'}"


class DetectedObject(models.Model):
    donation = models.ForeignKey(
        Donation,
        on_delete=models.CASCADE,
        related_name="detected_objects"
    )

    object_name = models.CharField(max_length=100)

    quantity = models.IntegerField(default=1)

    confidence = models.FloatField(default=0)

    def __str__(self):
        return self.object_name