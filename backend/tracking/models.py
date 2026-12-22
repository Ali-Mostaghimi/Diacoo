from datetime import datetime

from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


def local_time_now():
    current_time = timezone.localtime().time()
    return current_time.replace(second=0, microsecond=0)


class TimestampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class UserTimedEntry(TimestampedModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='%(class)ss')
    date = models.DateField(default=timezone.localdate, db_index=True)
    time = models.TimeField(default=local_time_now)
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)
    # Chosen by the app. Sending an entry again with the same id does not add a copy.
    client_id = models.UUIDField(blank=True, null=True, editable=False)

    class Meta:
        abstract = True
        ordering = ('-date', '-time', '-created_at')
        constraints = [
            models.UniqueConstraint(fields=('user', 'client_id'), name='unique_%(class)s_client_id'),
        ]

    def save(self, *args, **kwargs):
        combined = datetime.combine(self.date, self.time)
        self.timestamp = timezone.make_aware(combined, timezone.get_current_timezone())
        super().save(*args, **kwargs)


class GlucoseReading(UserTimedEntry):
    class Tag(models.TextChoices):
        FASTING = 'fasting', 'Fasting'
        AFTER_BREAKFAST = 'after_breakfast', 'After breakfast'
        BEFORE_LUNCH = 'before_lunch', 'Before lunch'
        AFTER_LUNCH = 'after_lunch', 'After lunch'
        BEFORE_DINNER = 'before_dinner', 'Before dinner'
        AFTER_DINNER = 'after_dinner', 'After dinner'
        BEDTIME = 'bedtime', 'Bedtime'

    value = models.PositiveIntegerField()
    tag = models.CharField(max_length=32, choices=Tag.choices)
    sleep_quality = models.PositiveSmallIntegerField(
        blank=True,
        null=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )

    def __str__(self):
        return f'{self.user.username} {self.tag} glucose {self.value}'


class Meal(UserTimedEntry):
    class MealType(models.TextChoices):
        BREAKFAST = 'breakfast', 'Breakfast'
        LUNCH = 'lunch', 'Lunch'
        DINNER = 'dinner', 'Dinner'
        SNACK = 'snack', 'Snack'

    meal = models.CharField(max_length=16, choices=MealType.choices)
    carbs = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text='Carb intensity from 1 to 5.',
    )
    # Meals logged from a reminder's notification have no photo; one can be added later.
    image = models.ImageField(upload_to='meals/%Y/%m/%d/', blank=True)

    def __str__(self):
        return f'{self.user.username} {self.meal} meal'


class InsulinDose(UserTimedEntry):
    class InsulinType(models.TextChoices):
        NOVORAPID = 'novorapid', 'Novorapid'
        LANTUS = 'lantus', 'Lantus'

    type = models.CharField(max_length=16, choices=InsulinType.choices)
    amount = models.DecimalField(max_digits=5, decimal_places=1)

    def __str__(self):
        return f'{self.user.username} {self.type} insulin'


class Activity(UserTimedEntry):
    class Intensity(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'

    duration_minutes = models.PositiveSmallIntegerField()
    intensity = models.CharField(max_length=16, choices=Intensity.choices)

    def __str__(self):
        return f'{self.user.username} activity {self.duration_minutes}m'


class SleepEntry(TimestampedModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sleep_entries')
    date = models.DateField(default=timezone.localdate, db_index=True)
    sleep_time = models.TimeField(blank=True, null=True)
    wake_time = models.TimeField(blank=True, null=True)
    quality = models.PositiveSmallIntegerField(
        blank=True,
        null=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )

    class Meta:
        ordering = ('-date', '-created_at')
        unique_together = ('user', 'date')

    def __str__(self):
        return f'{self.user.username} sleep {self.date}'


class StressEntry(UserTimedEntry):
    class Period(models.TextChoices):
        MORNING = 'morning', 'Morning'
        EVENING = 'evening', 'Evening'

    class Mood(models.TextChoices):
        CALM = 'calm_energetic', 'آرام و باانرژی'
        TIRED = 'tired_unmotivated', 'خسته و بی‌انگیزه'
        ANXIOUS = 'anxious_worried', 'مضطرب و نگران'
        ANGRY = 'angry_upset', 'عصبانی و برآشفته'
        AFRAID = 'afraid_panicked', 'ترسیده و وحشت‌زده'

    period = models.CharField(max_length=16, choices=Period.choices)
    mood = models.CharField(max_length=32, choices=Mood.choices)

    def __str__(self):
        return f'{self.user.username} stress {self.period}'
