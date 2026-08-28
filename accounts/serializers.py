from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from donor.models import Donor
import re


class RegisterSerializer(serializers.ModelSerializer):

    confirm_password = serializers.CharField(write_only=True)

    phone_number = serializers.CharField()
    language_preference = serializers.CharField()
    address = serializers.CharField()
    city = serializers.CharField()
    state = serializers.CharField()
    pincode = serializers.CharField()

    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'password',
            'confirm_password',
            'phone_number',
            'language_preference',
            'address',
            'city',
            'state',
            'pincode'
        ]

        extra_kwargs = {
            'password': {'write_only': True}
        }

    # -------------------------
    # Email Validation
    # -------------------------
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "Email already exists."
            )
        return value

    # -------------------------
    # Phone Validation
    # -------------------------
    def validate_phone_number(self, value):
        if not re.fullmatch(r'^[6-9]\d{9}$', value):
            raise serializers.ValidationError(
                "Phone number must be exactly 10 digits and start with 6,7,8 or 9."
            )
        return value

    # -------------------------
    # Pincode Validation
    # -------------------------
    def validate_pincode(self, value):
        if not re.fullmatch(r'^\d{6}$', value):
            raise serializers.ValidationError(
                "Pincode must be exactly 6 digits."
            )
        return value

    # -------------------------
    # Password Validation
    # -------------------------
    def validate_password(self, value):

        if len(value) < 8:
            raise serializers.ValidationError(
                "Password must contain at least 8 characters."
            )

        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError(
                "Password must contain one uppercase letter."
            )

        if not re.search(r'[a-z]', value):
            raise serializers.ValidationError(
                "Password must contain one lowercase letter."
            )

        if not re.search(r'\d', value):
            raise serializers.ValidationError(
                "Password must contain one number."
            )

        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', value):
            raise serializers.ValidationError(
                "Password must contain one special character."
            )

        return value

    # -------------------------
    # Confirm Password Validation
    # -------------------------
    def validate(self, data):

        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError(
                {
                    "confirm_password": "Passwords do not match."
                }
            )

        return data

    # -------------------------
    # Create Donor
    # -------------------------
    def create(self, validated_data):

        phone_number = validated_data.pop('phone_number')
        language_preference = validated_data.pop('language_preference')
        address = validated_data.pop('address')
        city = validated_data.pop('city')
        state = validated_data.pop('state')
        pincode = validated_data.pop('pincode')

        validated_data.pop('confirm_password')

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )

        Donor.objects.create(
            user=user,
            phone_number=phone_number,
            language_preference=language_preference,
            address=address,
            city=city,
            state=state,
            pincode=pincode
        )

        return user


# ==========================================
# Login Serializer
# ==========================================
class LoginSerializer(serializers.Serializer):

    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    user_type = serializers.CharField()

    def validate(self, data):

        username = data.get("username") or ""
        email = data.get("email") or ""
        password = data["password"]

        user = None

        if username:
            user = authenticate(
                username=username,
                password=password
            )

        if user is None and email:
            email_user = User.objects.filter(email__iexact=email).first()
            if email_user is not None:
                user = authenticate(
                    username=email_user.username,
                    password=password
                )

        if user is None and username:
            email_user = User.objects.filter(email__iexact=username).first()
            if email_user is not None:
                user = authenticate(
                    username=email_user.username,
                    password=password
                )

        if user is None:
            raise serializers.ValidationError(
                "Invalid username or password"
            )

        user_type = data["user_type"].upper()

        if user_type == "DONOR":
            from donor.models import Donor

            if not Donor.objects.filter(user=user).exists():
                raise serializers.ValidationError(
                    "This account is not registered as a Donor."
                )

        elif user_type == "NGO":
            from ngos.models import NGO

            if not NGO.objects.filter(user=user).exists():
                raise serializers.ValidationError(
                    "This account is not registered as an NGO."
                )

        elif user_type == "ADMIN":
            if not user.is_staff and not user.is_superuser:
                raise serializers.ValidationError(
                    "This account does not have Admin privileges."
                )

        else:
            raise serializers.ValidationError(
                "Invalid user type."
            )

        data["user"] = user

        return data