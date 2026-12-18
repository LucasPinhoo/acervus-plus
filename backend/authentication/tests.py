from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

class AuthenticationTests(APITestCase):
    def setUp(self):
        self.register_url = reverse('register')
        self.login_url = reverse('login')
        self.profile_url = reverse('profile')
        self.deactivate_url = reverse('deactivate')
        self.user_data = {
            'username': 'testeuser',
            'email': 'teste@exemplo.com',
            'password': 'Password123!',
            'matricula': '2026001'
        }

    def test_weak_password_rejected(self):
        weak_data = {
            'username': 'fraco',
            'email': 'fraco@exemplo.com',
            'password': '123'
        }
        res = self.client.post(self.register_url, weak_data, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_and_login(self):
        res = self.client.post(self.register_url, self.user_data, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        login_res = self.client.post(self.login_url, {
            'username': 'testeuser',
            'password': 'Password123!'
        }, format='json')
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', login_res.data)

        email_login_res = self.client.post(self.login_url, {
            'username': 'teste@exemplo.com',
            'password': 'Password123!'
        }, format='json')
        self.assertEqual(email_login_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', email_login_res.data)

    def test_profile_requires_authentication(self):
        res = self.client.get(self.profile_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_deactivate_account_blocks_login(self):
        self.client.post(self.register_url, self.user_data, format='json')
        login_res = self.client.post(self.login_url, {
            'username': 'testeuser',
            'password': 'Password123!'
        }, format='json')
        token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        deact_res = self.client.post(self.deactivate_url)
        self.assertEqual(deact_res.status_code, status.HTTP_200_OK)

        self.client.credentials()
        relogin_res = self.client.post(self.login_url, {
            'username': 'testeuser',
            'password': 'Password123!'
        }, format='json')
        self.assertEqual(relogin_res.status_code, status.HTTP_401_UNAUTHORIZED)
