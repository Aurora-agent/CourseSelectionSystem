from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class TeachingClass(models.Model):
    """教学班：某学期为某课程开设的一个班。"""

    class Status(models.TextChoices):
        DRAFT = "draft", "草稿"
        OPEN = "open", "开放选课"
        CLOSED = "closed", "停止选课"
        CANCELLED = "cancelled", "已取消"

    class_code = models.CharField("教学班代码", max_length=30, unique=True)
    course = models.ForeignKey(
        "academics.Course",
        verbose_name="课程",
        on_delete=models.RESTRICT,
        related_name="teaching_classes",
        db_column="course_id",
    )
    semester = models.ForeignKey(
        "academics.Semester",
        verbose_name="学期",
        on_delete=models.RESTRICT,
        related_name="teaching_classes",
        db_column="semester_id",
    )
    teacher = models.ForeignKey(
        "accounts.Teacher",
        verbose_name="主讲教师",
        on_delete=models.RESTRICT,
        related_name="teaching_classes",
        db_column="teacher_id",
        blank=True,
        null=True,
    )
    capacity = models.SmallIntegerField("容量", validators=[MinValueValidator(1)])
    status = models.CharField(
        "状态", max_length=10, choices=Status.choices, default=Status.DRAFT
    )
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "teaching_class"
        verbose_name = "教学班"
        verbose_name_plural = "教学班"
        ordering = ["class_code"]
        constraints = [
            models.CheckConstraint(
                condition=Q(capacity__gt=0), name="ck_teaching_class_capacity"
            ),
            models.CheckConstraint(
                condition=Q(status__in=["draft", "open", "closed", "cancelled"]),
                name="ck_teaching_class_status",
            ),
        ]
        indexes = [
            models.Index(
                fields=["semester", "status"], name="idx_class_semester_status"
            ),
            models.Index(fields=["course"], name="idx_class_course"),
            models.Index(fields=["teacher"], name="idx_class_teacher"),
        ]

    def __str__(self):
        return self.class_code

    def clean(self):
        """停用的课程/教师不能新开教学班或被新分配任课。"""
        super().clean()
        if self._state.adding:
            if self.course_id and not self.course.is_active:
                raise ValidationError({"course": "课程已停用，不能新开教学班"})
            if self.teacher_id and not self.teacher.is_active:
                raise ValidationError({"teacher": "教师已停用，不能任课"})
            return
        if not self.pk:
            return
        old = (
            type(self)
            .objects.filter(pk=self.pk)
            .values("course_id", "teacher_id")
            .first()
        )
        if old is None:
            return
        if (
            self.course_id != old["course_id"]
            and self.course_id
            and not self.course.is_active
        ):
            raise ValidationError({"course": "课程已停用，不能新开教学班"})
        if (
            self.teacher_id != old["teacher_id"]
            and self.teacher_id
            and not self.teacher.is_active
        ):
            raise ValidationError({"teacher": "教师已停用，不能任课"})


class ClassSchedule(models.Model):
    """教学班的一个上课时段。星期 1–5，节次 1–12，周次 1–20。"""

    teaching_class = models.ForeignKey(
        TeachingClass,
        verbose_name="教学班",
        on_delete=models.CASCADE,
        related_name="schedules",
        db_column="teaching_class_id",
    )
    weekday = models.SmallIntegerField(
        "星期", validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    period_start = models.SmallIntegerField(
        "起始节次", validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    period_end = models.SmallIntegerField(
        "结束节次", validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    week_start = models.SmallIntegerField(
        "起始周", validators=[MinValueValidator(1), MaxValueValidator(20)]
    )
    week_end = models.SmallIntegerField(
        "结束周", validators=[MinValueValidator(1), MaxValueValidator(20)]
    )
    classroom = models.ForeignKey(
        "academics.Classroom",
        verbose_name="教室",
        on_delete=models.RESTRICT,
        related_name="schedules",
        db_column="classroom_id",
    )
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "class_schedule"
        verbose_name = "排课"
        verbose_name_plural = "排课"
        ordering = ["teaching_class_id", "weekday", "period_start"]
        constraints = [
            models.CheckConstraint(
                condition=Q(weekday__gte=1) & Q(weekday__lte=5),
                name="ck_schedule_weekday",
            ),
            models.CheckConstraint(
                condition=Q(period_start__gte=1)
                & Q(period_start__lte=12)
                & Q(period_end__gte=1)
                & Q(period_end__lte=12),
                name="ck_schedule_period_range",
            ),
            models.CheckConstraint(
                condition=Q(period_start__lte=F("period_end")),
                name="ck_schedule_period_order",
            ),
            models.CheckConstraint(
                condition=Q(week_start__gte=1)
                & Q(week_start__lte=20)
                & Q(week_end__gte=1)
                & Q(week_end__lte=20),
                name="ck_schedule_week_range",
            ),
            models.CheckConstraint(
                condition=Q(week_start__lte=F("week_end")),
                name="ck_schedule_week_order",
            ),
        ]
        indexes = [
            models.Index(fields=["teaching_class"], name="idx_schedule_class"),
            models.Index(
                fields=["weekday", "period_start", "period_end"],
                name="idx_schedule_time",
            ),
        ]

    def __str__(self):
        return f"{self.teaching_class_id} 周{self.weekday} 第{self.period_start}-{self.period_end}节"
