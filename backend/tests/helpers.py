from datetime import timedelta
from decimal import Decimal

from django.db import connection
from django.utils import timezone

from apps.academics.models import Classroom, Course, Department, Major, Semester
from apps.accounts.models import Account, Student, Teacher
from apps.enrollment.models import Enrollment
from apps.grades.models import GradeItem
from apps.teaching.models import ClassSchedule, TeachingClass


def make_department(code="CS", name="计算机学院"):
    return Department.objects.create(code=code, name=name)


def make_major(department, code="SE", name="软件工程"):
    return Major.objects.create(department=department, code=code, name=name)


def make_student(major, *, no="2024001", name="张三", active=True, account_active=True):
    student = Student.objects.create(
        student_no=no,
        name=name,
        gender="M",
        enrollment_year=2024,
        major=major,
        admin_class="2024级软工1班",
        is_active=active,
    )
    account = Account.objects.create_user(
        username=no,
        password="student123",
        role="student",
        student=student,
        is_active=account_active,
    )
    return student, account


def make_teacher(department, *, no="T001", name="李明", title="副教授", active=True):
    teacher = Teacher.objects.create(
        teacher_no=no,
        name=name,
        title=title,
        department=department,
        is_active=active,
    )
    account = Account.objects.create_user(
        username=no,
        password="teacher123",
        role="teacher",
        teacher=teacher,
    )
    return teacher, account


def make_semester(
    *,
    academic_year="2026-2027",
    term=1,
    current=True,
    select_open=True,
    drop_open=True,
):
    now = timezone.now()
    return Semester.objects.create(
        academic_year=academic_year,
        term=term,
        start_date=(now - timedelta(days=30)).date(),
        end_date=(now + timedelta(days=100)).date(),
        select_start=(
            now - timedelta(days=1) if select_open else now - timedelta(days=10)
        ),
        select_end=(
            now + timedelta(days=1) if select_open else now - timedelta(days=5)
        ),
        drop_deadline=(
            now + timedelta(days=2) if drop_open else now - timedelta(days=1)
        ),
        is_current=current,
    )


def make_course(department, *, code="CS101", name="数据库原理", credits="3.0"):
    return Course.objects.create(
        code=code,
        name=name,
        credits=Decimal(credits),
        department=department,
        description=f"{name}课程简介",
    )


def make_classroom(*, building="教五", room_no="302", capacity=60):
    return Classroom.objects.create(
        building=building, room_no=room_no, capacity=capacity
    )


def make_class(
    *,
    code,
    course,
    semester,
    teacher,
    capacity=50,
    schedules=(),
    grade_items=(),
    status="open",
):
    teaching_class = TeachingClass.objects.create(
        class_code=code,
        course=course,
        semester=semester,
        teacher=teacher,
        capacity=capacity,
        status=TeachingClass.Status.DRAFT,
    )
    for weekday, period_start, period_end, week_start, week_end, classroom in schedules:
        ClassSchedule.objects.create(
            teaching_class=teaching_class,
            weekday=weekday,
            period_start=period_start,
            period_end=period_end,
            week_start=week_start,
            week_end=week_end,
            classroom=classroom,
        )
    for name, weight, sort_order in grade_items:
        GradeItem.objects.create(
            teaching_class=teaching_class,
            name=name,
            weight=Decimal(weight),
            sort_order=sort_order,
        )
    if status == "open":
        teaching_class.status = TeachingClass.Status.OPEN
        teaching_class.save(update_fields=["status", "updated_at"])
    elif status != "draft":
        teaching_class.status = status
        teaching_class.save(update_fields=["status", "updated_at"])
    return teaching_class


def select(student, teaching_class):
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT fn_select_class(%s, %s)", [student.id, teaching_class.id]
        )
        return cursor.fetchone()[0]


def drop(student, teaching_class):
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT fn_drop_class(%s, %s)", [student.id, teaching_class.id]
        )


def get_enrollment(student, teaching_class, status="selected"):
    return Enrollment.objects.get(
        student=student, teaching_class=teaching_class, status=status
    )
