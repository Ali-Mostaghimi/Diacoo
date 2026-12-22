from django.contrib.auth.models import User
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenBlacklistView, TokenObtainPairView, TokenRefreshView

from .serializers import RegisterSerializer, UserProfileSerializer, UserWithProfileSerializer
from .tokens import UploadToken


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'register'


class LoginView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'


class RefreshView(TokenRefreshView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'refresh'


class LogoutView(TokenBlacklistView):
    """Revokes the refresh token, so it cannot be used again after sign-out."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'refresh'


class UploadTokenView(APIView):
    """Issues a token that can only add entries, for the Android app's uploads."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        return Response({'token': str(UploadToken.for_user(request.user))})


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserWithProfileSerializer(request.user)
        return Response(serializer.data)


class UserViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get', 'post', 'patch'], url_path='profile')
    def profile(self, request):
        profile = request.user.profile

        if request.method == 'GET':
            serializer = UserProfileSerializer(profile)
            return Response(serializer.data)

        serializer = UserProfileSerializer(
            profile,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
