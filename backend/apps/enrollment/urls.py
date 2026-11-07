from django.urls import path

from . import views

urlpatterns = [
    path("classes", views.StudentClassListView.as_view(), name="student-class-list"),
    path(
        "classes/<int:pk>",
        views.StudentClassDetailView.as_view(),
        name="student-class-detail",
    ),
    path(
        "classes/<int:pk>/select",
        views.StudentSelectView.as_view(),
        name="student-class-select",
    ),
    path(
        "classes/<int:pk>/drop",
        views.StudentDropView.as_view(),
        name="student-class-drop",
    ),
    path("timetable", views.StudentTimetableView.as_view(), name="student-timetable"),
]
