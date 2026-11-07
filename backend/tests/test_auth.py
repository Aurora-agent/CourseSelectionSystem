from django.test import TestCase
from rest_framework.test import APIClient

from .helpers import (
    make_department,
    make_major,
    make_semester,
    make_student,
    make_teacher,
)


class AuthTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher, self.teacher_account = make_teacher(self.department)
        self.student, self.student_account = make_student(self.major)
        self.semester = make_semester()
        self.client = APIClient()

    def test_login_success(self):
        response = self.client.post(
            "/api/auth/login",
            {"username": "2024001", "password": "student123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access", data)
        self.assertIn("refresh", data)
        self.assertEqual(data["user"]["role"], "student")
        self.assertEqual(data["user"]["display_name"], "张三")
        self.assertEqual(data["user"]["student_id"], self.student.id)

    def test_login_wrong_password(self):
        response = self.client.post(
            "/api/auth/login",
            {"username": "2024001", "password": "bad-password"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["code"], "INVALID_CREDENTIALS")

    def test_login_inactive_account(self):
        self.student_account.is_active = False
        self.student_account.save(update_fields=["is_active"])
        response = self.client.post(
            "/api/auth/login",
            {"username": "2024001", "password": "student123"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "ACCOUNT_INACTIVE")

    def test_login_inactive_student(self):
        self.student.is_active = False
        self.student.save(update_fields=["is_active"])
        response = self.client.post(
            "/api/auth/login",
            {"username": "2024001", "password": "student123"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "ACCOUNT_INACTIVE")

    def test_me_and_profile(self):
        self.client.force_authenticate(self.student_account)
        response = self.client.get("/api/auth/me")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["role"], "student")
        self.assertEqual(data["profile"]["major_name"], "软件工程")
        self.assertEqual(data["profile"]["department_name"], "计算机学院")

        profile = self.client.get("/api/student/profile")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.json()["student_no"], "2024001")

    def test_teacher_profile(self):
        self.client.force_authenticate(self.teacher_account)
        response = self.client.get("/api/teacher/profile")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["teacher_no"], "T001")
        self.assertEqual(response.json()["department_name"], "计算机学院")

    def test_role_permission_denied(self):
        self.client.force_authenticate(self.student_account)
        response = self.client.get("/api/teacher/classes")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

        self.client.force_authenticate(self.teacher_account)
        response = self.client.get("/api/student/classes")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

    def test_refresh_token(self):
        login = self.client.post(
            "/api/auth/login",
            {"username": "2024001", "password": "student123"},
            format="json",
        ).json()
        response = self.client.post(
            "/api/auth/refresh", {"refresh": login["refresh"]}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())
