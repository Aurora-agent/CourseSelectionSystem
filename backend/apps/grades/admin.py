from django.contrib import admin

from apps.common.admin import DatabaseErrorAdminMixin

from .models import Grade, GradeItem


@admin.register(GradeItem)
class GradeItemAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    list_display = (
        "id",
        "teaching_class",
        "name",
        "weight",
        "sort_order",
    )
    list_filter = (
        "teaching_class__semester",
        "teaching_class__course__department",
    )
    search_fields = (
        "name",
        "teaching_class__class_code",
        "teaching_class__course__name",
    )
    list_select_related = ("teaching_class",)


@admin.register(Grade)
class GradeAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    list_display = (
        "id",
        "enrollment",
        "grade_item",
        "score",
        "updated_by",
        "updated_at",
    )
    list_filter = (
        "grade_item__teaching_class__semester",
        "grade_item__teaching_class",
    )
    search_fields = (
        "enrollment__student__student_no",
        "enrollment__student__name",
        "grade_item__name",
    )
    list_select_related = ("enrollment__student", "grade_item")
    raw_id_fields = ("enrollment", "grade_item")
    readonly_fields = ("created_at", "updated_at")

    def has_delete_permission(self, request, obj=None):
        # 成绩记录不允许物理删除。
        return False

    def save_model(self, request, obj, form, change):
        if request.user.is_authenticated:
            obj.updated_by = request.user
        super().save_model(request, obj, form, change)
