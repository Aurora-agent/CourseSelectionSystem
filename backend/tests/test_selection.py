import threading
from decimal import Decimal

from django.db import close_old_connections, connection, transaction
from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient

from apps.common.errors import _find_pg_error, _pg_message
from apps.enrollment.models import Enrollment
from apps.grades.models import Grade

from .helpers import (
    drop,
    get_enrollment,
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


class SelectionApiTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher1, self.teacher1_account = make_teacher(self.department)
        self.teacher2, _ = make_teacher(
            self.department, no="T002", name="王芳", title="讲师"
        )
        self.student1, self.account1 = make_student(self.major)
        self.student2, self.account2 = make_student(
            self.major, no="2024002", name="李四"
        )
        self.semester = make_semester()
        self.room1 = make_classroom()
        self.room2 = make_classroom(room_no="401")

        self.course101 = make_course(self.department)
        self.course102 = make_course(
            self.department, code="CS102", name="数据结构", credits="3.5"
        )
        self.course103 = make_course(
            self.department, code="CS103", name="操作系统"
        )

        self.cs101_01 = make_class(
            code="2026F-CS101-01",
            course=self.course101,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        self.cs101_02 = make_class(
            code="2026F-CS101-02",
            course=self.course101,
            semester=self.semester,
            teacher=self.teacher2,
            schedules=[(4, 7, 8, 1, 16, self.room2)],
        )
        self.cs102_01 = make_class(
            code="2026F-CS102-01",
            course=self.course102,
            semester=self.semester,
            teacher=self.teacher2,
            schedules=[(1, 1, 2, 1, 16, self.room2)],
        )
        self.full_class = make_class(
            code="2026F-CS103-01",
            course=self.course103,
            semester=self.semester,
            teacher=self.teacher2,
            capacity=1,
            schedules=[(2, 3, 4, 1, 16, self.room1)],
        )
        self.client = APIClient()
        self.client.force_authenticate(self.account1)

    def _select(self, teaching_class):
        return self.client.post(f"/api/student/classes/{teaching_class.id}/select")

    def test_select_success(self):
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["teaching_class_id"], self.cs101_01.id)
        enrollment = Enrollment.objects.get(pk=data["enrollment_id"])
        self.assertEqual(enrollment.status, "selected")
        self.assertEqual(enrollment.type, "normal")

    def test_duplicate_class(self):
        select(self.student1, self.cs101_01)
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "DUPLICATE_CLASS")

    def test_same_course_selected(self):
        select(self.student1, self.cs101_01)
        response = self._select(self.cs101_02)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "SAME_COURSE_SELECTED")

    def test_time_conflict(self):
        select(self.student1, self.cs101_01)
        response = self._select(self.cs102_01)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "TIME_CONFLICT")

    def test_class_full(self):
        select(self.student2, self.full_class)
        response = self._select(self.full_class)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "CLASS_FULL")

    def test_select_window_closed(self):
        self.semester.select_end = self.semester.select_start
        self.semester.save(update_fields=["select_end", "updated_at"])
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "SELECT_WINDOW_CLOSED")

    def test_class_not_open(self):
        draft = make_class(
            code="2026F-CS101-03",
            course=self.course101,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(2, 5, 6, 1, 16, self.room2)],
            status="draft",
        )
        response = self._select(draft)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "CLASS_NOT_OPEN")

    def test_inactive_student(self):
        self.account1.is_active = False
        self.account1.save(update_fields=["is_active"])
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "STUDENT_INACTIVE")

    def test_already_passed(self):
        past = make_semester(
            academic_year="2025-2026",
            term=2,
            current=False,
            select_open=False,
        )
        past_class = make_class(
            code="2026S-CS101-01",
            course=self.course101,
            semester=past,
            teacher=self.teacher1,
            schedules=[(2, 1, 2, 1, 16, self.room1)],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        enrollment = Enrollment.objects.create(
            student=self.student1,
            teaching_class=past_class,
            status="selected",
            type="normal",
        )
        for item, score in zip(past_class.grade_items.all(), ["80", "80"]):
            Grade.objects.create(
                enrollment=enrollment, grade_item=item, score=Decimal(score)
            )
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "ALREADY_PASSED")

    def test_retake_marks_type(self):
        past = make_semester(
            academic_year="2025-2026",
            term=2,
            current=False,
            select_open=False,
        )
        past_class = make_class(
            code="2026S-CS101-01",
            course=self.course101,
            semester=past,
            teacher=self.teacher1,
            schedules=[(2, 1, 2, 1, 16, self.room1)],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        enrollment = Enrollment.objects.create(
            student=self.student1,
            teaching_class=past_class,
            status="selected",
            type="normal",
        )
        for item, score in zip(past_class.grade_items.all(), ["50", "50"]):
            Grade.objects.create(
                enrollment=enrollment, grade_item=item, score=Decimal(score)
            )
        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 201)
        new_enrollment = Enrollment.objects.get(pk=response.json()["enrollment_id"])
        self.assertEqual(new_enrollment.type, "retake")

    def test_drop_and_reselect(self):
        select(self.student1, self.cs101_01)
        response = self.client.post(
            f"/api/student/classes/{self.cs101_01.id}/drop"
        )
        self.assertEqual(response.status_code, 200)
        dropped = get_enrollment(self.student1, self.cs101_01, status="dropped")
        self.assertIsNotNone(dropped.dropped_at)

        response = self._select(self.cs101_01)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Enrollment.objects.filter(
                student=self.student1, teaching_class=self.cs101_01
            ).count(),
            2,
        )

    def test_drop_window_closed(self):
        select(self.student1, self.cs101_01)
        self.semester.drop_deadline = self.semester.select_start
        self.semester.save(update_fields=["drop_deadline", "updated_at"])
        response = self.client.post(
            f"/api/student/classes/{self.cs101_01.id}/drop"
        )
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()["code"], "DROP_WINDOW_CLOSED")

    def test_not_enrolled(self):
        response = self.client.post(
            f"/api/student/classes/{self.cs101_01.id}/drop"
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["code"], "NOT_ENROLLED")

    def _assert_db_error(self, code, func):
        with self.assertRaises(Exception) as ctx:
            with transaction.atomic():
                func()
        pg_error = _find_pg_error(ctx.exception)
        message = _pg_message(pg_error) if pg_error else str(ctx.exception)
        self.assertTrue(message.startswith(code + "|"), message)

    def test_direct_capacity_trigger(self):
        select(self.student2, self.full_class)
        self._assert_db_error(
            "CLASS_FULL",
            lambda: Enrollment.objects.create(
                student=self.student1,
                teaching_class=self.full_class,
                status="selected",
            ),
        )

    def test_direct_same_course_trigger(self):
        select(self.student1, self.cs101_01)
        self._assert_db_error(
            "SAME_COURSE_SELECTED",
            lambda: Enrollment.objects.create(
                student=self.student1,
                teaching_class=self.cs101_02,
                status="selected",
            ),
        )

    def test_direct_time_conflict_trigger(self):
        select(self.student1, self.cs101_01)
        self._assert_db_error(
            "TIME_CONFLICT",
            lambda: Enrollment.objects.create(
                student=self.student1,
                teaching_class=self.cs102_01,
                status="selected",
            ),
        )


class ConcurrentSelectionTests(TransactionTestCase):
    def setUp(self):
        department = make_department()
        major = make_major(department)
        teacher, _ = make_teacher(department)
        self.student1, _ = make_student(major)
        self.student2, _ = make_student(major, no="2024002", name="李四")
        self.semester = make_semester()
        self.room = make_classroom()
        course = make_course(department)
        self.teaching_class = make_class(
            code="2026F-CS101-01",
            course=course,
            semester=self.semester,
            teacher=teacher,
            capacity=1,
            schedules=[(1, 1, 2, 1, 16, self.room)],
        )

    def test_concurrent_last_seat(self):
        barrier = threading.Barrier(2)
        results = []
        lock = threading.Lock()

        def worker(student_id):
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                with transaction.atomic():
                    with connection.cursor() as cursor:
                        cursor.execute(
                            "SELECT fn_select_class(%s, %s)",
                            [student_id, self.teaching_class.id],
                        )
                        cursor.fetchone()
                with lock:
                    results.append(("ok", student_id))
            except Exception as exc:  # noqa: BLE001 - 测试需要捕获数据库异常
                pg_error = _find_pg_error(exc)
                message = _pg_message(pg_error) if pg_error else str(exc)
                with lock:
                    results.append(("err", message))
            finally:
                close_old_connections()

        threads = [
            threading.Thread(target=worker, args=(self.student1.id,)),
            threading.Thread(target=worker, args=(self.student2.id,)),
        ]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=30)
            self.assertFalse(thread.is_alive())

        successes = [item for item in results if item[0] == "ok"]
        failures = [item for item in results if item[0] == "err"]
        self.assertEqual(len(successes), 1, results)
        self.assertEqual(len(failures), 1, results)
        self.assertTrue(failures[0][1].startswith("CLASS_FULL|"), failures)
        self.assertEqual(
            Enrollment.objects.filter(
                teaching_class=self.teaching_class, status="selected"
            ).count(),
            1,
        )
