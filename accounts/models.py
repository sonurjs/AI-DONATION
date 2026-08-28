from django.db import models
from django.contrib.auth.models import User
import random
import string
from django.utils import timezone
from datetime import timedelta

class UserOTP(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="otps")
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_verified = models.BooleanField(default=False)

    def is_valid(self):
        # Valid for 5 minutes and not yet verified
        return not self.is_verified and (timezone.now() - self.created_at) < timedelta(minutes=5)

    @staticmethod
    def generate_otp(user):
        # Invalidate existing unverified OTPs for this user
        UserOTP.objects.filter(user=user, is_verified=False).update(is_verified=True)
        
        # Generate 6-digit OTP code
        code = "".join(random.choices(string.digits, k=6))
        
        # Create OTP object in db
        UserOTP.objects.create(user=user, otp=code)
        
        return code

