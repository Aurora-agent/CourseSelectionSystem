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


# (key, 课程号, 课程名, 学分, 院系, 简介)
COURSE_SPECS = [
    ("DB", "301038010", "数据库原理", "3.0", "CS", "关系模型、SQL、事务、索引与数据库设计。"),
    ("DS", "301038020", "数据结构", "3.5", "CS", "线性表、树、图与常用算法。"),
    ("OS", "301038030", "操作系统", "3.0", "CS", "进程、内存、文件系统与并发。"),
    ("NET", "301038040", "计算机网络", "3.0", "CS", "TCP/IP、路由、传输与应用层。"),
    ("SE", "301038050", "软件工程", "2.5", "CS", "需求、设计、测试与项目管理。"),
    ("CO", "301038060", "计算机组成原理", "3.5", "CS", "数据表示、CPU、存储与指令系统。"),
    ("ALG", "301038070", "算法设计与分析", "3.0", "CS", "分治、动态规划、贪心与图算法。"),
    ("AI", "301038080", "人工智能导论", "3.0", "CS", "搜索、知识表示与机器学习初步。"),
    ("WEB", "301038090", "Web 应用开发", "2.5", "CS", "前后端分离、REST 与数据库访问。"),
    ("COMP", "301038100", "编译原理", "3.0", "CS", "词法、语法、语义与代码生成。"),
    ("ML", "301038110", "机器学习基础", "3.0", "CS", "回归、分类、聚类与模型评估。"),
    ("SEC", "401038010", "信息安全导论", "2.5", "CYBER", "安全模型、密码学基础与风险管理。"),
    ("CRYPTO", "401038020", "密码学基础", "3.0", "CYBER", "对称/非对称密码、哈希与协议。"),
    ("ATK", "401038030", "网络攻防基础", "3.0", "CYBER", "常见攻击与防御、实验环境。"),
]

DEFAULT_ITEMS = [("平时", "30", 1), ("期末", "70", 2)]

# (课程 key, 课序号, 教师, 容量, 排课, 成绩项)
# 排课 tuple: (weekday, period_start, period_end, week_start, week_end, 教室 key)
SECTION_SPECS = [
    # 李明
    ("DB", 1, "T001", 45, [(1, 1, 2, 1, 16, "教五-302")], [("平时", "20", 1), ("实验", "30", 2), ("期末", "50", 3)]),
    ("OS", 1, "T001", 50, [(3, 5, 6, 1, 16, "教五-302")], DEFAULT_ITEMS),
    ("SE", 1, "T001", 50, [(5, 3, 4, 1, 16, "教五-401")], DEFAULT_ITEMS),
    ("WEB", 2, "T001", 40, [(2, 1, 2, 1, 16, "实验楼-机房A")], [("平时", "30", 1), ("项目", "40", 2), ("期末", "30", 3)]),
    ("CO", 2, "T001", 50, [(4, 8, 9, 1, 16, "教三-105")], DEFAULT_ITEMS),
    # 王芳
    ("DB", 2, "T002", 50, [(4, 8, 9, 1, 16, "教五-401")], DEFAULT_ITEMS),
    ("DS", 1, "T002", 2, [(1, 1, 2, 1, 16, "教五-402")], [("平时", "40", 1), ("期末", "60", 2)]),
    ("NET", 1, "T002", 60, [(2, 3, 4, 1, 16, "教三-105")], DEFAULT_ITEMS),
    ("ALG", 2, "T002", 50, [(3, 3, 4, 1, 16, "教三-106")], DEFAULT_ITEMS),
    ("COMP", 2, "T002", 45, [(5, 8, 9, 1, 16, "教五-402")], DEFAULT_ITEMS),
    ("DB", 3, "T002", 50, [(4, 1, 2, 1, 16, "教五-302")], DEFAULT_ITEMS),
    # 陈强
    ("ALG", 1, "T003", 60, [(2, 5, 6, 1, 16, "教三-105")], DEFAULT_ITEMS),
    ("CO", 1, "T003", 80, [(3, 1, 2, 1, 16, "教三-105")], DEFAULT_ITEMS),
    ("AI", 1, "T003", 60, [(4, 3, 4, 1, 16, "教三-106")], DEFAULT_ITEMS),
    ("COMP", 1, "T003", 50, [(1, 8, 9, 1, 16, "教五-401")], DEFAULT_ITEMS),
    ("ML", 1, "T003", 50, [(5, 1, 2, 1, 16, "教三-106")], DEFAULT_ITEMS),
    # 赵磊
    ("SEC", 1, "T004", 50, [(1, 5, 6, 1, 16, "教五-302")], DEFAULT_ITEMS),
    ("CRYPTO", 1, "T004", 80, [(3, 8, 9, 1, 16, "教一-101")], DEFAULT_ITEMS),
    ("NET", 2, "T004", 50, [(4, 5, 6, 1, 16, "教五-401")], DEFAULT_ITEMS),
    ("ATK", 2, "T004", 40, [(2, 3, 4, 1, 16, "实验楼-机房B")], DEFAULT_ITEMS),
    # 刘敏
    ("ATK", 1, "T005", 45, [(2, 8, 9, 1, 16, "实验楼-机房A")], DEFAULT_ITEMS),
    ("SEC", 2, "T005", 50, [(5, 5, 6, 1, 16, "教一-101")], DEFAULT_ITEMS),
    ("AI", 2, "T005", 60, [(4, 1, 2, 1, 16, "教三-106")], DEFAULT_ITEMS),
    ("ML", 2, "T005", 50, [(3, 8, 9, 1, 16, "教三-106")], DEFAULT_ITEMS),
    ("CRYPTO", 2, "T005", 60, [(1, 10, 12, 1, 16, "教一-101")], DEFAULT_ITEMS),
    ("DS", 2, "T005", 50, [(2, 1, 2, 1, 16, "教五-402")], DEFAULT_ITEMS),
    ("OS", 2, "T005", 50, [(4, 5, 6, 1, 16, "教五-302")], DEFAULT_ITEMS),
    ("WEB", 1, "T005", 45, [(5, 8, 9, 1, 16, "实验楼-机房A")], DEFAULT_ITEMS),
]

ENROLLMENT_SPECS = {
    "2024001": [("DB", 1), ("DS", 2), ("OS", 2), ("CO", 2), ("SE", 1)],
    "2024002": [("DS", 1), ("OS", 1)],
    "2024003": [("DS", 1), ("AI", 1)],
    "2024004": [("DB", 1), ("OS", 1), ("ALG", 1)],
    "2024005": [("DB", 1), ("SE", 1)],
    "2024006": [("AI", 1), ("ML", 1)],
    "2024007": [("SEC", 1), ("CRYPTO", 1), ("ATK", 1)],
    "2024008": [("NET", 1), ("CO", 1), ("WEB", 1)],
}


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

        self._create_periods()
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
            class_code=self._class_code("2025S", courses["DB"].code, 1),
            course=courses["DB"],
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

        # ---- 当前学期：计算机相关课程，每个课程 1–3 个课序号 ----
        classes = {}
        for course_key, section, teacher_no, capacity, schedules, grade_items in SECTION_SPECS:
            teaching_class = self._create_open_class(
                class_code=self._class_code("2026F", courses[course_key].code, section),
                course=courses[course_key],
                semester=current,
                teacher=teachers[teacher_no],
                capacity=capacity,
                schedules=[
                    (weekday, start, end, week_start, week_end, classrooms[room_key])
                    for weekday, start, end, week_start, week_end, room_key in schedules
                ],
                grade_items=grade_items,
            )
            classes[(course_key, section)] = teaching_class

        # 草稿班：用于演示“缺少主讲教师不能开放”。
        draft_class = TeachingClass.objects.create(
            class_code=self._class_code("2026F", courses["COMP"].code, 3),
            course=courses["COMP"],
            semester=current,
            teacher=None,
            capacity=45,
            status=TeachingClass.Status.DRAFT,
        )
        ClassSchedule.objects.create(
            teaching_class=draft_class,
            weekday=4,
            period_start=5,
            period_end=7,
            week_start=1,
            week_end=16,
            classroom=classrooms["教五-402"],
        )
        GradeItem.objects.create(
            teaching_class=draft_class,
            name="期末",
            weight=Decimal("100"),
            sort_order=1,
        )

        # ---- 当前学期选课 ----
        for student_no, specs in ENROLLMENT_SPECS.items():
            for course_key, section in specs:
                self._enroll(classes[(course_key, section)], students[student_no])

        # 张三保留两条退课记录，用于报告的数据样例和退课演示。
        self._drop(classes[("DB", 1)], students["2024001"])
        self._enroll(classes[("DB", 1)], students["2024001"])
        self._enroll(classes[("NET", 1)], students["2024001"])
        self._drop(classes[("NET", 1)], students["2024001"])

        # ---- 当前学期成绩：数据库原理-01 用于演示总评计算与未录完 ----
        db_items = list(classes[("DB", 1)].grade_items.order_by("sort_order"))
        db_enrollments = {
            enrollment.student.student_no: enrollment
            for enrollment in classes[("DB", 1)]
            .enrollments.filter(status="selected")
            .select_related("student")
        }
        for student_no, scores in {
            "2024004": [Decimal("85"), Decimal("88"), Decimal("90")],
            "2024005": [Decimal("75"), Decimal("70"), Decimal("68")],
            # 张三只录期末，总评保持 NULL，用于演示“未录完总评不计算”
            "2024001": [None, None, Decimal("78")],
        }.items():
            for item, score in zip(db_items, scores):
                if score is None:
                    continue
                Grade.objects.create(
                    enrollment=db_enrollments[student_no],
                    grade_item=item,
                    score=score,
                    updated_by=None,
                )

        # 其余教学班留空成绩，供教师端演示成绩项/成绩录入。
        self.stdout.write(self.style.SUCCESS("演示数据生成完成。"))
        self.stdout.write("管理员：admin / admin123456")
        self.stdout.write("学生：2024001 / student123（张三，含重修历史）")
        self.stdout.write("学生：2024002 / student123（李四，历史已合格）")
        self.stdout.write("学生：2024003 / student123（王五，当前数据结构已满）")
        self.stdout.write("学生：2024004 / student123（赵六）")
        self.stdout.write("学生：2024005 / student123（钱七）")
        self.stdout.write("学生：2024006 / student123（孙八）")
        self.stdout.write("学生：2024007 / student123（周九）")
        self.stdout.write("学生：2024008 / student123（吴十）")
        self.stdout.write("教师：T001 / teacher123（李明）")
        self.stdout.write("教师：T002 / teacher123（王芳）")
        self.stdout.write("教师：T003 / teacher123（陈强）")
        self.stdout.write("教师：T004 / teacher123（赵磊）")
        self.stdout.write("教师：T005 / teacher123（刘敏）")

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
            ("08:15", "09:00"),
            ("09:10", "09:55"),
            ("10:15", "11:00"),
            ("11:10", "11:55"),
            ("13:50", "14:35"),
            ("14:45", "15:30"),
            ("15:40", "16:25"),
            ("16:45", "17:30"),
            ("17:40", "18:25"),
            ("19:20", "20:05"),
            ("20:15", "21:00"),
            ("21:10", "21:55"),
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
            "CYBER": Department.objects.create(code="CYBER", name="网络空间安全学院"),
        }

    def _create_majors(self, departments):
        return {
            "SE": Major.objects.create(
                department=departments["CS"], code="SE", name="软件工程"
            ),
            "CS": Major.objects.create(
                department=departments["CS"], code="CS", name="计算机科学与技术"
            ),
            "AI": Major.objects.create(
                department=departments["CS"], code="AI", name="人工智能"
            ),
            "IS": Major.objects.create(
                department=departments["CYBER"], code="IS", name="信息安全"
            ),
        }

    def _create_teachers(self, departments):
        rows = [
            ("T001", "李明", "副教授", "CS"),
            ("T002", "王芳", "讲师", "CS"),
            ("T003", "陈强", "教授", "CS"),
            ("T004", "赵磊", "副教授", "CYBER"),
            ("T005", "刘敏", "讲师", "CYBER"),
        ]
        return {
            number: Teacher.objects.create(
                teacher_no=number,
                name=name,
                title=title,
                department=departments[department],
            )
            for number, name, title, department in rows
        }

    def _create_students(self, majors):
        rows = [
            ("2024001", "张三", "M", 2024, "SE", "2024级软工1班"),
            ("2024002", "李四", "F", 2024, "SE", "2024级软工1班"),
            ("2024003", "王五", "M", 2024, "CS", "2024级计科1班"),
            ("2024004", "赵六", "F", 2024, "SE", "2024级软工2班"),
            ("2024005", "钱七", "M", 2024, "CS", "2024级计科1班"),
            ("2024006", "孙八", "F", 2023, "AI", "2023级人工智能1班"),
            ("2024007", "周九", "M", 2024, "IS", "2024级信安1班"),
            ("2024008", "吴十", "F", 2024, "CS", "2024级计科2班"),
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
            key: Course.objects.create(
                code=code,
                name=name,
                credits=Decimal(credits),
                department=departments[department],
                description=description,
            )
            for key, code, name, credits, department, description in COURSE_SPECS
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
        rows = [
            ("教五-302", "教五", "302", 60),
            ("教五-401", "教五", "401", 50),
            ("教五-402", "教五", "402", 50),
            ("教三-105", "教三", "105", 100),
            ("教三-106", "教三", "106", 80),
            ("教一-101", "教一", "101", 120),
            ("实验楼-机房A", "实验楼", "机房A", 60),
            ("实验楼-机房B", "实验楼", "机房B", 60),
        ]
        return {
            key: Classroom.objects.create(
                building=building, room_no=room_no, capacity=capacity
            )
            for key, building, room_no, capacity in rows
        }

    # ------------------------------------------------------------------
    # 教学班与选课
    # ------------------------------------------------------------------
    @staticmethod
    def _class_code(term_prefix, course_code, section):
        return f"{term_prefix}-{course_code}-{section:02d}"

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

    def _drop(self, teaching_class, student):
        from django.db import connection

        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT fn_drop_class(%s, %s)",
                [student.id, teaching_class.id],
            )
