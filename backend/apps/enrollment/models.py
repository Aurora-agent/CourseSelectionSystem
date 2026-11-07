from django.db import models
from django.utils import timezone


class Enrollment(models.Model):
    """选课记录。只能通过 fn_select_class / fn_drop_class 写入。"""

    class Status(models.TextChoices):
        SELECTED = "selected", "已选"
        DROPPED = "dropped", "已退"

    class Type(models.TextChoices):
        NORMAL = "normal", "正常修读"
        RETAKE = "retake", "重修"

    student = models.ForeignKey(
        "accounts.Student",
        verbose_name="学生",
        on_delete=models.RESTRICT,
        related_name="enrollments",
        db_column="student_id",
    )
    teaching_class = models.ForeignKey(
        "teaching.TeachingClass",
        verbose_name="教学班",
        on_delete=models.RESTRICT,
        related_name="enrollments",
        db_column="teaching_class_id",
    )
    status = models.CharField(
        "状态", max_length=10, choices=Status.choices, default=Status.SELECTED
    )
    type = models.CharField(
        "修读类型", max_length=10, choices=Type.choices, default=Type.NORMAL
    )
    selected_at = models.DateTimeField("选课时间", default=timezone.now)
    dropped_at = models.DateTimeField("退课时间", blank=True, null=True)

    class Meta:
        db_table = "enrollment"
        verbose_name = "选课记录"
        verbose_name_plural = "选课记录"
        ordering = ["-selected_at", "-id"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(status="selected", dropped_at__isnull=True)
                    | models.Q(status="dropped", dropped_at__isnull=False)
                ),
                name="ck_enrollment_status_dropped_at",
            ),
            models.CheckConstraint(
                condition=models.Q(status__in=["selected", "dropped"]),
                name="ck_enrollment_status",
            ),
            models.CheckConstraint(
                condition=models.Q(type__in=["normal", "retake"]),
                name="ck_enrollment_type",
            ),
            models.UniqueConstraint(
                fields=["student", "teaching_class"],
                condition=models.Q(status="selected"),
                name="uq_enrollment_selected",
            ),
        ]
        indexes = [
            models.Index(
                fields=["student", "status"], name="idx_enrollment_student_status"
            ),
            models.Index(
                fields=["teaching_class", "status"],
                name="idx_enrollment_class_status",
            ),
        ]

    def __str__(self):
        return f"{self.student_id} -> {self.teaching_class_id} ({self.status})"
