from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class GradeItem(models.Model):
    """教学班自定义的成绩项，权重之和必须为 100。"""

    teaching_class = models.ForeignKey(
        "teaching.TeachingClass",
        verbose_name="教学班",
        on_delete=models.CASCADE,
        related_name="grade_items",
        db_column="teaching_class_id",
    )
    name = models.CharField("成绩项名称", max_length=50)
    weight = models.DecimalField(
        "权重",
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01")), MaxValueValidator(Decimal("100"))],
    )
    sort_order = models.SmallIntegerField("排序", default=0)
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "grade_item"
        verbose_name = "成绩项"
        verbose_name_plural = "成绩项"
        ordering = ["teaching_class_id", "sort_order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["teaching_class", "name"],
                name="uq_grade_item_class_name",
            ),
            models.CheckConstraint(
                condition=Q(weight__gt=0) & Q(weight__lte=100),
                name="ck_grade_item_weight_range",
            ),
        ]
        indexes = [
            models.Index(fields=["teaching_class"], name="idx_grade_item_class"),
        ]

    def __str__(self):
        return f"{self.name} ({self.weight})"


class Grade(models.Model):
    """某次选课在某成绩项上的分数。"""

    enrollment = models.ForeignKey(
        "enrollment.Enrollment",
        verbose_name="选课记录",
        on_delete=models.RESTRICT,
        related_name="grades",
        db_column="enrollment_id",
    )
    grade_item = models.ForeignKey(
        GradeItem,
        verbose_name="成绩项",
        on_delete=models.RESTRICT,
        related_name="grades",
        db_column="grade_item_id",
    )
    score = models.DecimalField(
        "分数",
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0")), MaxValueValidator(Decimal("100"))],
    )
    updated_by = models.ForeignKey(
        "accounts.Account",
        verbose_name="最后修改人",
        on_delete=models.SET_NULL,
        related_name="updated_grades",
        db_column="updated_by_id",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField("创建时间", default=timezone.now)
    updated_at = models.DateTimeField("更新时间", auto_now=True)

    class Meta:
        db_table = "grade"
        verbose_name = "成绩"
        verbose_name_plural = "成绩"
        ordering = ["enrollment_id", "grade_item_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["enrollment", "grade_item"],
                name="uq_grade_enrollment_item",
            ),
            models.CheckConstraint(
                condition=Q(score__gte=0) & Q(score__lte=100),
                name="ck_grade_score_range",
            ),
        ]
        indexes = [
            models.Index(fields=["enrollment"], name="idx_grade_enrollment"),
            models.Index(fields=["grade_item"], name="idx_grade_item"),
        ]

    def __str__(self):
        return f"{self.enrollment_id}/{self.grade_item_id}: {self.score}"
