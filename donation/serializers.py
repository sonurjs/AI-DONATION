from rest_framework import serializers
from .models import (
    Donation,
    CapturedImage,
    DonationItem,
    DonationCart
)


#  DONATION SERIALIZER
class DonationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Donation
        exclude = ["donor"]


# YOUR IMAGE SERIALIZER
class CapturedImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = CapturedImage
        fields = "__all__"


# YOUR ITEM SERIALIZER
class DonationItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = DonationItem
        fields = "__all__"


# YOUR CART SERIALIZER
class DonationCartSerializer(serializers.ModelSerializer):

    class Meta:
        model = DonationCart
        fields = "__all__"