from django.db import IntegrityError, transaction
from rest_framework import permissions, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from users.tokens import UploadTokenAuthentication

from .models import Activity, GlucoseReading, InsulinDose, Meal, SleepEntry, StressEntry
from .serializers import (
    ActivitySerializer,
    GlucoseReadingSerializer,
    InsulinDoseSerializer,
    MealSerializer,
    SleepEntrySerializer,
    StressEntrySerializer,
)


class UserOwnedModelViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = self.queryset.filter(user=self.request.user)
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')

        if date_from and hasattr(queryset.model, 'date'):
            queryset = queryset.filter(date__gte=date_from)
        if date_to and hasattr(queryset.model, 'date'):
            queryset = queryset.filter(date__lte=date_to)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TimedEntryViewSet(UserOwnedModelViewSet):
    def get_authenticators(self):
        authenticators = super().get_authenticators()
        if self.request is not None and self.request.method == 'POST':
            return [UploadTokenAuthentication(), *authenticators]
        return authenticators

    def create(self, request, *args, **kwargs):
        """Adds the entry once, even if the app sends it again after a lost reply."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        client_id = serializer.validated_data.get('client_id')

        existing = self._find_copy(client_id)
        if existing is None:
            try:
                with transaction.atomic():
                    self.perform_create(serializer)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            except IntegrityError:
                # The same entry arrived in two requests at once.
                existing = self._find_copy(client_id)
                if existing is None:
                    raise
        return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)

    def _find_copy(self, client_id):
        if client_id is None:
            return None
        return self.queryset.filter(user=self.request.user, client_id=client_id).first()


class GlucoseReadingViewSet(TimedEntryViewSet):
    queryset = GlucoseReading.objects.all()
    serializer_class = GlucoseReadingSerializer


class MealViewSet(TimedEntryViewSet):
    queryset = Meal.objects.all()
    serializer_class = MealSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class InsulinDoseViewSet(TimedEntryViewSet):
    queryset = InsulinDose.objects.all()
    serializer_class = InsulinDoseSerializer


class ActivityViewSet(TimedEntryViewSet):
    queryset = Activity.objects.all()
    serializer_class = ActivitySerializer


class SleepEntryViewSet(UserOwnedModelViewSet):
    queryset = SleepEntry.objects.all()
    serializer_class = SleepEntrySerializer


class StressEntryViewSet(TimedEntryViewSet):
    queryset = StressEntry.objects.all()
    serializer_class = StressEntrySerializer
