# 接口与页面设计

- 版本：v2
- 日期：2026-11-05
- 配套：`docs/design.md`（规则）、`docs/database.md`（表与错误码）
- 基础路径：`/api`
- 认证：JWT（DRF + SimpleJWT）；Django Admin 使用 session
- 时区：`Asia/Shanghai`；日期时间用 ISO 8601，例如 `2026-09-01T08:00:00+08:00`

---

## 1. 通用约定

### 1.1 认证

- 登录成功返回 `access`、`refresh`、`user`。
- 前端把 token 存在 `localStorage`，请求头带 `Authorization: Bearer <access>`。
- access 默认 60 分钟，refresh 默认 7 天；401 时先用 refresh 换新 access，失败则跳登录页。
- 退出由前端清除 token，不设服务端登出接口。

### 1.2 响应与分页

成功响应直接返回业务对象；列表使用 DRF 分页：

```json
{
  "count": 42,
  "next": null,
  "previous": null,
  "results": []
}
```

### 1.3 错误响应

```json
{
  "code": "CLASS_FULL",
  "message": "教学班已满",
  "detail": {
    "teaching_class_id": 12,
    "capacity": 50,
    "selected_count": 50
  }
}
```

HTTP 状态：

| 状态 | 用途 |
|---|---|
| 400 | 参数错误、分数越界、权重和不等于 100、成绩项不匹配 |
| 401 | 未登录、token 无效或过期、用户名密码错误 |
| 403 | 角色不允许、教师访问非自己教学班 |
| 404 | 资源不存在（含未选课就退课） |
| 409 | 业务状态冲突（满员、时间冲突、重复选班、窗口关闭等） |

### 1.4 权限

| 接口组 | 学生 | 教师 | 管理员 |
|---|---|---|---|
| `/api/auth/*` | ✓ | ✓ | Django Admin session |
| `/api/student/*` | ✓（仅自己） | ✗ | ✗ |
| `/api/teacher/*` | ✗ | ✓（仅自己的教学班） | ✗ |
| `/admin/*` | ✗ | ✗ | ✓ |

教师访问教学班、成绩项、成绩时必须做对象级校验：`teaching_class.teacher_id` 必须等于当前教师。教师只能读写自己的教学班。

### 1.5 基础字典

`GET /api/meta`

登录后的学生、教师均可访问。用于前端填充院系筛选、学期筛选和课表节次时间，避免在页面里硬编码字典。

响应 200：

```json
{
  "departments": [
    { "id": 1, "code": "CS", "name": "计算机学院" }
  ],
  "semesters": [
    {
      "id": 1,
      "academic_year": "2025-2026",
      "term": 1,
      "term_name": "秋季",
      "is_current": true,
      "select_start": "2026-08-01T08:00:00+08:00",
      "select_end": "2026-12-15T23:00:00+08:00",
      "drop_deadline": "2026-12-10T23:00:00+08:00"
    }
  ],
  "periods": [
    { "period_no": 1, "start_time": "08:15", "end_time": "09:00" }
  ]
}
```

- `departments` 用于选课页的开课学院筛选。
- `semesters` 按学年、学期倒序，用于教师端学期筛选。
- `periods` 按节次升序，用于 5×12 课表的节次时间标签。

---

## 2. 认证接口

### 2.1 登录

`POST /api/auth/login`

```json
{ "username": "2024001", "password": "初始密码" }
```

响应 200：

```json
{
  "access": "<jwt>",
  "refresh": "<jwt>",
  "user": {
    "id": 7,
    "username": "2024001",
    "role": "student",
    "display_name": "张三",
    "student_id": 3,
    "teacher_id": null
  }
}
```

错误：`INVALID_CREDENTIALS`（401）；账号停用 `ACCOUNT_INACTIVE`（403）。

### 2.2 刷新 token

`POST /api/auth/refresh`

```json
{ "refresh": "<jwt>" }
```

响应 200：`{ "access": "<jwt>" }`。

### 2.3 当前用户

`GET /api/auth/me`

响应 200：与登录响应中的 `user` 相同，另加 `profile`：

- 学生：`student_no`、`name`、`major_name`、`department_name`、`admin_class`
- 教师：`teacher_no`、`name`、`title`、`department_name`

---

## 3. 学生接口

### 3.1 教学班列表

`GET /api/student/classes`

查询参数：

| 参数 | 类型 | 说明 |
|---|---|---|
| `semester_id` | int | 不传时用当前学期 |
| `keyword` | string | 匹配课程名称或课程代码 |
| `department_id` | int | 开课院系 |
| `weekday` | int | 1–5 |
| `period` | int | 1–12，匹配该节次落在 `period_start..period_end` 内的教学班 |
| `only_available` | bool | 只看 `remaining > 0` |
| `page` / `page_size` | int | 分页 |

默认只返回 `status='open'` 的教学班。响应项：

```json
{
  "id": 12,
  "class_code": "2025F-301038010-01",
  "section_no": "01",
  "course": { "id": 5, "code": "301038010", "name": "数据库原理", "credits": 3.0 },
  "semester": { "id": 1, "academic_year": "2025-2026", "term": 1 },
  "teacher_name": "李老师",
  "schedule": [
    { "weekday": 1, "period_start": 1, "period_end": 2, "week_start": 1, "week_end": 16, "classroom": "教五-302" }
  ],
  "capacity": 50,
  "selected_count": 42,
  "remaining": 8,
  "status": "open",
  "selected": false
}
```

### 3.2 教学班详情

`GET /api/student/classes/{id}`

返回同上，另加课程简介、主讲教师、完整排课。

### 3.3 选课

`POST /api/student/classes/{id}/select`

无请求体。内部调用 `fn_select_class(current_user.student_id, id)`。

响应 201：

```json
{ "enrollment_id": 88, "teaching_class_id": 12 }
```

错误：

| code | 场景 |
|---|---|
| `CLASS_NOT_OPEN` | 班级不是 open |
| `SELECT_WINDOW_CLOSED` | 不在选课窗口 |
| `DUPLICATE_CLASS` | 已选同一教学班 |
| `SAME_COURSE_SELECTED` | 同学期已选同课程其他教学班 |
| `CLASS_FULL` | 已满 |
| `TIME_CONFLICT` | 与已选课程时间冲突 |
| `ALREADY_PASSED` | 该课程已有合格成绩 |
| `STUDENT_INACTIVE` | 学生停用 |

### 3.4 退课

`POST /api/student/classes/{id}/drop`

无请求体。内部调用 `fn_drop_class(current_user.student_id, id)`。

响应 200：`{ "teaching_class_id": 12, "status": "dropped" }`。

错误：`NOT_ENROLLED`（404）、`DROP_WINDOW_CLOSED`（409）。

### 3.5 我的课表

`GET /api/student/timetable?semester_id=&week=`

- `semester_id` 不传时用当前学期。
- `week` 1–20；不传时返回该学期全部时段。

响应：

```json
{
  "semester_id": 1,
  "week": 3,
  "slots": [
    {
      "teaching_class_id": 12,
      "class_code": "2025F-301038010-01",
      "course_code": "301038010",
      "course_name": "数据库原理",
      "teacher_name": "李老师",
      "weekday": 1,
      "period_start": 1,
      "period_end": 2,
      "week_start": 1,
      "week_end": 16,
      "classroom": "教五-302"
    }
  ]
}
```

只返回 `week_start <= week <= week_end` 的时段（传 `week` 时）。

### 3.6 成绩查询

`GET /api/student/grades?semester_id=`

- 不传 `semester_id` 返回全部学期。
- 按学期分组返回。

响应项：

```json
{
  "semester": { "id": 1, "academic_year": "2025-2026", "term": 1 },
  "enrollments": [
    {
      "enrollment_id": 88,
      "teaching_class_id": 12,
      "class_code": "2025F-301038010-01",
      "course": { "code": "301038010", "name": "数据库原理", "credits": 3.0 },
      "teacher_name": "李老师",
      "type": "normal",
      "status": "selected",
      "items": [
        { "name": "平时", "weight": 30, "score": 85 },
        { "name": "期末", "weight": 70, "score": 78 }
      ],
      "total_score": 80.1,
      "is_pass": true,
      "graded": true
    }
  ]
}
```

`graded=false` 表示存在未录分项，`total_score` 和 `is_pass` 为 `null`。

### 3.7 个人信息

`GET /api/student/profile`

返回学号、姓名、性别、入学年份、专业、院系、行政班。

---

## 4. 教师接口

### 4.1 我的课程

`GET /api/teacher/classes?semester_id=`

只返回 `teaching_class.teacher_id` 等于当前教师的教学班；包含人数/容量。

### 4.2 教学班详情

`GET /api/teacher/classes/{id}`

非本人教学班返回 403。

### 4.3 学生名单

`GET /api/teacher/classes/{id}/students`

只返回 `status='selected'` 的学生：

```json
{
  "teaching_class_id": 12,
  "students": [
    {
      "student_id": 3,
      "student_no": "2024001",
      "name": "张三",
      "major_name": "软件工程",
      "admin_class": "2024级软工1班"
    }
  ]
}
```

### 4.4 读取成绩项

`GET /api/teacher/classes/{id}/grade-items`

```json
{
  "items": [
    { "id": 1, "name": "平时", "weight": 30, "sort_order": 1 },
    { "id": 2, "name": "期末", "weight": 70, "sort_order": 2 }
  ]
}
```

### 4.5 配置成绩项

`PUT /api/teacher/classes/{id}/grade-items`

整组替换，一次事务提交：

```json
{
  "items": [
    { "name": "平时", "weight": 30, "sort_order": 1 },
    { "name": "期末", "weight": 70, "sort_order": 2 }
  ]
}
```

规则：

- 仅主讲教师或管理员可写。
- 名称不能重复；权重 0–100；总和必须 100。
- 已存在成绩的成绩项不能删除；如需调整权重，先确认不会导致已录成绩失去归属。
- 校验失败返回 `WEIGHT_SUM_INVALID` 或 `VALIDATION_ERROR`。

### 4.6 读取成绩矩阵

`GET /api/teacher/classes/{id}/grades`

```json
{
  "teaching_class_id": 12,
  "grade_items": [
    { "id": 1, "name": "平时", "weight": 30 },
    { "id": 2, "name": "期末", "weight": 70 }
  ],
  "students": [
    {
      "student_id": 3,
      "student_no": "2024001",
      "name": "张三",
      "scores": { "1": 85, "2": 78 },
      "total_score": 80.1,
      "is_pass": true
    },
    {
      "student_id": 4,
      "student_no": "2024002",
      "name": "李四",
      "scores": { "1": 90, "2": null },
      "total_score": null,
      "is_pass": null
    }
  ]
}
```

### 4.7 批量录入/修改成绩

`PUT /api/teacher/classes/{id}/grades`

```json
{
  "grades": [
    { "student_id": 3, "grade_item_id": 1, "score": 85 },
    { "student_id": 3, "grade_item_id": 2, "score": 78 }
  ]
}
```

规则：

- 仅该教学班的主讲教师或管理员可写；教师不能改别人的教学班。
- 只能写本教学班的学生和本教学班的成绩项。
- 分数字段 0–100；后端同时受数据库 CHECK 约束。
- 成绩只更新 `updated_by_id` 和 `updated_at`，不保存修改历史。
- 已存在的 `(enrollment_id, grade_item_id)` 执行更新，不存在则插入。
- 响应返回更新后的总评；任一分项缺失则总评为 `null`。

错误：`PERMISSION_DENIED`（403）、`VALIDATION_ERROR`、`SCORE_OUT_OF_RANGE`、`GRADE_ITEM_MISMATCH`。

### 4.8 班级统计与排名

`GET /api/teacher/classes/{id}/stats`

```json
{
  "teaching_class_id": 12,
  "selected_count": 42,
  "graded_count": 40,
  "average_score": 76.5,
  "pass_rate": 0.9,
  "distribution": [
    { "range": "90-100", "count": 5 },
    { "range": "80-89", "count": 12 },
    { "range": "70-79", "count": 14 },
    { "range": "60-69", "count": 9 },
    { "range": "0-59", "count": 2 }
  ],
  "ranks": [
    { "student_id": 3, "student_no": "2024001", "name": "张三", "total_score": 95.0, "rank_no": 1 }
  ]
}
```

只统计 `total_score IS NOT NULL` 的已选学生。教师只能看自己教学班。

### 4.9 教师课表

`GET /api/teacher/timetable?semester_id=&week=`

与学生课表结构类似，额外返回 `teaching_class_id`。

### 4.10 个人信息

`GET /api/teacher/profile`

返回工号、姓名、职称、院系。

---

## 5. 管理端

管理端只使用 Django Admin，不提供 DRF 管理员接口。

### 5.1 Django Admin 配置

- 注册全部 14 张业务表模型。
- 新建教学班先保存为 `draft`，指定主讲教师、排课和成绩项后再置为 `open`；直接以 `open` 新建会因缺少主讲/排课被 `CLASS_NOT_READY` 拒绝。
- `TeachingClassAdmin` 内联：
  - `ClassScheduleInline`：星期、节次、周次、教室
  - `GradeItemInline`：成绩项与权重
  - 主讲教师是教学班表单上的普通外键字段，不做单独内联
- `list_display`、`list_filter`、`search_fields` 覆盖常用筛选：
  - 学生/教师：院系、专业、是否停用
  - 课程：院系、是否停用
  - 教学班：学期、课程、状态
  - 选课：学生、教学班、状态
  - 成绩：教学班、学生
- 账号管理：创建账号、设置初始密码、绑定学生/教师、启用/停用。

### 5.2 只读统计页

在 Django Admin 中增加只读页面：

- **全局统计**：学期选课人数、课程选课人数、教学班余量。
- **平均分前 10**：`v_student_avg_score` 中 `scope='all'` 按 `avg_score` 降序取 10。

这些页面不提供修改操作。

---

## 6. 错误码总表

| code | HTTP | 含义 |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | 用户名或密码错误 |
| `ACCOUNT_INACTIVE` | 403 | 账号停用 |
| `TOKEN_INVALID` | 401 | token 无效 |
| `TOKEN_EXPIRED` | 401 | token 过期 |
| `PERMISSION_DENIED` | 403 | 角色或对象权限不足 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `VALIDATION_ERROR` | 400 | 参数校验失败 |
| `CLASS_NOT_OPEN` | 409 | 教学班不是 open |
| `SELECT_WINDOW_CLOSED` | 409 | 不在选课窗口 |
| `DUPLICATE_CLASS` | 409 | 已选同一教学班 |
| `SAME_COURSE_SELECTED` | 409 | 同学期同课程已选其他班 |
| `CLASS_FULL` | 409 | 教学班已满 |
| `TIME_CONFLICT` | 409 | 时间冲突 |
| `ALREADY_PASSED` | 409 | 该课程已合格，不能重修 |
| `STUDENT_INACTIVE` | 409 | 学生已停用 |
| `NOT_ENROLLED` | 404 | 未选该教学班 |
| `DROP_WINDOW_CLOSED` | 409 | 超过退课截止 |
| `CLASS_NOT_READY` | 409 | 开班条件不满足（缺主讲/排课） |
| `CLASS_HAS_ENROLLMENTS` | 409 | 有选课记录，不能关闭/取消/改课程学期 |
| `CAPACITY_BELOW_ENROLLED` | 409 | 容量低于已选人数 |
| `TEACHER_CONFLICT` | 409 | 教师排课冲突 |
| `ROOM_CONFLICT` | 409 | 教室排课冲突 |
| `GRADE_ITEM_MISMATCH` | 400 | 成绩项不属于该选课的教学班 |
| `WEIGHT_SUM_INVALID` | 400 | 成绩项权重和不等于 100 |
| `SCORE_OUT_OF_RANGE` | 400 | 分数不在 0–100 |

---

## 7. 前端页面

技术：Astro + Bootstrap + Tailwind CSS；中文界面；按角色路由守卫。

| 路由 | 角色 | 页面 |
|---|---|---|
| `/login` | 公共 | 登录；成功后按角色跳转 |
| `/student/classes` | 学生 | 选课；按课程号/课程名/学院/时间筛选，列表选课/退课 |
| `/student/timetable` | 学生 | 5×12 课表；学期切换；显示所选学期全部课程，卡片显示课程、教师、教室、周次范围 |
| `/student/grades` | 学生 | 按学期查看分项、总评、是否及格、修读历史 |
| `/student/profile` | 学生 | 个人信息 |
| `/teacher/classes` | 教师 | 我的课程列表；按学期筛选 |
| `/teacher/classes/[id]` | 教师 | 教学班详情，四个页签：名单、成绩项、成绩录入、统计 |
| `/teacher/timetable` | 教师 | 教师课表；学期切换；显示所选学期自己的全部课程 |
| `/admin/` | 管理员 | Django Admin |

交互要求：

- 登录页采用两幕：首屏显示全屏星轨浑天球与品牌/刻度/星座装饰；登录页本身可滚动 200vh，滚动进度连续驱动球体左移、开屏装饰渐隐、登录卡渐显。登录成功后球体迁移到系统右下角背景，降低透明度与转速，不干扰阅读。
- 登录页与系统页面共用同一个持久 Canvas（Astro `ClientRouter` + `transition:persist`），登录成功使用客户端导航，避免画布重建。
- 系统页面背景动效必须遵循 `prefers-reduced-motion: reduce`，降级为静态帧。
- 选课按钮在满员、非 open、窗口外时禁用，并在接口返回错误时显示明确中文提示。
- 课表按周一至周五 × 12 节渲染；只渲染有课的格子；学期选择默认当前学期，显示该学期全部课程；周次只作为卡片上的范围展示。
- 成绩查询页不提供打印/导出按钮；成绩卡片保持统一宽高，某学期只有一门课时也不拉伸成整行大卡片。
- 成绩录入用表格矩阵：行是学生，列是成绩项；保存时批量提交。
- 教师端只显示自己的教学班；不属于自己的教学班不显示保存按钮。
- 所有金额/分数保留两位小数；空成绩显示“未录入”。

---

## 8. 开发顺序建议

1. 账号与 JWT 登录、角色路由。
2. 院系/专业/学生/教师/课程/学期/教室/节次的基础 CRUD（Django Admin）。
3. 教学班、主讲教师、排课（含冲突约束）。
4. 学生检索、选课/退课函数与异常提示。
5. 学生课表、学生成绩。
6. 教师成绩项、成绩录入、统计排名。
7. 管理员全局统计、平均分前 10。
8. 种子数据与答辩演示脚本。

每完成一项，按 `docs/functional-list.md` 的异常清单回归一次。
