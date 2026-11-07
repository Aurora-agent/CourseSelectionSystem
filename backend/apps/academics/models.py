from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class Department(models.Model):
    """院系。"""

    code = models.CharField("院系代码", max_length=20, unique=True)
    name = models.CharField("院系名称", max_length=100, unique=True)
    created_at = models.DateTimeField("创建时间", default=timezone.now)

    class Meta:
        db_table = "department"
        verbose_name = "院系"
        verbose_name_plural = "院系"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} {self.name}"


class Major(models.Model):
    """专业。"""

    department = models.ForeignKey(
        Department,
        verbose_name="所属院系",
        on_delete=models.RESTRICT,
        related_name="majors",
        db_column="department_id",
    )
    code = models.CharField("专业代码", max_length=20, unique=True)
    name = models.CharField("专业名称", max_length=100)
    created_at = models.DateTimeField("创建时间", default=timezone.now)

    class Meta:
        db_table = "major"
        verbose_name = "专业"
        verbose_name_plural = "专业"
        ordering = ["department_id", "code"]
        constraints = [
            models.UniqueConstraint(
                fields=["department", "name"], name="uq_major_department_name"
            ),
        ]
        indexes = [
            models.Index(fields=["department"], name="idx_major_department"),
        ]

    def __str__(self):
        return f"{self.code} {self.name}"


class Course(models.Model):
    """课程（培养方案中的课程，不等于教学班）。"""

    code = models.CharField("课程代码", max_length=20, unique=True)
    name = models.CharField("课程名称", max_length=100)
    credits = models.DecimalField(
        "学分",
        max_digits=3,
        decimal_places=1,
        validators=[MinValueValidator(Decimal("0.1")), MaxValueValidator(Decimal("20"))],
    )
    department = models.ForeignKey(
        Department,
        verbose_name="开课院系",
        on_delete=models.RESTRICT,
        related_name="courses",
        db_column="department_id",
    )
    description = models.TextField("课程简介", blank=True, null=True)
    is_active = models.BooleanField("是否启用", default=True)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "course"
        verbose_name = "课程"
        verbose_name_plural = "课程"
        ordering = ["code"]
        constraints = [
            models.CheckConstraint(
                condition=Q(credits__gt=0) & Q(credits__lte=20),
                name="ck_course_credits_range",
            ),
        ]
        indexes = [
            models.Index(fields=["department"], name="idx_course_department"),
            models.Index(fields=["is_active"], name="idx_course_active"),
        ]

    def __str__(self):
        return f"{self.code} {self.name}"


class Semester(models.Model):
    """学期与选课/退课窗口。"""

    class Term(models.IntegerChoices):
        AUTUMN = 1, "秋季"
        SPRING = 2, "春季"

    academic_year = models.CharField("学年", max_length=9)
    term = models.SmallIntegerField("学期", choices=Term.choices)
    start_date = models.DateField("学期开始日期")
    end_date = models.DateField("学期结束日期")
    select_start = models.DateTimeField("选课开始")
    select_end = models.DateTimeField("选课结束")
    drop_deadline = models.DateTimeField("退课截止")
    is_current = models.BooleanField("是否当前学期", default=False)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "semester"
        verbose_name = "学期"
        verbose_name_plural = "学期"
        ordering = ["-academic_year", "-term"]
        constraints = [
            models.UniqueConstraint(
                fields=["academic_year", "term"], name="uq_semester_academic_term"
            ),
            models.CheckConstraint(
                condition=Q(start_date__lte=F("end_date")),
                name="ck_semester_date_order",
            ),
            models.CheckConstraint(
                condition=Q(select_start__lte=F("select_end")),
                name="ck_semester_select_window",
            ),
            models.CheckConstraint(
                condition=Q(term__in=[1, 2]), name="ck_semester_term"
            ),
            models.UniqueConstraint(
                fields=["is_current"],
                condition=Q(is_current=True),
                name="uq_semester_current",
            ),
        ]

    def __str__(self):
        return f"{self.academic_year}-{self.term}"


class Classroom(models.Model):
    """教室。容量仅展示，不作为选课约束。"""

    building = models.CharField("教学楼", max_length=50)
    room_no = models.CharField("房间号", max_length=20)
    capacity = models.SmallIntegerField(
        "容量",
        blank=True,
        null=True,
        validators=[MinValueValidator(1)],
    )
    created_at = models.DateTimeField("创建时间", default=timezone.now)

    class Meta:
        db_table = "classroom"
        verbose_name = "教室"
        verbose_name_plural = "教室"
        ordering = ["building", "room_no"]
        constraints = [
            models.UniqueConstraint(
                fields=["building", "room_no"], name="uq_classroom_building_room"
            ),
            models.CheckConstraint(
                condition=Q(capacity__isnull=True) | Q(capacity__gt=0),
                name="ck_classroom_capacity_positive",
            ),
        ]

    def __str__(self):
        return f"{self.building}-{self.room_no}"


class Period(models.Model):
    """节次字典，固定 1–12 节。"""

    period_no = models.SmallIntegerField(
        "节次",
        unique=True,
        validators=[MinValueValidator(1), MaxValueValidator(12)],
    )
    start_time = models.TimeField("开始时间")
    end_time = models.TimeField("结束时间")

    class Meta:
        db_table = "period"
        verbose_name = "节次"
        verbose_name_plural = "节次"
        ordering = ["period_no"]
        constraints = [
            models.CheckConstraint(
                condition=Q(period_no__gte=1) & Q(period_no__lte=12),
                name="ck_period_no_range",
            ),
            models.CheckConstraint(
                condition=Q(start_time__lt=F("end_time")),
                name="ck_period_time_order",
            ),
        ]

    def __str__(self):
        return f"第{self.period_no}节"
