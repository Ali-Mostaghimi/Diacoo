from django.urls import path

from .views import CurrentUserView, LoginView, LogoutView, RefreshView, RegisterView, UploadTokenView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('token/', LoginView.as_view(), name='token-obtain-pair'),
    path('token/refresh/', RefreshView.as_view(), name='token-refresh'),
    path('upload-token/', UploadTokenView.as_view(), name='auth-upload-token'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('me/', CurrentUserView.as_view(), name='auth-me'),
]
