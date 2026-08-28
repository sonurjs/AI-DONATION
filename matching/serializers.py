from rest_framework import serializers
from .models import DonationMatch

class DonationMatchSerializer(serializers.ModelSerializer):
    item_name = serializers.SerializerMethodField()
    ngo_name = serializers.CharField(source='ngo_request.ngo.ngo_name', read_only=True)
    ngo_location = serializers.CharField(source='ngo_request.location', read_only=True)
    ngo_phone = serializers.CharField(source='ngo_request.ngo.phone_number', read_only=True)
    ngo_urgency = serializers.CharField(source='ngo_request.urgency', read_only=True)
    donor_name = serializers.CharField(source='donation.user.username', read_only=True)
    donor_phone = serializers.CharField(source='donation.user.donor.phone_number', default='', read_only=True)
    unit = serializers.SerializerMethodField()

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
            'pickup_location',
            'item_name',
            'ngo_name',
            'ngo_location',
            'ngo_phone',
            'ngo_urgency',
            'donor_name',
            'donor_phone',
            'unit',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_item_name(self, obj):
        if obj.donation and obj.donation.item:
            return obj.donation.item.name
        return ""

    def get_unit(self, obj):
        if obj.donation and obj.donation.item:
            return obj.donation.item.default_unit
        return "unit"
