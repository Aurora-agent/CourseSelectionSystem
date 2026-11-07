"""构造答辩演示数据。

用法：
    python manage.py seed_demo
    python manage.py seed_demo --reset

账号密码统一为：
    管理员 admin / admin123456
    学生   学号 / student123
    教师   工号 / teacher123
"""

from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.academics.models import Classroom, Course, Department, Major, Period, Semester
from apps.accounts.models import Account, Student, Teacher
from apps.enrollment.models import Enrollment
from apps.grades.models import Grade, GradeItem
from apps.teaching.models import ClassSchedule, TeachingClass


def aware(year, month, day, hour=0, minute=0):
    naive = datetime.combine(date(year, month, day), time(hour, minute))
    return timezone.make_aware(naive, timezone.get_current_timezone())


class Command(BaseCommand):
    help = "创建学生选课与成绩管理系统的演示数据"

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="先清空全部业务数据再重新生成",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            self._reset()

        if Department.objects.exists():
            self.stdout.write(self.style.WARNING("已存在业务数据，跳过。使用 --reset 重建。"))
            return

        periods = self._create_periods()
        departments = self._create_departments()
        majors = self._create_majors(departments)
        teachers = self._create_teachers(departments)
        students = self._create_students(majors)
        self._create_accounts(students, teachers)
        courses = self._create_courses(departments)
        semesters = self._create_semesters()
        classrooms = self._create_classrooms()

        past = semesters["past"]
        current = semesters["current"]

        # ---- 历史学期：张三不及格、李四合格，用于重修与 ALREADY_PASSED 演示 ----
        past_class = self._create_open_class(
            class_code="2026S-CS101-01",
            course=courses["CS101"],
            semester=past,
            teacher=teachers["T001"],
            capacity=50,
            schedules=[(2, 1, 2, 1, 16, classrooms["教五-302"])],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        old_window = (past.select_start, past.select_end)
        past.select_start = timezone.now() - timedelta(days=1)
        past.select_end = timezone.now() + timedelta(days=1)
        past.save(update_fields=["select_start", "select_end", "updated_at"])
        self._enroll(past_class, students["2024001"])
        self._enroll(past_class, students["2024002"])
        past.select_start, past.select_end = old_window
        past.save(update_fields=["select_start", "select_end", "updated_at"])

        past_items = list(past_class.grade_items.order_by("sort_order"))
        past_enroll_zhang = Enrollment.objects.get(
            student=students["2024001"], teaching_class=past_class, status="selected"
        )
        past_enroll_li = Enrollment.objects.get(
            student=students["2024002"], teaching_class=past_class, status="selected"
        )
        for item, score in zip(past_items, [Decimal("55"), Decimal("55")]):
            Grade.objects.create(
                enrollment=past_enroll_zhang,
                grade_item=item,
                score=score,
                updated_by=None,
            )
        for item, score in zip(past_items, [Decimal("88"), Decimal("84")]):
            Grade.objects.create(
                enrollment=past_enroll_li,
                grade_item=item,
                score=score,
                updated_by=None,
            )

        # ---- 当前学期教学班 ----
        cs101_01 = self._create_open_class(
            class_code="2026F-CS101-01",
            course=courses["CS101"],
            semester=current,
            teacher=teachers["T001"],
            capacity=50,
            schedules=[(1, 1, 2, 1, 16, classrooms["教五-302"])],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        cs101_02 = self._create_open_class(
            class_code="2026F-CS101-02",
            course=courses["CS101"],
            semester=current,
            teacher=teachers["T002"],
            capacity=50,
            schedules=[(4, 7, 8, 1, 16, classrooms["教五-401"])],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )
        cs102_01 = self._create_open_class(
            class_code="2026F-CS102-01",
            course=courses["CS102"],
            semester=current,
            teacher=teachers["T002"],
            capacity=2,
            schedules=[(1, 1, 2, 1, 16, classrooms["教五-401"])],
            grade_items=[("平时", "40", 1), ("期末", "60", 2)],
        )
        math101_01 = self._create_open_class(
            class_code="2026F-MATH101-01",
            course=courses["MATH101"],
            semester=current,
            teacher=teachers["T003"],
            capacity=100,
            schedules=[(1, 1, 2, 1, 16, classrooms["教三-105"])],
            grade_items=[("平时", "20", 1), ("期中", "30", 2), ("期末", "50", 3)],
        )
        cs103_01 = self._create_open_class(
            class_code="2026F-CS103-01",
            course=courses["CS103"],
            semester=current,
            teacher=teachers["T001"],
            capacity=50,
            schedules=[(3, 5, 6, 1, 16, classrooms["教五-302"])],
            grade_items=[("平时", "30", 1), ("期末", "70", 2)],
        )

        # 草稿班：用于演示“缺少主讲教师/排课不能开放”和教师冲突。
        draft_class = TeachingClass.objects.create(
            class_code="2026F-MATH102-01",
            course=courses["MATH102"],
            semester=current,
            teacher=None,
            capacity=60,
            status=TeachingClass.Status.DRAFT,
        )
        ClassSchedule.objects.create(
            teaching_class=draft_class,
            weekday=1,
            period_start=1,
            period_end=2,
            week_start=1,
            week_end=16,
            classroom=classrooms["教三-106"],
        )
        GradeItem.objects.create(
            teaching_class=draft_class,
            name="期末",
            weight=Decimal("100"),
            sort_order=1,
        )

        # ---- 当前学期选课 ----
        self._enroll(cs101_01, students["2024001"])  # 重修
        self._enroll(cs101_01, students["2024004"])
        self._enroll(cs101_01, students["2024005"])
        self._enroll(cs103_01, students["2024004"])
        self._enroll(cs102_01, students["2024002"])
        self._enroll(cs102_01, students["2024003"])  # 容量 2，已满
        self._enroll(math101_01, students["2024006"])

        # ---- 当前学期成绩 ----
        cs101_items = list(cs101_01.grade_items.order_by("sort_order"))
        enroll_map = {
            enrollment.student.student_no: enrollment
            for enrollment in cs101_01.enrollments.filter(status="selected").select_related(
                "student"
            )
        }
        for student_no, scores in {
            "2024004": [Decimal("82"), Decimal("88")],
            "2024005": [Decimal("70"), Decimal("65")],
            # 张三只录期末，总评保持 NULL，用于演示“未录完总评不计算”
            "2024001": [None, Decimal("78")],
        }.items():
            for item, score in zip(cs101_items, scores):
                if score is None:
                    continue
                Grade.objects.create(
                    enrollment=enroll_map[student_no],
                    grade_item=item,
                    score=score,
                    updated_by=None,
                )

        math_items = list(math101_01.grade_items.order_by("sort_order"))
        math_enrollment = Enrollment.objects.get(
            student=students["2024006"], teaching_class=math101_01, status="selected"
        )
        for item, score in zip(
            math_items, [Decimal("90"), Decimal("85"), Decimal("88")]
        ):
            Grade.objects.create(
                enrollment=math_enrollment,
                grade_item=item,
                score=score,
                updated_by=None,
            )

        # 课程 CS102/CS103 留空成绩，供教师演示录入。
        self.stdout.write(self.style.SUCCESS("演示数据生成完成。"))
        self.stdout.write("管理员：admin / admin123456")
        self.stdout.write("学生：2024001 / student123（张三，含重修历史）")
        self.stdout.write("学生：2024002 / student123（李四，历史已合格）")
        self.stdout.write("学生：2024003 / student123（王五，当前 CS102 已满）")
        self.stdout.write("学生：2024004 / student123（赵六）")
        self.stdout.write("学生：2024005 / student123（钱七）")
        self.stdout.write("学生：2024006 / student123（孙八）")
        self.stdout.write("教师：T001 / teacher123（李明）")
        self.stdout.write("教师：T002 / teacher123（王芳）")
        self.stdout.write("教师：T003 / teacher123（陈强）")

    # ------------------------------------------------------------------
    # 基础数据
    # ------------------------------------------------------------------
    def _reset(self):
        Grade.objects.all().delete()
        Enrollment.objects.all().delete()
        GradeItem.objects.all().delete()
        ClassSchedule.objects.all().delete()
        TeachingClass.objects.all().delete()
        Account.objects.all().delete()
        Student.objects.all().delete()
        Teacher.objects.all().delete()
        Course.objects.all().delete()
        Semester.objects.all().delete()
        Classroom.objects.all().delete()
        Period.objects.all().delete()
        Major.objects.all().delete()
        Department.objects.all().delete()
        self.stdout.write("已清空业务数据。")

    def _create_periods(self):
        times = [
            ("08:00", "08:45"),
            ("08:55", "09:40"),
            ("10:00", "10:45"),
            ("10:55", "11:40"),
            ("14:00", "14:45"),
            ("14:55", "15:40"),
            ("16:00", "16:45"),
            ("16:55", "17:40"),
            ("19:00", "19:45"),
            ("19:55", "20:40"),
            ("20:50", "21:35"),
            ("21:45", "22:30"),
        ]
        for index, (start, end) in enumerate(times, start=1):
            Period.objects.create(
                period_no=index,
                start_time=time.fromisoformat(start),
                end_time=time.fromisoformat(end),
            )

    def _create_departments(self):
        return {
            "CS": Department.objects.create(code="CS", name="计算机学院"),
            "MATH": Department.objects.create(code="MATH", name="数学学院"),
        }

    def _create_majors(self, departments):
        return {
            "SE": Major.objects.create(
                department=departments["CS"], code="SE", name="软件工程"
            ),
            "CS": Major.objects.create(
                department=departments["CS"], code="CS", name="计算机科学与技术"
            ),
            "AM": Major.objects.create(
                department=departments["MATH"], code="AM", name="应用数学"
            ),
        }

    def _create_teachers(self, departments):
        return {
            "T001": Teacher.objects.create(
                teacher_no="T001",
                name="李明",
                title="副教授",
                department=departments["CS"],
            ),
            "T002": Teacher.objects.create(
                teacher_no="T002",
                name="王芳",
                title="讲师",
                department=departments["CS"],
            ),
            "T003": Teacher.objects.create(
                teacher_no="T003",
                name="陈强",
                title="教授",
                department=departments["MATH"],
            ),
        }

    def _create_students(self, majors):
        rows = [
            ("2024001", "张三", "M", 2024, "SE", "2024级软工1班"),
            ("2024002", "李四", "F", 2024, "SE", "2024级软工1班"),
            ("2024003", "王五", "M", 2024, "CS", "2024级计科1班"),
            ("2024004", "赵六", "F", 2024, "SE", "2024级软工2班"),
            ("2024005", "钱七", "M", 2024, "CS", "2024级计科1班"),
            ("2024006", "孙八", "F", 2023, "AM", "2023级数学1班"),
        ]
        students = {}
        for number, name, gender, year, major, admin_class in rows:
            students[number] = Student.objects.create(
                student_no=number,
                name=name,
                gender=gender,
                enrollment_year=year,
                major=majors[major],
                admin_class=admin_class,
            )
        return students

    def _create_accounts(self, students, teachers):
        Account.objects.create_superuser(
            username="admin", password="admin123456", role="admin"
        )
        for student in students.values():
            Account.objects.create_user(
                username=student.student_no,
                password="student123",
                role="student",
                student=student,
            )
        for teacher in teachers.values():
            Account.objects.create_user(
                username=teacher.teacher_no,
                password="teacher123",
                role="teacher",
                teacher=teacher,
            )

    def _create_courses(self, departments):
        return {
            "CS101": Course.objects.create(
                code="CS101",
                name="数据库原理",
                credits=Decimal("3.0"),
                department=departments["CS"],
                description="关系模型、SQL、事务、索引与数据库设计。",
            ),
            "CS102": Course.objects.create(
                code="CS102",
                name="数据结构",
                credits=Decimal("3.5"),
                department=departments["CS"],
                description="线性表、树、图与常用算法。",
            ),
            "CS103": Course.objects.create(
                code="CS103",
                name="操作系统",
                credits=Decimal("3.0"),
                department=departments["CS"],
                description="进程、内存、文件系统与并发。",
            ),
            "MATH101": Course.objects.create(
                code="MATH101",
                name="高等数学",
                credits=Decimal("5.0"),
                department=departments["MATH"],
                description="极限、微积分与级数。",
            ),
            "MATH102": Course.objects.create(
                code="MATH102",
                name="线性代数",
                credits=Decimal("3.0"),
                department=departments["MATH"],
                description="矩阵、向量空间与线性变换。",
            ),
        }

    def _create_semesters(self):
        now = timezone.now()
        # 保证演示时选课窗口始终可用，同时保留正常的学期起止日期。
        select_start = min(aware(2026, 8, 1, 8), now - timedelta(days=1))
        select_end = max(aware(2026, 12, 15, 23), now + timedelta(days=30))
        drop_deadline = max(aware(2026, 12, 10, 23), now + timedelta(days=20))
        return {
            "past": Semester.objects.create(
                academic_year="2025-2026",
                term=2,
                start_date=date(2026, 2, 23),
                end_date=date(2026, 7, 3),
                select_start=aware(2026, 1, 5, 8),
                select_end=aware(2026, 3, 15, 23),
                drop_deadline=aware(2026, 3, 10, 23),
                is_current=False,
            ),
            "current": Semester.objects.create(
                academic_year="2026-2027",
                term=1,
                start_date=date(2026, 9, 7),
                end_date=date(2027, 1, 15),
                select_start=select_start,
                select_end=select_end,
                drop_deadline=drop_deadline,
                is_current=True,
            ),
        }

    def _create_classrooms(self):
        return {
            "教五-302": Classroom.objects.create(
                building="教五", room_no="302", capacity=60
            ),
            "教五-401": Classroom.objects.create(
                building="教五", room_no="401", capacity=50
            ),
            "教三-105": Classroom.objects.create(
                building="教三", room_no="105", capacity=100
            ),
            "教三-106": Classroom.objects.create(
                building="教三", room_no="106", capacity=80
            ),
        }

    # ------------------------------------------------------------------
    # 教学班与选课
    # ------------------------------------------------------------------
    def _create_open_class(
        self, *, class_code, course, semester, teacher, capacity, schedules, grade_items
    ):
        teaching_class = TeachingClass.objects.create(
            class_code=class_code,
            course=course,
            semester=semester,
            teacher=teacher,
            capacity=capacity,
            status=TeachingClass.Status.DRAFT,
        )
        for weekday, p_start, p_end, w_start, w_end, classroom in schedules:
            ClassSchedule.objects.create(
                teaching_class=teaching_class,
                weekday=weekday,
                period_start=p_start,
                period_end=p_end,
                week_start=w_start,
                week_end=w_end,
                classroom=classroom,
            )
        for name, weight, sort_order in grade_items:
            GradeItem.objects.create(
                teaching_class=teaching_class,
                name=name,
                weight=Decimal(weight),
                sort_order=sort_order,
            )
        teaching_class.status = TeachingClass.Status.OPEN
        teaching_class.save(update_fields=["status", "updated_at"])
        return teaching_class

    def _enroll(self, teaching_class, student):
        from django.db import connection

        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT fn_select_class(%s, %s)",
                [student.id, teaching_class.id],
            )
