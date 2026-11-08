from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import Account

from .helpers import (
    make_class,
    make_classroom,
    make_course,
    make_department,
    make_major,
    make_semester,
    make_student,
    make_teacher,
    select,
)


class StudentViewTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher, _ = make_teacher(self.department)
        self.student, self.account = make_student(self.major)
        self.semester = make_semester()
        self.room1 = make_classroom()
        self.room2 = make_classroom(room_no="401")
        self.course1 = make_course(self.department)
        self.course2 = make_course(
            self.department, code="CS102", name="数据结构", credits="3.5"
        )
        self.class1 = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher,
            schedules=[(1, 1, 2, 1, 8, self.room1)],
        )
        self.class2 = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher,
            capacity=1,
            schedules=[(3, 5, 6, 9, 16, self.room2)],
        )
        self.client = APIClient()
        self.client.force_authenticate(self.account)

    def test_list_filters(self):
        response = self.client.get("/api/student/classes?keyword=数据库")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)
        self.assertEqual(response.json()["results"][0]["class_code"], "2026F-CS101-01")
        self.assertEqual(response.json()["results"][0]["section_no"], "01")

        response = self.client.get(
            f"/api/student/classes?department_id={self.department.id}"
        )
        self.assertEqual(response.json()["count"], 2)

        response = self.client.get("/api/student/classes?weekday=1&period=2")
        self.assertEqual(response.json()["count"], 1)

        response = self.client.get("/api/student/classes?weekday=3&period=6")
        self.assertEqual(response.json()["count"], 1)

    def test_only_available(self):
        select(self.student, self.class2)
        response = self.client.get("/api/student/classes?only_available=true")
        codes = [row["class_code"] for row in response.json()["results"]]
        self.assertNotIn("2026F-CS102-01", codes)
        self.assertIn("2026F-CS101-01", codes)

    def test_detail_and_hidden_draft(self):
        response = self.client.get(f"/api/student/classes/{self.class1.id}")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["course"]["code"], "CS101")
        self.assertIn("description", data)

        draft = make_class(
            code="2026F-CS101-02",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher,
            schedules=[(2, 3, 4, 1, 16, self.room2)],
            status="draft",
        )
        response = self.client.get(f"/api/student/classes/{draft.id}")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["code"], "NOT_FOUND")

    def test_timetable_week_filter(self):
        select(self.student, self.class1)
        select(self.student, self.class2)

        week_3 = self.client.get("/api/student/timetable?week=3")
        self.assertEqual(week_3.status_code, 200)
        self.assertEqual(len(week_3.json()["slots"]), 1)
        self.assertEqual(week_3.json()["slots"][0]["course_code"], "CS101")

        week_10 = self.client.get("/api/student/timetable?week=10")
        self.assertEqual(len(week_10.json()["slots"]), 1)
        self.assertEqual(week_10.json()["slots"][0]["course_code"], "CS102")

        invalid = self.client.get("/api/student/timetable?week=21")
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(invalid.json()["code"], "VALIDATION_ERROR")

    def test_teacher_sees_only_own_classes(self):
        other_teacher, other_account = make_teacher(
            self.department, no="T002", name="王芳"
        )
        client = APIClient()
        client.force_authenticate(other_account)
        response = client.get("/api/teacher/classes")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 0)

        response = client.get(f"/api/teacher/classes/{self.class1.id}")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")


class AdminViewTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher, _ = make_teacher(self.department)
        self.student, _ = make_student(self.major)
        self.semester = make_semester()
        room = make_classroom()
        course = make_course(self.department)
        self.teaching_class = make_class(
            code="2026F-CS101-01",
            course=course,
            semester=self.semester,
            teacher=self.teacher,
            schedules=[(1, 1, 2, 1, 16, room)],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        select(self.student, self.teaching_class)
        self.admin = Account.objects.create_superuser(
            username="admin", password="admin123456", role="admin"
        )
        self.client.force_login(self.admin)

    def test_admin_index_and_stats_pages(self):
        index = self.client.get("/admin/")
        self.assertEqual(index.status_code, 200)
        self.assertContains(index, "统计报表")

        stats = self.client.get("/admin/stats/")
        self.assertEqual(stats.status_code, 200)
        self.assertContains(stats, "全局统计")
        self.assertContains(stats, "2026F-CS101-01")

        top = self.client.get("/admin/top-averages/")
        self.assertEqual(top.status_code, 200)
        self.assertContains(top, "平均分前 10")

    def test_enrollment_admin_is_read_only(self):
        response = self.client.get("/admin/enrollment/enrollment/")
        self.assertEqual(response.status_code, 200)
        add = self.client.get("/admin/enrollment/enrollment/add/")
        self.assertEqual(add.status_code, 403)

    def test_teaching_class_change_page(self):
        response = self.client.get(
            f"/admin/teaching/teachingclass/{self.teaching_class.id}/change/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "2026F-CS101-01")
