from django import forms
from django.contrib import admin
from django.contrib.auth.models import Group, User
from django.core.exceptions import ValidationError

from apps.common.admin import DatabaseErrorAdminMixin

from .models import Account, Student, Teacher

for model in (User, Group):
    try:
        admin.site.unregister(model)
    except Exception:
        pass


class AccountRoleMixin:
    def clean(self):
        cleaned = super().clean()
        role = cleaned.get("role")
        student = cleaned.get("student")
        teacher = cleaned.get("teacher")
        is_staff = cleaned.get("is_staff")

        if role == Account.Role.STUDENT:
            if student is None or teacher is not None:
                raise ValidationError("学生账号必须且只能绑定一个学生")
        elif role == Account.Role.TEACHER:
            if teacher is None or student is not None:
                raise ValidationError("教师账号必须且只能绑定一个教师")
        elif role == Account.Role.ADMIN:
            if student is not None or teacher is not None:
                raise ValidationError("管理员账号不能绑定学生或教师")
            if not is_staff:
                raise ValidationError("管理员账号必须勾选“可进入管理后台”")
        if role in (Account.Role.STUDENT, Account.Role.TEACHER) and is_staff:
            raise ValidationError("学生/教师账号不能进入管理后台")
        return cleaned


class AccountCreationForm(AccountRoleMixin, forms.ModelForm):
    password = forms.CharField(
        label="初始密码",
        widget=forms.PasswordInput,
        min_length=6,
        help_text="保存时使用 Django 密码哈希存储",
    )

    class Meta:
        model = Account
        fields = (
            "username",
            "password",
            "role",
            "student",
            "teacher",
            "is_active",
            "is_staff",
            "is_superuser",
        )

    def save(self, commit=True):
        account = super().save(commit=False)
        account.set_password(self.cleaned_data["password"])
        if commit:
            account.save()
            self.save_m2m()
        return account


class AccountChangeForm(AccountRoleMixin, forms.ModelForm):
    new_password = forms.CharField(
        label="重置密码",
        widget=forms.PasswordInput,
        required=False,
        min_length=6,
        help_text="留空表示不修改密码",
    )

    class Meta:
        model = Account
        fields = "__all__"

    def save(self, commit=True):
        account = super().save(commit=False)
        new_password = self.cleaned_data.get("new_password")
        if new_password:
            account.set_password(new_password)
        if commit:
            account.save()
            self.save_m2m()
        return account


@admin.register(Account)
class AccountAdmin(DatabaseErrorAdminMixin, admin.ModelAdmin):
    form = AccountChangeForm
    add_form = AccountCreationForm
    list_display = (
        "username",
        "role",
        "display_name",
        "is_active",
        "is_staff",
        "last_login",
    )
    list_filter = ("role", "is_active", "is_staff")
    search_fields = (
        "username",
        "student__student_no",
        "student__name",
        "teacher__teacher_no",
        "teacher__name",
    )
    readonly_fields = ("password", "last_login", "created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "username",
                    "password",
                    "new_password",
                    "role",
                    "student",
                    "teacher",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                )
            },
        ),
        ("时间", {"fields": ("last_login", "created_at", "updated_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "fields": (
                    "username",
                    "password",
                    "role",
                    "student",
                    "teacher",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                )
            },
        ),
    )

    def get_form(self, request, obj=None, change=False, **kwargs):
        if not change:
            kwargs["form"] = self.add_form
        return super().get_form(request, obj, change=change, **kwargs)

    def get_fieldsets(self, request, obj=None):
        if obj is None:
            return self.add_fieldsets
        return super().get_fieldsets(request, obj)

    @admin.display(description="姓名")
    def display_name(self, obj):
        return obj.display_name


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = (
        "student_no",
        "name",
        "gender",
        "enrollment_year",
        "major",
        "admin_class",
        "is_active",
    )
    list_filter = ("is_active", "gender", "major__department", "major")
    search_fields = ("student_no", "name", "admin_class")
    list_select_related = ("major",)

    def has_delete_permission(self, request, obj=None):
        # 学生使用 is_active 停用，保留历史选课与成绩。
        return False


@admin.register(Teacher)
class TeacherAdmin(admin.ModelAdmin):
    list_display = ("teacher_no", "name", "title", "department", "is_active")
    list_filter = ("is_active", "department")
    search_fields = ("teacher_no", "name")
    list_select_related = ("department",)

    def has_delete_permission(self, request, obj=None):
        # 教师使用 is_active 停用，保留历史任课记录。
        return False
