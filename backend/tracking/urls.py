from rest_framework.routers import DefaultRouter

from .views import (
    ActivityViewSet,
    GlucoseReadingViewSet,
    InsulinDoseViewSet,
    MealViewSet,
    SleepEntryViewSet,
    StressEntryViewSet,
)

router = DefaultRouter()
router.register('glucose-readings', GlucoseReadingViewSet, basename='glucose-readings')
router.register('meals', MealViewSet, basename='meals')
router.register('insulin-doses', InsulinDoseViewSet, basename='insulin-doses')
router.register('activities', ActivityViewSet, basename='activities')
router.register('sleep-entries', SleepEntryViewSet, basename='sleep-entries')
router.register('stress-entries', StressEntryViewSet, basename='stress-entries')

urlpatterns = router.urls
