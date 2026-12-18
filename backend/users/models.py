from django.contrib.auth.models import User
from django.db import models


class UserProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    wake_time = models.TimeField(blank=True, null=True)
    sleep_time = models.TimeField(blank=True, null=True)
    breakfast_time = models.TimeField(blank=True, null=True)
    lunch_time = models.TimeField(blank=True, null=True)
    dinner_time = models.TimeField(blank=True, null=True)
    lantus_time = models.TimeField(blank=True, null=True)
    morning_stress_time = models.TimeField(blank=True, null=True)
    evening_stress_time = models.TimeField(blank=True, null=True)
    lantus_dose = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)
    novorapid_breakfast_dose = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)
    novorapid_lunch_dose = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)
    novorapid_dinner_dose = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)
    class Language(models.TextChoices):
        PERSIAN = 'fa', 'فارسی'
        ENGLISH = 'en', 'English'

    timezone = models.CharField(max_length=64, default='Asia/Tehran')
    language = models.CharField(max_length=8, choices=Language.choices, default=Language.PERSIAN)
    onboarding_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'User profile'
        verbose_name_plural = 'User profiles'

    def __str__(self):
        return f'{self.user.username} profile'
