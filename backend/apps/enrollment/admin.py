from django.contrib import admin

from .models import Enrollment


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    """选课记录只读：写入必须经过 fn_select_class / fn_drop_class。"""

    list_display = (
        "id",
        "student",
        "teaching_class",
        "status",
        "type",
        "selected_at",
        "dropped_at",
    )
    list_filter = (
        "status",
        "type",
        "teaching_class__semester",
        "teaching_class__course__department",
    )
    search_fields = (
        "student__student_no",
        "student__name",
        "teaching_class__class_code",
        "teaching_class__course__name",
    )
    list_select_related = ("student", "teaching_class__course")
    date_hierarchy = "selected_at"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
