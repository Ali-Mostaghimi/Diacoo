from datetime import date, time

from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Activity, GlucoseReading, InsulinDose, SleepEntry, StressEntry


class UserDataIsolationTests(APITestCase):
    """Every tracking endpoint must only expose the requesting user's data."""

    def setUp(self):
        self.alice = User.objects.create_user('alice', password='alice-password')
        self.bob = User.objects.create_user('bob', password='bob-password')
        today = date.today()
        self.alice_reading = GlucoseReading.objects.create(
            user=self.alice, date=today, time=time(8), value=110, tag='after_breakfast',
        )
        self.bob_reading = GlucoseReading.objects.create(
            user=self.bob, date=today, time=time(8), value=220, tag='after_breakfast',
        )
        self.bob_dose = InsulinDose.objects.create(
            user=self.bob, date=today, time=time(8), type='novorapid', amount=6,
        )
        Activity.objects.create(user=self.bob, date=today, time=time(18), duration_minutes=30, intensity='low')
        StressEntry.objects.create(user=self.bob, date=today, time=time(9), period='morning', mood='calm_energetic')
        SleepEntry.objects.create(user=self.bob, date=today, quality=3)

    def test_requires_authentication(self):
        response = self.client.get('/api/tracking/glucose-readings/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_lists_only_own_entries(self):
        self.client.force_authenticate(self.alice)
        for endpoint in (
            'glucose-readings', 'insulin-doses', 'activities', 'stress-entries', 'sleep-entries',
        ):
            response = self.client.get(f'/api/tracking/{endpoint}/')
            self.assertEqual(response.status_code, status.HTTP_200_OK, endpoint)
            owners = {item['user'] for item in response.json()}
            self.assertLessEqual(owners, {self.alice.id}, endpoint)

        response = self.client.get('/api/tracking/glucose-readings/')
        self.assertEqual([item['id'] for item in response.json()], [self.alice_reading.id])

    def test_cannot_read_update_or_delete_other_users_entry(self):
        self.client.force_authenticate(self.alice)
        url = f'/api/tracking/glucose-readings/{self.bob_reading.id}/'

        self.assertEqual(self.client.get(url).status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.patch(url, {'value': 90}).status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.delete(url).status_code, status.HTTP_404_NOT_FOUND)

        self.bob_reading.refresh_from_db()
        self.assertEqual(self.bob_reading.value, 220)

    def test_create_assigns_requesting_user(self):
        self.client.force_authenticate(self.alice)
        response = self.client.post(
            '/api/tracking/insulin-doses/',
            {'type': 'lantus', 'amount': '14', 'user': self.bob.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(InsulinDose.objects.get(id=response.json()['id']).user, self.alice)

    def test_owner_can_update_and_delete(self):
        self.client.force_authenticate(self.alice)
        url = f'/api/tracking/glucose-readings/{self.alice_reading.id}/'

        response = self.client.patch(url, {'value': 125}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['value'], 125)

        self.assertEqual(self.client.delete(url).status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(GlucoseReading.objects.filter(id=self.alice_reading.id).exists())

    def test_date_range_filter(self):
        self.client.force_authenticate(self.alice)
        GlucoseReading.objects.create(
            user=self.alice, date=date(2020, 1, 1), time=time(7), value=100, tag='fasting', sleep_quality=3,
        )
        response = self.client.get('/api/tracking/glucose-readings/', {'date_from': date.today().isoformat()})
        self.assertEqual([item['id'] for item in response.json()], [self.alice_reading.id])
