from rest_framework import serializers
from .models import Donation


class DonationSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.name', read_only=True)
    category = serializers.CharField(source='item.category', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Donation
        fields = [
            'id',
            'user',
            'username',
            'item',
            'item_name',
            'category',
            'quantity',
            'quantity_remaining',
            'image',
            'created_at'
        ]
        read_only_fields = ['id', 'user', 'created_at', 'item_name', 'category', 'username']