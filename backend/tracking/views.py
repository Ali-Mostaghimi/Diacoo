from rest_framework import permissions, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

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


class GlucoseReadingViewSet(UserOwnedModelViewSet):
    queryset = GlucoseReading.objects.all()
    serializer_class = GlucoseReadingSerializer


class MealViewSet(UserOwnedModelViewSet):
    queryset = Meal.objects.all()
    serializer_class = MealSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class InsulinDoseViewSet(UserOwnedModelViewSet):
    queryset = InsulinDose.objects.all()
    serializer_class = InsulinDoseSerializer


class ActivityViewSet(UserOwnedModelViewSet):
    queryset = Activity.objects.all()
    serializer_class = ActivitySerializer


class SleepEntryViewSet(UserOwnedModelViewSet):
    queryset = SleepEntry.objects.all()
    serializer_class = SleepEntrySerializer


class StressEntryViewSet(UserOwnedModelViewSet):
    queryset = StressEntry.objects.all()
    serializer_class = StressEntrySerializer
