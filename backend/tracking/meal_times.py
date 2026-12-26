from datetime import timedelta
from statistics import mean, median

from django.utils import timezone

from .models import Meal

WINDOW_DAYS = 14
MIN_MEALS = 3
# Further than this from the median is a one-off, such as a meal logged hours late.
OUTLIER_MINUTES = 120
DAY_MINUTES = 24 * 60

# Times are averaged as distances from here, so dinners at 23:50 and 00:10 average to midnight.
REFERENCE_MINUTES = {
    Meal.MealType.BREAKFAST: 8 * 60,
    Meal.MealType.LUNCH: 13 * 60,
    Meal.MealType.DINNER: 20 * 60,
}


def average_time(times, reference):
    """The usual time as "HH:MM", or None when there are too few similar times."""
    half_day = DAY_MINUTES // 2
    offsets = [
        (time.hour * 60 + time.minute - reference + half_day) % DAY_MINUTES - half_day
        for time in times
    ]
    if len(offsets) < MIN_MEALS:
        return None
    middle = median(offsets)
    typical = [offset for offset in offsets if abs(offset - middle) <= OUTLIER_MINUTES]
    if len(typical) < MIN_MEALS:
        return None
    hours, minutes = divmod((reference + round(mean(typical))) % DAY_MINUTES, 60)
    return f'{hours:02}:{minutes:02}'


def usual_meal_times(user):
    """When the user has lately been eating each main meal, for those logged often enough."""
    today = timezone.localdate()
    times = {meal: [] for meal in REFERENCE_MINUTES}
    recent = Meal.objects.filter(
        user=user, meal__in=list(times), date__gt=today - timedelta(days=WINDOW_DAYS), date__lte=today,
    )
    for meal, time in recent.values_list('meal', 'time'):
        times[meal].append(time)
    averages = {str(meal): average_time(times[meal], reference) for meal, reference in REFERENCE_MINUTES.items()}
    return {meal: time for meal, time in averages.items() if time}
