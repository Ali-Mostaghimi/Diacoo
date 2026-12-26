from datetime import time, timedelta

from django.contrib.auth.models import User
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from .meal_times import average_time
from .models import Meal

LUNCH = 13 * 60
DINNER = 20 * 60


class AverageTimeTests(SimpleTestCase):
    def test_averages_the_times(self):
        self.assertEqual(average_time([time(13, 30), time(14, 0), time(14, 30)], LUNCH), '14:00')

    def test_needs_enough_meals(self):
        self.assertIsNone(average_time([], LUNCH))
        self.assertIsNone(average_time([time(14), time(14)], LUNCH))

    def test_ignores_a_meal_logged_hours_late(self):
        self.assertEqual(average_time([time(14), time(14, 10), time(14, 20), time(22)], LUNCH), '14:10')

    def test_averages_across_midnight(self):
        self.assertEqual(average_time([time(23, 50), time(0, 10), time(0, 0)], DINNER), '00:00')

    def test_gives_up_when_the_times_have_nothing_in_common(self):
        self.assertIsNone(average_time([time(9), time(13), time(17)], LUNCH))


class UsualMealTimesTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('alice', password='alice-password')
        self.client.force_authenticate(self.user)

    def log(self, meal, at, days_ago, user=None):
        day = timezone.localdate() - timedelta(days=days_ago)
        Meal.objects.create(user=user or self.user, date=day, time=at, meal=meal, carbs=3)

    def test_the_account_and_profile_include_the_usual_times(self):
        bob = User.objects.create_user('bob', password='bob-password')
        for day in range(3):
            self.log('lunch', time(14, 10), day)
            self.log('snack', time(17), day)
            self.log('lunch', time(12), day, user=bob)
            self.log('dinner', time(21), day + 14)
        self.log('breakfast', time(9), 0)

        expected = {'lunch': '14:10'}
        self.assertEqual(self.client.get('/api/auth/me/').json()['profile']['usual_meal_times'], expected)
        saved = self.client.patch(
            '/api/users/profile/', {'language': 'en', 'usual_meal_times': {'lunch': '01:00'}}, format='json',
        )
        self.assertEqual(saved.json()['usual_meal_times'], expected)
