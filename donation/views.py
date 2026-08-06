from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import (
    Donation,
    CapturedImage,
    DonationItem,
    DonationCart
)

from .serializers import (
    DonationSerializer,
    CapturedImageSerializer,
    DonationItemSerializer,
    DonationCartSerializer
)


# ==========================================
#  CREATE DONATION API
# ==========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_donation(request):

    serializer = DonationSerializer(data=request.data)

    if serializer.is_valid():

        serializer.save(donor=request.user)

        return Response(
            {
                "message": "Donation Created Successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# ==========================================
#  MY DONATIONS API
# ==========================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_donations(request):

    donations = Donation.objects.filter(
        donor=request.user
    )

    serializer = DonationSerializer(
        donations,
        many=True
    )

    return Response(serializer.data)


# ==========================================
#  DONATION IMAGE API
# ==========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def upload_image(request):

    serializer = CapturedImageSerializer(
        data=request.data
    )

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "message": "Image Uploaded Successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# ==========================================
#  DONATION ITEM API
# ==========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def add_item(request):

    serializer = DonationItemSerializer(
        data=request.data
    )

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "message": "Item added successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# ==========================================
#  DONATION CART API
# ==========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def add_to_cart(request):

    serializer = DonationCartSerializer(
        data=request.data
    )

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "message": "Item added to donation cart successfully"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# ==========================================
#  VIEW CART API
# ==========================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def view_cart(request):

    cart_items = DonationCart.objects.all()

    serializer = DonationCartSerializer(
        cart_items,
        many=True
    )

    return Response(serializer.data)