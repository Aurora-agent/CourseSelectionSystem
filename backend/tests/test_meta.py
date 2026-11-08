from django.test import TestCase
from rest_framework.test import APIClient

from apps.academics.models import Period

from .helpers import make_department, make_major, make_semester, make_student


class MetaViewTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.student, self.account = make_student(self.major)
        self.semester = make_semester()
        Period.objects.create(period_no=1, start_time="08:00", end_time="08:45")

    def test_meta_requires_login(self):
        response = APIClient().get("/api/meta")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["code"], "TOKEN_INVALID")

    def test_meta_payload(self):
        client = APIClient()
        client.force_authenticate(self.account)
        response = client.get("/api/meta")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["departments"][0]["name"], "计算机学院")
        self.assertEqual(data["semesters"][0]["id"], self.semester.id)
        self.assertTrue(data["semesters"][0]["is_current"])
        self.assertIn("select_start", data["semesters"][0])
        self.assertIn("select_end", data["semesters"][0])
        self.assertIn("drop_deadline", data["semesters"][0])
        self.assertEqual(data["periods"][0]["period_no"], 1)
        self.assertEqual(data["periods"][0]["start_time"], "08:00")
