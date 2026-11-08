from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.academics.urls")),
    path("api/student/", include("apps.enrollment.urls")),
    path("api/", include("apps.grades.urls")),
    path("api/teacher/", include("apps.teaching.urls")),
    path("admin/", admin.site.urls),
]
