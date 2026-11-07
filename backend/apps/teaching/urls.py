from django.urls import path

from . import views

urlpatterns = [
    path("classes", views.TeacherClassListView.as_view(), name="teacher-class-list"),
    path(
        "classes/<int:pk>",
        views.TeacherClassDetailView.as_view(),
        name="teacher-class-detail",
    ),
    path(
        "classes/<int:pk>/students",
        views.TeacherStudentListView.as_view(),
        name="teacher-class-students",
    ),
    path("timetable", views.TeacherTimetableView.as_view(), name="teacher-timetable"),
]
