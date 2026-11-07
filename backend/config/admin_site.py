from django.contrib.admin import AdminSite
from django.shortcuts import render
from django.urls import path

from apps.common.db import fetch_all


class CourseAdminSite(AdminSite):
    site_header = "学生选课与成绩管理系统"
    site_title = "选课系统管理"
    index_title = "管理后台"
    index_template = "admin/course_index.html"

    def get_urls(self):
        custom_urls = [
            path(
                "stats/",
                self.admin_view(self.stats_view),
                name="course-stats",
            ),
            path(
                "top-averages/",
                self.admin_view(self.top_averages_view),
                name="course-top-averages",
            ),
        ]
        return custom_urls + super().get_urls()

    def stats_view(self, request):
        semester_stats = fetch_all(
            """
            SELECT s.id,
                   s.academic_year,
                   s.term,
                   s.is_current,
                   COUNT(e.id) FILTER (WHERE e.status = 'selected') AS selected_count,
                   COUNT(DISTINCT tc.id) AS class_count
            FROM semester s
            LEFT JOIN teaching_class tc ON tc.semester_id = s.id
            LEFT JOIN enrollment e ON e.teaching_class_id = tc.id
            GROUP BY s.id
            ORDER BY s.academic_year DESC, s.term DESC
            """
        )
        course_stats = fetch_all(
            """
            SELECT ce.*, s.academic_year, s.term
            FROM v_course_enrollment ce
            JOIN semester s ON s.id = ce.semester_id
            ORDER BY s.academic_year DESC, s.term DESC, ce.course_code
            """
        )
        class_stats = fetch_all(
            """
            SELECT ce.*, s.academic_year, s.term
            FROM v_class_enrollment ce
            JOIN semester s ON s.id = ce.semester_id
            ORDER BY s.academic_year DESC, s.term DESC, ce.class_code
            """
        )
        context = {
            **self.each_context(request),
            "title": "全局统计",
            "semester_stats": semester_stats,
            "course_stats": course_stats,
            "class_stats": class_stats,
        }
        return render(request, "admin/course_stats.html", context)

    def top_averages_view(self, request):
        rows = fetch_all(
            """
            SELECT a.student_id,
                   s.student_no,
                   s.name,
                   m.name AS major_name,
                   a.avg_score,
                   a.course_count
            FROM v_student_avg_score a
            JOIN student s ON s.id = a.student_id
            LEFT JOIN major m ON m.id = s.major_id
            WHERE a.scope = 'all'
            ORDER BY a.avg_score DESC, s.student_no
            LIMIT 10
            """
        )
        context = {
            **self.each_context(request),
            "title": "平均分前 10",
            "rows": rows,
        }
        return render(request, "admin/course_top_averages.html", context)
