# -*- coding: utf-8 -*-
"""采集课程报告用的系统截图。运行前需启动 backend:8000 与 frontend:4321。"""
import sys, os
sys.stdout.reconfigure(encoding='utf-8')
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
BASE = "http://127.0.0.1:4321"
OUT = os.path.join(os.path.dirname(__file__), "screens")
os.makedirs(OUT, exist_ok=True)

def shot(page, name, wait=900):
    page.wait_for_timeout(wait)
    page.evaluate("document.fonts.ready")
    path = os.path.join(OUT, name + ".png")
    page.screenshot(path=path)
    print("saved", name, page.url)

def new_page(ctx):
    page = ctx.new_page()
    page.set_default_timeout(20000)
    return page

def login_ui(page, username, password, expect):
    page.goto(BASE + "/login", wait_until="networkidle")
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(900)
    page.fill('input[name="username"]', username)
    page.fill('input[name="password"]', password)
    page.click("#login-submit")
    page.wait_for_url(expect, timeout=20000)
    page.wait_for_load_state("networkidle")

def login_admin(page):
    page.goto(BASE.replace("4321", "8000") + "/admin/login/?next=/admin/", wait_until="networkidle")
    page.fill("#id_username", "admin")
    page.fill("#id_password", "admin123456")
    page.click('input[type="submit"]')
    page.wait_for_url("**/admin/**", timeout=20000)
    page.wait_for_load_state("networkidle")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox", "--hide-scrollbars"])
    def make_ctx():
        c = browser.new_context(viewport={"width": 1600, "height": 1000}, device_scale_factor=2,
                                locale="zh-CN", timezone_id="Asia/Shanghai")
        c.add_init_script("localStorage.setItem('css.theme','light');")
        return c

    # 学生端
    ctx = make_ctx()
    page = new_page(ctx)
    login_ui(page, "2024001", "student123", "**/student/**")
    page.wait_for_selector("tr.course-row")
    shot(page, "01_student_classes")

    page.goto(BASE + "/student/timetable", wait_until="networkidle")
    page.wait_for_timeout(1200)
    shot(page, "02_student_timetable")

    page.goto(BASE + "/student/grades", wait_until="networkidle")
    page.wait_for_timeout(1200)
    shot(page, "03_student_grades")

    page.goto(BASE + "/student/profile", wait_until="networkidle")
    page.wait_for_timeout(900)
    shot(page, "04_student_profile")

    # 异常：同学期同课程（张三已选数据库原理 01，尝试 02）
    page.goto(BASE + "/student/classes", wait_until="networkidle")
    page.wait_for_selector('tr.course-row[data-id="88"] [data-action="select"]')
    page.click('tr.course-row[data-id="88"] [data-action="select"]')
    page.wait_for_selector(".app-toast--error", timeout=10000)
    shot(page, "05_error_same_course", wait=600)

    # 异常：时间冲突（李四已选数据结构 01 周一 1-2，尝试数据库原理 01 周一 1-2）
    ctx2 = make_ctx()
    page2 = new_page(ctx2)
    login_ui(page2, "2024002", "student123", "**/student/**")
    page2.wait_for_selector('tr.course-row[data-id="83"] [data-action="select"]')
    page2.click('tr.course-row[data-id="83"] [data-action="select"]')
    page2.wait_for_selector(".app-toast--error", timeout=10000)
    shot(page2, "06_error_time_conflict", wait=600)

    # 教师端
    ctx3 = make_ctx()
    page3 = new_page(ctx3)
    login_ui(page3, "T001", "teacher123", "**/teacher/**")
    page3.wait_for_timeout(1000)
    shot(page3, "07_teacher_classes")

    page3.goto(BASE + "/teacher/classes/83", wait_until="networkidle")
    page3.wait_for_selector('[data-tab="students"]', state="attached", timeout=15000)
    page3.wait_for_timeout(1200)
    page3.click('[data-tab="students"]')
    page3.wait_for_timeout(700)
    shot(page3, "08_teacher_students")

    page3.click('[data-tab="grades"]')
    page3.wait_for_selector(".score-input", state="attached", timeout=15000)
    page3.wait_for_timeout(900)
    shot(page3, "09_teacher_grades")

    page3.click('[data-tab="stats"]')
    page3.wait_for_timeout(1200)
    shot(page3, "10_teacher_stats")

    page3.goto(BASE + "/teacher/timetable", wait_until="networkidle")
    page3.wait_for_timeout(1200)
    shot(page3, "11_teacher_timetable")

    # 异常：权重和不等于 100（84 班无成绩，可重新配置）
    page3.goto(BASE + "/teacher/classes/84", wait_until="networkidle")
    page3.wait_for_selector('[data-tab="items"]', state="attached", timeout=15000)
    page3.wait_for_timeout(1000)
    page3.click('[data-tab="items"]')
    page3.wait_for_selector('[data-action="edit-items"]', state="visible", timeout=15000)
    page3.click('[data-action="edit-items"]')
    page3.wait_for_selector('[data-item-field="weight"]', state="visible")
    inputs = page3.locator('[data-item-field="weight"]')
    inputs.nth(1).fill("40")
    page3.click('[data-action="save-items"]')
    page3.wait_for_selector(".app-toast--error", state="visible", timeout=10000)
    shot(page3, "12_error_weight_sum", wait=600)

    # 异常：分数越界（83 班成绩录入）
    page3.goto(BASE + "/teacher/classes/83", wait_until="networkidle")
    page3.wait_for_selector('[data-tab="grades"]', state="attached", timeout=15000)
    page3.wait_for_timeout(1000)
    page3.click('[data-tab="grades"]')
    page3.wait_for_selector(".score-input", state="attached", timeout=15000)
    page3.wait_for_timeout(800)
    page3.locator(".score-input").first.fill("120")
    page3.click('[data-action="save-grades"]')
    page3.wait_for_selector(".app-toast--error", state="visible", timeout=10000)
    shot(page3, "13_error_score_range", wait=600)

    # 管理端
    ctx4 = make_ctx()
    page4 = new_page(ctx4)
    login_admin(page4)
    shot(page4, "14_admin_index")
    page4.goto(BASE.replace("4321", "8000") + "/admin/stats/", wait_until="networkidle")
    page4.wait_for_timeout(800)
    shot(page4, "15_admin_stats")
    page4.goto(BASE.replace("4321", "8000") + "/admin/top-averages/", wait_until="networkidle")
    page4.wait_for_timeout(800)
    shot(page4, "16_admin_top_averages")

    browser.close()
print("done")
