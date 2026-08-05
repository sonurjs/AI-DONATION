from django.shortcuts import render
from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import TokenAuthentication
from .serializers import RegisterSerializer, NGOSerializer
from .models import CustomUser, NGO
import hashlib
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt

# --- FRONTEND TEMPLATE VIEWS ---

def welcome_page(request):
    return render(request, 'donations/welcome.html')

def login_page(request):
    return render(request, 'donations/login.html')

def register_page(request):
    return render(request, 'donations/register.html')

def dashboard_page(request):
    return render(request, 'donations/dashboard.html')


# --- API VIEWS ---

@method_decorator(csrf_exempt, name='dispatch')
class RegisterView(APIView):
    def post(self, request):
        user_type = request.data.get('user_type', 'donor')

        if user_type == 'ngo':
            serializer = NGOSerializer(data=request.data)
            if serializer.is_valid():
                serializer.save()
                return Response({
                    "message": "NGO registered successfully! Your account is pending approval.",
                    "user_type": "ngo"
                }, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        else:
            serializer = RegisterSerializer(data=request.data)
            if serializer.is_valid():
                serializer.save()
                return Response({
                    "message": "Donor registered successfully!",
                    "user_type": "donor"
                }, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    
@method_decorator(csrf_exempt, name='dispatch')
class LoginView(APIView):
    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')

        if not email or not password:
            return Response({"error": "Email and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Check Donor Authentication
        user = authenticate(request, username=email, password=password)
        if user:
            token, created = Token.objects.get_or_create(user=user)
            return Response({
                "token": token.key,
                "message": "Login successful",
                "user_type": "donor",
                "name": user.name
            }, status=status.HTTP_200_OK)

        # 2. Check NGO Authentication
        hashed_password = hashlib.sha256(password.encode()).hexdigest()
        try:
            ngo = NGO.objects.get(email_id=email, password=hashed_password)
            if ngo.status == 'pending':
                return Response({"error": "Your NGO account is pending approval by admin."}, status=status.HTTP_403_FORBIDDEN)
            elif ngo.status == 'rejected':
                return Response({"error": "Your NGO account has been rejected."}, status=status.HTTP_403_FORBIDDEN)
            return Response({
                "message": "Login successful",
                "user_type": "ngo",
                "ngo_name": ngo.ngo_name,
                "status": ngo.status
            }, status=status.HTTP_200_OK)
        except NGO.DoesNotExist:
            pass

        return Response({"error": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)


class ProfileView(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
            "name": user.name,
            "email": user.email,
            "phone_number": user.phone_number,
            "language_preference": user.language_preference,
            "address": user.address,
            "city": user.city,
            "state": user.state,
            "pincode": user.pincode,
            "is_active": user.is_active,
            "registered_at": user.registered_at,
        }, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name='dispatch')
class NGORegisterView(APIView):
    def post(self, request):
        serializer = NGOSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({
                "message": "NGO registered successfully! Your account is pending approval."
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@method_decorator(csrf_exempt, name='dispatch')
class NGOLoginView(APIView):
    def post(self, request):
        email = request.data.get('email_id')
        password = request.data.get('password')

        if not email or not password:
            return Response({"error": "Email and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        hashed_password = hashlib.sha256(password.encode()).hexdigest()

        try:
            ngo = NGO.objects.get(email_id=email, password=hashed_password)
            if ngo.status == 'pending':
                return Response({"error": "Your account is pending approval by admin."}, status=status.HTTP_403_FORBIDDEN)
            elif ngo.status == 'rejected':
                return Response({"error": "Your account has been rejected."}, status=status.HTTP_403_FORBIDDEN)
            return Response({
                "message": "NGO login successful!",
                "ngo_name": ngo.ngo_name,
                "status": ngo.status
            }, status=status.HTTP_200_OK)
        except NGO.DoesNotExist:
            return Response({"error": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)