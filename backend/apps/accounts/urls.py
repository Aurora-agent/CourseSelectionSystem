from django.urls import path

from . import views

urlpatterns = [
    path("auth/login", views.LoginView.as_view(), name="auth-login"),
    path("auth/refresh", views.RefreshView.as_view(), name="auth-refresh"),
    path("auth/me", views.MeView.as_view(), name="auth-me"),
    path("student/profile", views.StudentProfileView.as_view(), name="student-profile"),
    path("teacher/profile", views.TeacherProfileView.as_view(), name="teacher-profile"),
]
