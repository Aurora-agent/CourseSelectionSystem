from decimal import Decimal

from django.db import transaction
from django.db.models.deletion import RestrictedError
from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient

from apps.common.errors import _find_pg_error, _pg_message
from apps.enrollment.models import Enrollment
from apps.grades.models import Grade, GradeItem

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


class GradeApiTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher1, self.teacher1_account = make_teacher(self.department)
        self.teacher2, self.teacher2_account = make_teacher(
            self.department, no="T002", name="王芳", title="讲师"
        )
        self.student1, self.student1_account = make_student(self.major)
        self.student2, _ = make_student(self.major, no="2024002", name="李四")
        self.student3, _ = make_student(self.major, no="2024003", name="王五")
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
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        self.class2 = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher2,
            schedules=[(4, 7, 8, 1, 16, self.room2)],
            grade_items=[("平时", "40", 1), ("期末", "60", 2)],
        )
        select(self.student1, self.class1)
        select(self.student2, self.class1)
        self.item1 = self.class1.grade_items.get(name="平时")
        self.item2 = self.class1.grade_items.get(name="期末")
        self.other_item = self.class2.grade_items.get(name="平时")

        self.client = APIClient()
        self.client.force_authenticate(self.teacher1_account)

    def _put_grades(self, grades):
        return self.client.put(
            f"/api/teacher/classes/{self.class1.id}/grades",
            {"grades": grades},
            format="json",
        )

    def test_get_grade_items(self):
        response = self.client.get(
            f"/api/teacher/classes/{self.class1.id}/grade-items"
        )
        self.assertEqual(response.status_code, 200)
        items = response.json()["items"]
        self.assertEqual([item["name"] for item in items], ["平时", "期末"])
        self.assertEqual(sum(item["weight"] for item in items), 100)

    def test_put_grade_items_valid(self):
        response = self.client.put(
            f"/api/teacher/classes/{self.class1.id}/grade-items",
            {
                "items": [
                    {"name": "作业", "weight": 20, "sort_order": 1},
                    {"name": "期中", "weight": 30, "sort_order": 2},
                    {"name": "期末", "weight": 50, "sort_order": 3},
                ]
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.class1.grade_items.count(), 3)
        self.assertEqual(
            sum(item.weight for item in self.class1.grade_items.all()),
            Decimal("100"),
        )

    def test_weight_sum_invalid(self):
        response = self.client.put(
            f"/api/teacher/classes/{self.class1.id}/grade-items",
            {"items": [{"name": "平时", "weight": 40}, {"name": "期末", "weight": 50}]},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "WEIGHT_SUM_INVALID")

    def test_grade_item_duplicate_name(self):
        response = self.client.put(
            f"/api/teacher/classes/{self.class1.id}/grade-items",
            {"items": [{"name": "平时", "weight": 50}, {"name": "平时", "weight": 50}]},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "VALIDATION_ERROR")

    def test_reconfigure_after_grades(self):
        self._put_grades([{"student_id": self.student1.id, "grade_item_id": self.item1.id, "score": 80}])
        response = self.client.put(
            f"/api/teacher/classes/{self.class1.id}/grade-items",
            {"items": [{"name": "期末", "weight": 100}]},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "VALIDATION_ERROR")

    def test_put_grades_and_total(self):
        response = self._put_grades(
            [
                {
                    "student_id": self.student1.id,
                    "grade_item_id": self.item1.id,
                    "score": 85,
                },
                {
                    "student_id": self.student1.id,
                    "grade_item_id": self.item2.id,
                    "score": 78,
                },
            ]
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["updated"], 2)
        student_row = next(
            row
            for row in response.json()["students"]
            if row["student_id"] == self.student1.id
        )
        self.assertEqual(student_row["total_score"], 80.1)
        self.assertTrue(student_row["is_pass"])

    def test_score_out_of_range(self):
        response = self._put_grades(
            [
                {
                    "student_id": self.student1.id,
                    "grade_item_id": self.item1.id,
                    "score": 101,
                }
            ]
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "SCORE_OUT_OF_RANGE")

    def test_grade_item_mismatch(self):
        response = self._put_grades(
            [
                {
                    "student_id": self.student1.id,
                    "grade_item_id": self.other_item.id,
                    "score": 80,
                }
            ]
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "GRADE_ITEM_MISMATCH")

    def test_student_not_enrolled(self):
        response = self._put_grades(
            [
                {
                    "student_id": self.student3.id,
                    "grade_item_id": self.item1.id,
                    "score": 80,
                }
            ]
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["code"], "VALIDATION_ERROR")

    def test_grade_matrix(self):
        Grade.objects.create(
            enrollment=Enrollment.objects.get(
                student=self.student1, teaching_class=self.class1
            ),
            grade_item=self.item1,
            score=Decimal("85"),
        )
        response = self.client.get(
            f"/api/teacher/classes/{self.class1.id}/grades"
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data["grade_items"]), 2)
        row = next(
            item
            for item in data["students"]
            if item["student_id"] == self.student1.id
        )
        self.assertEqual(row["scores"][str(self.item1.id)], 85.0)
        self.assertIsNone(row["scores"][str(self.item2.id)])
        self.assertIsNone(row["total_score"])

    def test_class_stats(self):
        enroll1 = Enrollment.objects.get(
            student=self.student1, teaching_class=self.class1
        )
        enroll2 = Enrollment.objects.get(
            student=self.student2, teaching_class=self.class1
        )
        for enrollment, score in [(enroll1, "90"), (enroll2, "50")]:
            Grade.objects.create(
                enrollment=enrollment, grade_item=self.item1, score=Decimal(score)
            )
            Grade.objects.create(
                enrollment=enrollment, grade_item=self.item2, score=Decimal(score)
            )
        response = self.client.get(
            f"/api/teacher/classes/{self.class1.id}/stats"
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["selected_count"], 2)
        self.assertEqual(data["graded_count"], 2)
        self.assertEqual(data["average_score"], 70.0)
        self.assertEqual(data["pass_rate"], 0.5)
        self.assertEqual(
            {row["range"]: row["count"] for row in data["distribution"]},
            {"90-100": 1, "80-89": 0, "70-79": 0, "60-69": 0, "0-59": 1},
        )
        self.assertEqual(len(data["ranks"]), 2)
        self.assertEqual(data["ranks"][0]["student_id"], self.student1.id)

    def test_student_grades_partial(self):
        Grade.objects.create(
            enrollment=Enrollment.objects.get(
                student=self.student1, teaching_class=self.class1
            ),
            grade_item=self.item1,
            score=Decimal("85"),
        )
        client = APIClient()
        client.force_authenticate(self.student1_account)
        response = client.get("/api/student/grades")
        self.assertEqual(response.status_code, 200)
        groups = response.json()
        self.assertEqual(len(groups), 1)
        row = groups[0]["enrollments"][0]
        self.assertFalse(row["graded"])
        self.assertIsNone(row["total_score"])
        self.assertIsNone(row["is_pass"])

    def test_teacher_cannot_access_other_class(self):
        response = self.client.get(
            f"/api/teacher/classes/{self.class2.id}/grades"
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

    def test_student_cannot_access_teacher_api(self):
        client = APIClient()
        client.force_authenticate(self.student1_account)
        response = client.get(
            f"/api/teacher/classes/{self.class1.id}/grades"
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

    def test_direct_grade_item_mismatch(self):
        enrollment = Enrollment.objects.get(
            student=self.student1, teaching_class=self.class1
        )
        with self.assertRaises(Exception) as ctx:
            with transaction.atomic():
                Grade.objects.create(
                    enrollment=enrollment,
                    grade_item=self.other_item,
                    score=Decimal("80"),
                )
        pg_error = _find_pg_error(ctx.exception)
        self.assertTrue(
            _pg_message(pg_error).startswith("GRADE_ITEM_MISMATCH|")
        )

    def test_delete_grade_item_with_grades_protected(self):
        Grade.objects.create(
            enrollment=Enrollment.objects.get(
                student=self.student1, teaching_class=self.class1
            ),
            grade_item=self.item1,
            score=Decimal("80"),
        )
        with self.assertRaises(RestrictedError):
            self.item1.delete()


class WeightTriggerTests(TransactionTestCase):
    def setUp(self):
        department = make_department()
        major = make_major(department)
        teacher, _ = make_teacher(department)
        self.semester = make_semester()
        room = make_classroom()
        course = make_course(department)
        self.teaching_class = make_class(
            code="2026F-CS101-01",
            course=course,
            semester=self.semester,
            teacher=teacher,
            schedules=[(1, 1, 2, 1, 16, room)],
        )

    def test_weight_sum_checked_at_commit(self):
        with self.assertRaises(Exception) as ctx:
            with transaction.atomic():
                GradeItem.objects.create(
                    teaching_class=self.teaching_class,
                    name="期末",
                    weight=Decimal("50"),
                    sort_order=1,
                )
        pg_error = _find_pg_error(ctx.exception)
        self.assertTrue(
            _pg_message(pg_error).startswith("WEIGHT_SUM_INVALID|")
        )
