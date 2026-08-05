from rest_framework import serializers
from django.contrib.auth.models import User
from .models import NGO
import re


class NGORegisterSerializer(serializers.ModelSerializer):

    username = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = NGO
        fields = [
            'username',
            'email',
            'password',
            'confirm_password',
            'ngo_name',
            'picture',
            'description',
            'registration_number',
            'phone_number',
            'website_link',
            'address',
            'city',
            'state',
            'pincode',
            'language',
            'certificate_file'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already exists.")
        return value

    def validate_phone_number(self, value):
        if not re.fullmatch(r'^[6-9]\d{9}$', value):
            raise serializers.ValidationError("Invalid phone number.")
        return value

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return data

    def create(self, validated_data):

        username = validated_data.pop("username")
        email = validated_data.pop("email")
        password = validated_data.pop("password")
        validated_data.pop("confirm_password")

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )

        ngo = NGO.objects.create(
            user=user,
            **validated_data
        )

        return ngo