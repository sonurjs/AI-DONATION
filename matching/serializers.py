from rest_framework import serializers
from .models import DonationMatch

class DonationMatchSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='donation.item.name', read_only=True)
    ngo_name = serializers.CharField(source='ngo_request.ngo.ngo_name', read_only=True)
    ngo_location = serializers.CharField(source='ngo_request.location', read_only=True)
    ngo_phone = serializers.CharField(source='ngo_request.ngo.phone_number', read_only=True)
    donor_name = serializers.CharField(source='donation.user.username', read_only=True)
    donor_phone = serializers.CharField(source='donation.user.donor.phone_number', default='', read_only=True)

    class Meta:
        model = DonationMatch
        fields = [
            'id',
            'donation',
            'ngo_request',
            'matched_quantity',
            'status',
            'pickup_time',
            'pickup_confirmed',
            'item_name',
            'ngo_name',
            'ngo_location',
            'ngo_phone',
            'donor_name',
            'donor_phone',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
