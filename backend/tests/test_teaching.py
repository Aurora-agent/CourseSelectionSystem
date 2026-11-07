from django.db import transaction
from django.test import TestCase

from apps.common.errors import _find_pg_error, _pg_message
from apps.teaching.models import ClassSchedule, TeachingClass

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


class TeachingGuardTests(TestCase):
    def setUp(self):
        self.department = make_department()
        self.major = make_major(self.department)
        self.teacher1, _ = make_teacher(self.department)
        self.teacher2, _ = make_teacher(
            self.department, no="T002", name="王芳", title="讲师"
        )
        self.student, _ = make_student(self.major)
        self.student2, _ = make_student(self.major, no="2024002", name="李四")
        self.semester = make_semester()
        self.room1 = make_classroom()
        self.room2 = make_classroom(room_no="401")
        self.course1 = make_course(self.department)
        self.course2 = make_course(
            self.department, code="CS102", name="数据结构", credits="3.5"
        )

    def _assert_db_error(self, code, func):
        with self.assertRaises(Exception) as ctx:
            with transaction.atomic():
                func()
        pg_error = _find_pg_error(ctx.exception)
        message = _pg_message(pg_error) if pg_error else str(ctx.exception)
        self.assertTrue(message.startswith(code + "|"), message)

    def test_open_without_teacher(self):
        teaching_class = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=None,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
            status="draft",
        )
        teaching_class.status = TeachingClass.Status.OPEN
        self._assert_db_error(
            "CLASS_NOT_READY",
            lambda: teaching_class.save(update_fields=["status", "updated_at"]),
        )

    def test_open_without_schedule(self):
        teaching_class = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher1,
            status="draft",
        )
        teaching_class.status = TeachingClass.Status.OPEN
        self._assert_db_error(
            "CLASS_NOT_READY",
            lambda: teaching_class.save(update_fields=["status", "updated_at"]),
        )

    def test_direct_insert_open(self):
        self._assert_db_error(
            "CLASS_NOT_READY",
            lambda: TeachingClass.objects.create(
                class_code="2026F-CS102-02",
                course=self.course2,
                semester=self.semester,
                teacher=self.teacher1,
                capacity=50,
                status=TeachingClass.Status.OPEN,
            ),
        )

    def test_close_with_enrollments(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        select(self.student, teaching_class)
        teaching_class.status = TeachingClass.Status.CLOSED
        self._assert_db_error(
            "CLASS_HAS_ENROLLMENTS",
            lambda: teaching_class.save(update_fields=["status", "updated_at"]),
        )

    def test_cancel_with_enrollments(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        select(self.student, teaching_class)
        teaching_class.status = TeachingClass.Status.CANCELLED
        self._assert_db_error(
            "CLASS_HAS_ENROLLMENTS",
            lambda: teaching_class.save(update_fields=["status", "updated_at"]),
        )

    def test_capacity_below_enrolled(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        select(self.student, teaching_class)
        select(self.student2, teaching_class)
        teaching_class.capacity = 1
        self._assert_db_error(
            "CAPACITY_BELOW_ENROLLED",
            lambda: teaching_class.save(update_fields=["capacity", "updated_at"]),
        )

    def test_change_course_with_enrollments(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        select(self.student, teaching_class)
        teaching_class.course = self.course2
        self._assert_db_error(
            "CLASS_HAS_ENROLLMENTS",
            lambda: teaching_class.save(update_fields=["course", "updated_at"]),
        )

    def test_change_semester_with_enrollments(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        select(self.student, teaching_class)
        other_semester = make_semester(
            academic_year="2027-2028", term=1, current=False
        )
        teaching_class.semester = other_semester
        self._assert_db_error(
            "CLASS_HAS_ENROLLMENTS",
            lambda: teaching_class.save(update_fields=["semester", "updated_at"]),
        )

    def test_room_conflict(self):
        make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        other = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher2,
            status="draft",
        )
        with self.assertRaises(Exception) as ctx:
            with transaction.atomic():
                ClassSchedule.objects.create(
                    teaching_class=other,
                    weekday=1,
                    period_start=1,
                    period_end=2,
                    week_start=1,
                    week_end=16,
                    classroom=self.room1,
                )
        pg_error = _find_pg_error(ctx.exception)
        self.assertEqual(pg_error.pgcode, "23P01")

    def test_teacher_conflict(self):
        make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        other = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher1,
            status="draft",
        )
        self._assert_db_error(
            "TEACHER_CONFLICT",
            lambda: ClassSchedule.objects.create(
                teaching_class=other,
                weekday=1,
                period_start=1,
                period_end=2,
                week_start=1,
                week_end=16,
                classroom=self.room2,
            ),
        )

    def test_schedule_self_conflict(self):
        teaching_class = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        self._assert_db_error(
            "TIME_CONFLICT",
            lambda: ClassSchedule.objects.create(
                teaching_class=teaching_class,
                weekday=1,
                period_start=1,
                period_end=2,
                week_start=1,
                week_end=16,
                classroom=self.room1,
            ),
        )

    def test_class_teacher_assignment_conflict(self):
        make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        other = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher2,
            schedules=[(1, 1, 2, 1, 16, self.room2)],
            status="draft",
        )
        other.teacher = self.teacher1
        self._assert_db_error(
            "TEACHER_CONFLICT",
            lambda: other.save(update_fields=["teacher", "updated_at"]),
        )

    def test_schedule_change_student_conflict(self):
        class_a = make_class(
            code="2026F-CS101-01",
            course=self.course1,
            semester=self.semester,
            teacher=self.teacher1,
            schedules=[(1, 1, 2, 1, 16, self.room1)],
        )
        class_b = make_class(
            code="2026F-CS102-01",
            course=self.course2,
            semester=self.semester,
            teacher=self.teacher2,
            schedules=[(3, 5, 6, 1, 16, self.room2)],
        )
        select(self.student, class_a)
        select(self.student, class_b)

        schedule = class_b.schedules.first()
        schedule.weekday = 1
        schedule.period_start = 1
        schedule.period_end = 2
        self._assert_db_error(
            "TIME_CONFLICT",
            lambda: schedule.save(
                update_fields=[
                    "weekday",
                    "period_start",
                    "period_end",
                    "updated_at",
                ]
            ),
        )
