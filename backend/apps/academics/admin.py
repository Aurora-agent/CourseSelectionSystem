from django.contrib import admin

from apps.common.admin import DatabaseErrorAdminMixin

from .models import Classroom, Course, Department, Major, Period, Semester


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "created_at")
    search_fields = ("code", "name")


@admin.register(Major)
class MajorAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "department")
    list_filter = ("department",)
    search_fields = ("code", "name")
    list_select_related = ("department",)


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "credits", "department", "is_active")
    list_filter = ("is_active", "department")
    search_fields = ("code", "name")
    list_select_related = ("department",)

    def has_delete_permission(self, request, obj=None):
        # 课程使用 is_active 停用，保留历史教学班与成绩。
        return False


@admin.register(Semester)
class SemesterAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    list_display = (
        "academic_year",
        "term",
        "start_date",
        "end_date",
        "select_start",
        "select_end",
        "drop_deadline",
        "is_current",
    )
    list_filter = ("is_current", "term")
    search_fields = ("academic_year",)


@admin.register(Classroom)
class ClassroomAdmin(admin.ModelAdmin):
    list_display = ("building", "room_no", "capacity")
    search_fields = ("building", "room_no")


@admin.register(Period)
class PeriodAdmin(admin.ModelAdmin):
    list_display = ("period_no", "start_time", "end_time")
    ordering = ("period_no",)
