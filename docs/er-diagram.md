# 数据库 ER 图（14 张业务表）

- 日期：2026-11-28
- 依据：`docs/database.md` 表结构、`docs/functional-list.md` §4 关系摘要
- 说明：`period` 是独立节次字典，`class_schedule.period_start/period_end` 只存节次号，**没有外键**；图中不画连线。
- `account` 与学生/教师为 1:1 可选关系；管理员账号的 `student_id`、`teacher_id` 均为空。

```mermaid
erDiagram
    DEPARTMENT ||--o{ MAJOR : "开设专业"
    DEPARTMENT ||--o{ TEACHER : "隶属教师"
    DEPARTMENT ||--o{ COURSE : "开课"
    MAJOR ||--o{ STUDENT : "培养"
    STUDENT |o--o| ACCOUNT : "拥有账号"
    TEACHER |o--o| ACCOUNT : "拥有账号"
    TEACHER |o--o{ TEACHING_CLASS : "主讲"
    COURSE ||--o{ TEACHING_CLASS : "开设教学班"
    SEMESTER ||--o{ TEACHING_CLASS : "学期开课"
    CLASSROOM ||--o{ CLASS_SCHEDULE : "排课教室"
    TEACHING_CLASS ||--o{ CLASS_SCHEDULE : "排课"
    STUDENT ||--o{ ENROLLMENT : "选课"
    TEACHING_CLASS ||--o{ ENROLLMENT : "被选"
    TEACHING_CLASS ||--o{ GRADE_ITEM : "设置成绩项"
    ENROLLMENT ||--o{ GRADE : "获得成绩"
    GRADE_ITEM ||--o{ GRADE : "对应成绩"

    DEPARTMENT {
        bigint id PK
        varchar code UK "院系代码"
        varchar name UK "院系名称"
        timestamptz created_at
    }
    MAJOR {
        bigint id PK
        bigint department_id FK
        varchar code UK "专业代码"
        varchar name "专业名称"
        timestamptz created_at
    }
    STUDENT {
        bigint id PK
        varchar student_no UK "学号"
        varchar name "姓名"
        char gender "M/F/O"
        smallint enrollment_year "入学年份"
        bigint major_id FK
        varchar admin_class "行政班"
        boolean is_active "停用标记"
    }
    TEACHER {
        bigint id PK
        varchar teacher_no UK "工号"
        varchar name "姓名"
        varchar title "职称"
        bigint department_id FK
        boolean is_active "停用标记"
    }
    ACCOUNT {
        bigint id PK
        varchar username UK "登录名"
        varchar password "密码哈希"
        varchar role "student/teacher/admin"
        bigint student_id FK "学生账号"
        bigint teacher_id FK "教师账号"
        boolean is_active
        boolean is_staff "Admin 权限"
    }
    COURSE {
        bigint id PK
        varchar code UK "课程号"
        varchar name "课程名"
        numeric credits "学分"
        bigint department_id FK "开课院系"
        boolean is_active
    }
    SEMESTER {
        bigint id PK
        varchar academic_year "学年"
        smallint term "1秋/2春"
        date start_date
        date end_date
        timestamptz select_start "选课开始"
        timestamptz select_end "选课结束"
        timestamptz drop_deadline "退课截止"
        boolean is_current "当前学期"
    }
    CLASSROOM {
        bigint id PK
        varchar building "教学楼"
        varchar room_no "房间号"
        smallint capacity "容量"
    }
    PERIOD {
        bigint id PK
        smallint period_no UK "1-12 节"
        time start_time "开始"
        time end_time "结束"
    }
    TEACHING_CLASS {
        bigint id PK
        varchar class_code UK "教学班号"
        bigint course_id FK
        bigint semester_id FK
        bigint teacher_id FK "主讲教师"
        smallint capacity "选课容量"
        varchar status "draft/open/closed/cancelled"
    }
    CLASS_SCHEDULE {
        bigint id PK
        bigint teaching_class_id FK
        smallint weekday "1-5"
        smallint period_start "起始节"
        smallint period_end "结束节"
        smallint week_start "起始周"
        smallint week_end "结束周"
        bigint classroom_id FK
    }
    ENROLLMENT {
        bigint id PK
        bigint student_id FK
        bigint teaching_class_id FK
        varchar status "selected/dropped"
        varchar type "normal/retake"
        timestamptz selected_at
        timestamptz dropped_at
    }
    GRADE_ITEM {
        bigint id PK
        bigint teaching_class_id FK
        varchar name "成绩项名称"
        numeric weight "权重"
        smallint sort_order "排序"
    }
    GRADE {
        bigint id PK
        bigint enrollment_id FK
        bigint grade_item_id FK
        numeric score "0-100"
        bigint updated_by_id FK "录入账号"
        timestamptz updated_at
    }
```

## 关系基数

| 关系 | 基数 | 说明 |
|---|---|---|
| `department` → `major` / `teacher` / `course` | 1:N | 被引用时 RESTRICT |
| `major` → `student` | 1:N | 学生归属一个专业 |
| `student` / `teacher` → `account` | 1:1（可选） | 管理员账号两者皆空 |
| `teacher` → `teaching_class` | 1:N（可空） | 教学班只有一个主讲教师 |
| `course` / `semester` → `teaching_class` | 1:N | 同一课程可在不同学期开多个班 |
| `teaching_class` → `class_schedule` | 1:N | 一个班可有多个排课时段 |
| `classroom` → `class_schedule` | 1:N | 教室冲突由 EXCLUDE 约束保证 |
| `student` ↔ `teaching_class` | N:M | 经 `enrollment`，带 status/type |
| `teaching_class` → `grade_item` | 1:N | 成绩项权重和必须 100 |
| `enrollment` ↔ `grade_item` | N:M | 经 `grade` 形成成绩矩阵 |

> 完整字段、约束、索引见 `docs/database.md`；图中只保留主键、外键和关键业务字段。
