from django.shortcuts import render

# Create your views here.
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Donation
from .serializers import DonationSerializer


# -----------------------------
# Create Donation
# -----------------------------
@api_view(['POST'])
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


# -----------------------------
# View My Donations
# -----------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_donations(request):

    donations = Donation.objects.filter(donor=request.user)

    serializer = DonationSerializer(
        donations,
        many=True
    )

    return Response(serializer.data)