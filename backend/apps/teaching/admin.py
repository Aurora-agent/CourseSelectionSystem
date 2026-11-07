from decimal import Decimal

from django import forms
from django.contrib import admin
from django.core.exceptions import ValidationError

from apps.common.admin import DatabaseErrorAdminMixin
from apps.grades.models import GradeItem

from .models import ClassSchedule, TeachingClass


class ClassScheduleInline(admin.TabularInline):
    model = ClassSchedule
    extra = 1
    fields = ("weekday", "period_start", "period_end", "week_start", "week_end", "classroom")


class GradeItemInlineFormSet(forms.BaseInlineFormSet):
    def clean(self):
        super().clean()
        if any(self.errors):
            return
        active = []
        for form in self.forms:
            data = getattr(form, "cleaned_data", None)
            if not data or data.get("DELETE"):
                continue
            if data.get("name") and data.get("weight") is not None:
                active.append(data)
        if active:
            total = sum(Decimal(str(row["weight"])) for row in active)
            if total != Decimal("100.00"):
                raise ValidationError(
                    f"成绩项权重之和必须为 100（当前 {total}）"
                )


class GradeItemInline(admin.TabularInline):
    model = GradeItem
    formset = GradeItemInlineFormSet
    extra = 1
    fields = ("name", "weight", "sort_order")


@admin.register(TeachingClass)
class TeachingClassAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    list_display = (
        "class_code",
        "course",
        "semester",
        "teacher",
        "capacity",
        "selected_count",
        "status",
    )
    list_filter = ("status", "semester", "course__department")
    search_fields = ("class_code", "course__code", "course__name", "teacher__name")
    list_select_related = ("course", "semester", "teacher")
    inlines = (ClassScheduleInline, GradeItemInline)

    @admin.display(description="已选人数")
    def selected_count(self, obj):
        return obj.enrollments.filter(status="selected").count()


@admin.register(ClassSchedule)
class ClassScheduleAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    list_display = (
        "teaching_class",
        "weekday",
        "period_start",
        "period_end",
        "week_start",
        "week_end",
        "classroom",
    )
    list_filter = ("weekday", "classroom")
    search_fields = ("teaching_class__class_code", "teaching_class__course__name")
    list_select_related = ("teaching_class", "classroom")
