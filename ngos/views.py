from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate

from .serializers import NGORegisterSerializer
from .models import NGO


@api_view(['POST'])
def register(request):

    serializer = NGORegisterSerializer(data=request.data)

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "message": "NGO Registered Successfully",
                "status": "Pending Approval"
            },
            status=status.HTTP_201_CREATED
        )

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================
# NGO LOGIN API
# ==========================
@api_view(['POST'])
def login(request):

    username = request.data.get("username")
    password = request.data.get("password")

    user = authenticate(username=username, password=password)

    if user is None:
        return Response(
            {"message": "Invalid username or password"},
            status=status.HTTP_400_BAD_REQUEST
        )

    refresh = RefreshToken.for_user(user)

    return Response({
        "message": "Login Successful",
        "user_type": "NGO",
        "username": user.username,
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    })

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):

    ngo = NGO.objects.get(user=request.user)

    request.user.email = request.data.get(
        "email",
        request.user.email
    )
    request.user.save()

    ngo.ngo_name = request.data.get(
        "ngo_name",
        ngo.ngo_name
    )

    ngo.description = request.data.get(
        "description",
        ngo.description
    )

    ngo.registration_number = request.data.get(
        "registration_number",
        ngo.registration_number
    )

    ngo.phone_number = request.data.get(
        "phone_number",
        ngo.phone_number
    )

    ngo.website_link = request.data.get(
        "website_link",
        ngo.website_link
    )

    ngo.address = request.data.get(
        "address",
        ngo.address
    )

    ngo.city = request.data.get(
        "city",
        ngo.city
    )

    ngo.state = request.data.get(
        "state",
        ngo.state
    )

    ngo.pincode = request.data.get(
        "pincode",
        ngo.pincode
    )

    ngo.language = request.data.get(
        "language",
        ngo.language
    )

    ngo.save()

    return Response({
        "message": "NGO Profile Updated Successfully"
    })