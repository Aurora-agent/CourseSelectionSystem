"""后端接口演示脚本（只读 + 被拒绝的选课请求，不修改演示数据）。

前置条件：
    python manage.py migrate
    python manage.py seed_demo --reset
    python manage.py runserver

运行：
    python scripts/demo_api.py
"""

import json
import os
import sys
import urllib.error
import urllib.request


BASE = os.getenv("API_BASE", "http://127.0.0.1:8000")


def call(method, path, token=None, body=None):
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(
        BASE + path, data=data, headers=headers, method=method
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {"raw": raw}
        return exc.code, payload


def show(title, status, payload):
    print(f"\n=== {title}  HTTP {status}")
    print(json.dumps(payload, ensure_ascii=False, indent=2)[:1600])


def login(username, password):
    status, payload = call(
        "POST", "/api/auth/login", body={"username": username, "password": password}
    )
    show(f"登录 {username}", status, payload)
    if status != 200:
        sys.exit("登录失败，请确认服务已启动且已执行 seed_demo")
    return payload["access"]


def find_class(classes, class_code):
    for row in classes:
        if row["class_code"] == class_code:
            return row
    return None


def main():
    token = login("2024001", "student123")

    status, payload = call("GET", "/api/student/classes?page_size=100", token)
    show("张三检索当前学期教学班", status, payload)
    classes = payload["results"]
    db_01 = find_class(classes, "2026F-301038010-01")
    db_02 = find_class(classes, "2026F-301038010-02")
    ds_full = find_class(classes, "2026F-301038020-01")

    if db_01:
        status, payload = call(
            "POST", f"/api/student/classes/{db_01['id']}/select", token
        )
        show("重复选择已选教学班", status, payload)
    if db_02:
        status, payload = call(
            "POST", f"/api/student/classes/{db_02['id']}/select", token
        )
        show("同学期同课程选第二个班", status, payload)
    if ds_full:
        status, payload = call(
            "POST", f"/api/student/classes/{ds_full['id']}/select", token
        )
        show("选择已满教学班", status, payload)

    # 用吴十演示时间冲突：已选 Web 应用开发 01（周五 8-9 节），再选编译原理 02（周五 8-9 节）。
    conflict_token = login("2024008", "student123")
    status, payload = call("GET", "/api/student/classes?page_size=100", conflict_token)
    classes = payload["results"] if status == 200 else []
    comp_02 = find_class(classes, "2026F-301038100-02")
    if comp_02:
        status, payload = call(
            "POST", f"/api/student/classes/{comp_02['id']}/select", conflict_token
        )
        show("吴十选择时间冲突教学班（编译原理 02 与 Web 应用开发 01 同为周五 8-9 节）", status, payload)

    status, payload = call("GET", "/api/student/timetable?week=3", token)
    show("张三第 3 周课表", status, payload)

    status, payload = call("GET", "/api/student/grades", token)
    show("张三成绩（含重修历史与未录完分项）", status, payload)

    teacher_token = login("T001", "teacher123")
    status, payload = call("GET", "/api/teacher/classes", teacher_token)
    show("李明的教学班", status, payload)
    if payload.get("results"):
        class_id = payload["results"][0]["id"]
        for path, title in [
            (f"/api/teacher/classes/{class_id}/students", "教学班名单"),
            (f"/api/teacher/classes/{class_id}/grade-items", "成绩项"),
            (f"/api/teacher/classes/{class_id}/grades", "成绩矩阵"),
            (f"/api/teacher/classes/{class_id}/stats", "班级统计与排名"),
        ]:
            status, payload = call("GET", path, teacher_token)
            show(title, status, payload)

    print("\n演示完成。")


if __name__ == "__main__":
    main()
