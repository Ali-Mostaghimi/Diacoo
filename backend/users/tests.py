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


class AccountSecurityTests(APITestCase):
    def register(self, username, password):
        return self.client.post(
            '/api/auth/register/', {'username': username, 'password': password}, format='json',
        )

    def test_rejects_weak_passwords(self):
        for weak in ('12345678', 'password', 'carol123'):
            response = self.register('carol', weak)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, weak)
            self.assertIn('password', response.json())
        self.assertFalse(User.objects.filter(username='carol').exists())

    def test_login_is_throttled(self):
        User.objects.create_user('dave', password='dave-strong-pass')
        codes = [
            self.client.post('/api/auth/token/', {'username': 'dave', 'password': 'wrong-guess'}, format='json').status_code
            for _ in range(11)
        ]
        self.assertEqual(codes[:10], [status.HTTP_401_UNAUTHORIZED] * 10)
        self.assertEqual(codes[10], status.HTTP_429_TOO_MANY_REQUESTS)

    def test_logout_revokes_refresh_token(self):
        User.objects.create_user('erin', password='erin-strong-pass')
        tokens = self.client.post(
            '/api/auth/token/', {'username': 'erin', 'password': 'erin-strong-pass'}, format='json',
        ).json()

        response = self.client.post('/api/auth/logout/', {'refresh': tokens['refresh']}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        response = self.client.post('/api/auth/token/refresh/', {'refresh': tokens['refresh']}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_token_is_rotated(self):
        User.objects.create_user('fred', password='fred-strong-pass')
        first = self.client.post(
            '/api/auth/token/', {'username': 'fred', 'password': 'fred-strong-pass'}, format='json',
        ).json()['refresh']
        second = self.client.post('/api/auth/token/refresh/', {'refresh': first}, format='json').json()['refresh']
        self.assertNotEqual(first, second)
        reused = self.client.post('/api/auth/token/refresh/', {'refresh': first}, format='json')
        self.assertEqual(reused.status_code, status.HTTP_401_UNAUTHORIZED)
