from django.db import models
from django.contrib.auth.models import User


class Donor(models.Model):

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="donor"
    )

    phone_number = models.CharField(max_length=10)
    language_preference = models.CharField(max_length=50)
    address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=6)

    registered_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.username