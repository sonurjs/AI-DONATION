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


from .models import NGORequest
from donation.models import Item

class NGORequestSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(required=False, allow_null=True)
    category = serializers.CharField(required=False, allow_blank=True)
    unit = serializers.SerializerMethodField()

    class Meta:
        model = NGORequest
        fields = [
            'id',
            'item',
            'item_name',
            'category',
            'quantity_required',
            'quantity_fulfilled',
            'quantity_remaining',
            'unit',
            'urgency',
            'description',
            'needed_by',
            'location',
            'status',
            'created_at'
        ]
        read_only_fields = ['id', 'status', 'created_at', 'quantity_fulfilled', 'quantity_remaining', 'unit']

    def get_unit(self, obj):
        if obj.item:
            return obj.item.default_unit
        return "unit"

    def create(self, validated_data):
        item = validated_data.get('item')
        item_name = validated_data.get('item_name')

        if not item and item_name:
            # Try to map the string to a catalog Item
            normalized = item_name.strip()
            # Try exact case-insensitive match
            try:
                item = Item.objects.get(name__iexact=normalized)
                validated_data['item'] = item
                validated_data['item_name'] = item_name
            except Item.DoesNotExist:
                # Try plural strip
                if normalized.lower().endswith('s'):
                    try:
                        item = Item.objects.get(name__iexact=normalized[:-1])
                        validated_data['item'] = item
                        validated_data['item_name'] = item_name
                    except Item.DoesNotExist:
                        validated_data['item_name'] = item_name
                else:
                    validated_data['item_name'] = item_name
        elif item:
            if not item_name:
                validated_data['item_name'] = item.name

        # Populate category
        category = validated_data.get('category')
        if item and not category:
            validated_data['category'] = item.category
        elif not category:
            validated_data['category'] = 'Other'

        # Initialize quantities
        validated_data['quantity_remaining'] = validated_data.get('quantity_required', 0)
        validated_data['quantity_fulfilled'] = 0

        return super().create(validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.item:
            data['item_name'] = instance.item.name
        else:
            data['item_name'] = instance.item_name
        return data


class ApprovedNGOSerializer(serializers.ModelSerializer):
    active_requests = serializers.SerializerMethodField()

    class Meta:
        model = NGO
        fields = [
            'id',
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
            'status',
            'active_requests',
        ]

    def get_active_requests(self, obj):
        requests = NGORequest.objects.filter(
            ngo=obj,
            quantity_remaining__gt=0,
            status__in=["Pending", "Matched"]
        ).order_by('-created_at')
        return NGORequestSerializer(requests, many=True).data