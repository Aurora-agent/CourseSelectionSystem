from django.urls import path

from . import views

urlpatterns = [
    path("student/grades", views.StudentGradesView.as_view(), name="student-grades"),
    path(
        "teacher/classes/<int:pk>/grade-items",
        views.TeacherGradeItemView.as_view(),
        name="teacher-grade-items",
    ),
    path(
        "teacher/classes/<int:pk>/grades",
        views.TeacherGradeMatrixView.as_view(),
        name="teacher-grades",
    ),
    path(
        "teacher/classes/<int:pk>/stats",
        views.TeacherClassStatsView.as_view(),
        name="teacher-class-stats",
    ),
]
