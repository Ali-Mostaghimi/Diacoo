from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase


class AuthAndProfileTests(APITestCase):
    def test_register_login_and_profile_are_per_user(self):
        for username in ('alice', 'bob'):
            response = self.client.post(
                '/api/auth/register/',
                {'username': username, 'password': f'{username}-password', 'first_name': username.title()},
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)
            self.assertNotIn('password', response.json())

        token = self.client.post(
            '/api/auth/token/', {'username': 'alice', 'password': 'alice-password'}, format='json',
        ).json()['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        me = self.client.get('/api/auth/me/').json()
        self.assertEqual(me['username'], 'alice')
        self.assertFalse(me['profile']['onboarding_completed'])

        response = self.client.patch(
            '/api/users/profile/',
            {'language': 'en', 'wake_time': '06:30', 'onboarding_completed': True},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        alice = User.objects.get(username='alice')
        bob = User.objects.get(username='bob')
        self.assertEqual(alice.profile.language, 'en')
        self.assertTrue(alice.profile.onboarding_completed)
        self.assertEqual(bob.profile.language, 'fa')
        self.assertFalse(bob.profile.onboarding_completed)

    def test_rejects_wrong_password(self):
        User.objects.create_user('alice', password='alice-password')
        response = self.client.post(
            '/api/auth/token/', {'username': 'alice', 'password': 'wrong-password'}, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_rejects_invalid_language(self):
        user = User.objects.create_user('alice', password='alice-password')
        self.client.force_authenticate(user)
        response = self.client.patch('/api/users/profile/', {'language': 'de'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
