# 数据库设计 — 14 张业务表

- 版本：v2（删除补考/缓考）
- 日期：2026-11-05
- 配套：`docs/design.md`（功能与规则）、`docs/api.md`（接口与错误码）
- 数据库：PostgreSQL 14+
- Schema 真源：Django migrations 建表；本文件描述的表结构必须与迁移一致。视图、函数、触发器、EXCLUDE、延迟约束放在 `backend/db/schema_extra.sql`，通过 `RunSQL` 迁移执行。

## 0. 全局约定

- 主键统一 `id bigint`，Django 使用 `BigAutoField`。
- 外键列统一 `<实体>_id`，例如 `student_id`、`teaching_class_id`。
- 标识符英文小写 snake_case，表名单数；中文解释写在 COMMENT 和本文档。
- 时间统一 `timestamptz`，业务时区 `Asia/Shanghai`。
- 金额/分数用 `numeric`，不用浮点。
- 除特别说明外，普通外键 `ON DELETE RESTRICT`；教学班的下属组成（排课、成绩项）使用 `ON DELETE CASCADE`。
- 本文件只统计 14 张业务表；Django 自带的 `django_migrations`、`django_content_type`、`auth_permission`、`django_admin_log`、`django_session` 及权限 M2M 表不计入。

### 表清单

| 分组 | 表 |
|---|---|
| 组织与人员 | `department`、`major`、`student`、`teacher`、`account` |
| 教学基础 | `course`、`semester`、`classroom`、`period`、`teaching_class`、`class_schedule` |
| 选课与成绩 | `enrollment`、`grade_item`、`grade` |

---

## 1. 组织与人员

### 1.1 `department` 院系

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| code | varchar(20) | 否 | | UNIQUE，院系代码 |
| name | varchar(100) | 否 | | UNIQUE，院系名称 |
| created_at | timestamptz | 否 | now() | |

删除：被 `major`、`course`、`teacher` 引用时 RESTRICT。

### 1.2 `major` 专业

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| department_id | bigint | 否 | | FK → department(id) RESTRICT |
| code | varchar(20) | 否 | | UNIQUE，专业代码 |
| name | varchar(100) | 否 | | |
| created_at | timestamptz | 否 | now() | |

约束：`UNIQUE (department_id, name)`。
索引：`idx_major_department (department_id)`。

### 1.3 `student` 学生

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| student_no | varchar(20) | 否 | | UNIQUE，学号 |
| name | varchar(50) | 否 | | 姓名 |
| gender | char(1) | 否 | | CHECK IN ('M','F','O') |
| enrollment_year | smallint | 否 | | CHECK 2000–2100，入学年份 |
| major_id | bigint | 否 | | FK → major(id) RESTRICT |
| admin_class | varchar(50) | 是 | | 行政班，例如“2024级软工1班” |
| is_active | boolean | 否 | true | 停用后不能登录/选课，历史保留 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

索引：`idx_student_major (major_id)`、`idx_student_active (is_active)`。

### 1.4 `teacher` 教师

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| teacher_no | varchar(20) | 否 | | UNIQUE，工号 |
| name | varchar(50) | 否 | | 姓名 |
| title | varchar(50) | 是 | | 职称 |
| department_id | bigint | 否 | | FK → department(id) RESTRICT |
| is_active | boolean | 否 | true | 停用后不能登录/任课，历史保留 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

索引：`idx_teacher_department (department_id)`、`idx_teacher_active (is_active)`。

### 1.5 `account` 账号

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| username | varchar(50) | 否 | | UNIQUE；学生/教师存学号/工号，管理员自定义 |
| password | varchar(128) | 否 | | Django 密码哈希，禁止明文 |
| role | varchar(10) | 否 | | CHECK IN ('student','teacher','admin') |
| student_id | bigint | 是 | | FK → student(id) RESTRICT；UNIQUE；仅学生角色非空 |
| teacher_id | bigint | 是 | | FK → teacher(id) RESTRICT；UNIQUE；仅教师角色非空 |
| is_active | boolean | 否 | true | 停用后不能登录 |
| is_staff | boolean | 否 | false | 管理员必须为 true，才能进 Django Admin |
| is_superuser | boolean | 否 | false | 初始超级管理员为 true |
| last_login | timestamptz | 是 | | Django 维护 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

约束：

```text
CHECK (
  (role = 'student' AND student_id IS NOT NULL AND teacher_id IS NULL)
  OR (role = 'teacher' AND teacher_id IS NOT NULL AND student_id IS NULL)
  OR (role = 'admin'   AND student_id IS NULL AND teacher_id IS NULL)
)
CHECK (
  (role = 'admin' AND is_staff = true)
  OR (role IN ('student','teacher') AND is_staff = false)
)
```

说明：使用 `AbstractBaseUser + PermissionsMixin` 时，Django 会额外生成 `account_groups`、`account_user_permissions` 两张权限 M2M 表，属于框架表，不计入 14 张业务表。

---

## 2. 教学基础

### 2.1 `course` 课程

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| code | varchar(20) | 否 | | UNIQUE，课程代码 |
| name | varchar(100) | 否 | | 课程名称 |
| credits | numeric(3,1) | 否 | | CHECK credits > 0 AND credits <= 20 |
| department_id | bigint | 否 | | FK → department(id) RESTRICT，开课院系 |
| description | text | 是 | | 课程简介 |
| is_active | boolean | 否 | true | 停用后不能新开教学班，历史保留 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

索引：`idx_course_department (department_id)`、`idx_course_active (is_active)`。
关键词检索数据量很小，不强制加 `pg_trgm` 索引；如后续需要，可加 GIN 索引。

### 2.2 `semester` 学期

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| academic_year | varchar(9) | 否 | | 例如 `2025-2026` |
| term | smallint | 否 | | CHECK IN (1,2)；1=秋，2=春 |
| start_date | date | 否 | | 学期开始日期 |
| end_date | date | 否 | | 学期结束日期 |
| select_start | timestamptz | 否 | | 选课开始 |
| select_end | timestamptz | 否 | | 选课结束 |
| drop_deadline | timestamptz | 否 | | 退课截止 |
| is_current | boolean | 否 | false | 当前学期标记 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

约束：

- `UNIQUE (academic_year, term)`
- `CHECK (start_date <= end_date)`
- `CHECK (select_start <= select_end)`
- 部分唯一索引：`CREATE UNIQUE INDEX uq_semester_current ON semester (is_current) WHERE is_current`，保证最多一个当前学期。

### 2.3 `classroom` 教室

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| building | varchar(50) | 否 | | 教学楼 |
| room_no | varchar(20) | 否 | | 房间号 |
| capacity | smallint | 是 | | CHECK capacity > 0；仅展示，不作为选课约束 |
| created_at | timestamptz | 否 | now() | |

约束：`UNIQUE (building, room_no)`。

### 2.4 `period` 节次字典

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| period_no | smallint | 否 | | UNIQUE；CHECK 1–12 |
| start_time | time | 否 | | 第 period_no 节开始时间 |
| end_time | time | 否 | | 结束时间 |

约束：`CHECK (start_time < end_time)`。
种子数据固定 1–12 节；课表页按 5×12 网格展示。当前起止时间（2026-11-28 按教务时间表更正）：

| 节次 | 开始 | 结束 | 节次 | 开始 | 结束 |
|---|---|---|---|---|---|
| 1 | 08:15 | 09:00 | 7 | 15:40 | 16:25 |
| 2 | 09:10 | 09:55 | 8 | 16:45 | 17:30 |
| 3 | 10:15 | 11:00 | 9 | 17:40 | 18:25 |
| 4 | 11:10 | 11:55 | 10 | 19:20 | 20:05 |
| 5 | 13:50 | 14:35 | 11 | 20:15 | 21:00 |
| 6 | 14:45 | 15:30 | 12 | 21:10 | 21:55 |

已有数据库通过迁移 `academics.0002_update_period_times` 同步，不需要执行 `seed_demo --reset`。

### 2.5 `teaching_class` 教学班

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| class_code | varchar(30) | 否 | | UNIQUE，例如 `2025F-301038010-01` |
| course_id | bigint | 否 | | FK → course(id) RESTRICT |
| semester_id | bigint | 否 | | FK → semester(id) RESTRICT |
| teacher_id | bigint | 是 | | FK → teacher(id) RESTRICT；主讲教师；班级置为 open 前必须非空 |
| capacity | smallint | 否 | | CHECK capacity > 0 |
| status | varchar(10) | 否 | 'draft' | CHECK IN ('draft','open','closed','cancelled') |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

索引：`idx_class_semester_status (semester_id, status)`、`idx_class_course (course_id)`、`idx_class_teacher (teacher_id)`。

### 2.6 `class_schedule` 排课

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| teaching_class_id | bigint | 否 | | FK → teaching_class(id) CASCADE |
| weekday | smallint | 否 | | CHECK 1–5；1=周一 |
| period_start | smallint | 否 | | CHECK 1–12 |
| period_end | smallint | 否 | | CHECK 1–12 |
| week_start | smallint | 否 | | CHECK 1–20 |
| week_end | smallint | 否 | | CHECK 1–20 |
| classroom_id | bigint | 否 | | FK → classroom(id) RESTRICT |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

约束：

- `CHECK (period_start <= period_end)`
- `CHECK (week_start <= week_end)`
- 教室冲突：

```text
EXCLUDE USING gist (
  classroom_id WITH =,
  weekday WITH =,
  int4range(period_start::int, period_end::int + 1) WITH &&,
  int4range(week_start::int, week_end::int + 1) WITH &&
)
```

需要 `CREATE EXTENSION IF NOT EXISTS btree_gist;`。
该约束只覆盖教室冲突；教师冲突和学生冲突由触发器处理（见第 5 节）。

索引：`idx_schedule_class (teaching_class_id)`、`idx_schedule_time (weekday, period_start, period_end)`。

---

## 3. 选课与成绩

### 3.1 `enrollment` 选课

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| student_id | bigint | 否 | | FK → student(id) RESTRICT |
| teaching_class_id | bigint | 否 | | FK → teaching_class(id) RESTRICT |
| status | varchar(10) | 否 | 'selected' | CHECK IN ('selected','dropped') |
| type | varchar(10) | 否 | 'normal' | CHECK IN ('normal','retake') |
| selected_at | timestamptz | 否 | now() | |
| dropped_at | timestamptz | 是 | | 退课时间 |

约束：

- `CHECK ((status='selected' AND dropped_at IS NULL) OR (status='dropped' AND dropped_at IS NOT NULL))`
- 部分唯一索引：`CREATE UNIQUE INDEX uq_enrollment_selected ON enrollment (student_id, teaching_class_id) WHERE status = 'selected'`。
- 每次重新选课插入新行，旧的 `dropped` 行保留。

索引：`idx_enrollment_student_status (student_id, status)`、`idx_enrollment_class_status (teaching_class_id, status)`。

写入限制：**只能通过 `fn_select_class` / `fn_drop_class` 写入**，应用层不得直接 INSERT/UPDATE。

### 3.2 `grade_item` 成绩项

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| teaching_class_id | bigint | 否 | | FK → teaching_class(id) CASCADE |
| name | varchar(50) | 否 | | 例如“平时”“期末” |
| weight | numeric(5,2) | 否 | | CHECK weight > 0 AND weight <= 100 |
| sort_order | smallint | 否 | 0 | 展示顺序 |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

约束：`UNIQUE (teaching_class_id, name)`。
索引：`idx_grade_item_class (teaching_class_id)`。
权重和：同一教学班所有成绩项权重之和必须为 100；用可延迟约束触发器在事务提交时校验。允许一个教学班暂时没有成绩项；一旦有成绩项，合计必须 100。

### 3.3 `grade` 成绩

| 字段 | 类型 | 空 | 默认 | 约束/说明 |
|---|---|---|---|---|
| id | bigint | 否 | 自增 | PK |
| enrollment_id | bigint | 否 | | FK → enrollment(id) RESTRICT |
| grade_item_id | bigint | 否 | | FK → grade_item(id) RESTRICT |
| score | numeric(5,2) | 否 | | CHECK score >= 0 AND score <= 100 |
| updated_by_id | bigint | 是 | | FK → account(id) SET NULL |
| created_at | timestamptz | 否 | now() | |
| updated_at | timestamptz | 否 | now() | |

约束：`UNIQUE (enrollment_id, grade_item_id)`。
索引：`idx_grade_enrollment (enrollment_id)`、`idx_grade_item (grade_item_id)`。

完整性：`grade.grade_item_id` 必须属于 `grade.enrollment_id` 对应的教学班；由 `trg_grade_item_match` 触发器校验。

成绩记录不允许物理删除；只保留 `updated_by_id` 和 `updated_at`，不存修改历史。

---

## 4. 关系与删除策略

| 父表 | 子表 | 外键 | 删除行为 |
|---|---|---|---|
| department | major | department_id | RESTRICT |
| department | teacher | department_id | RESTRICT |
| department | course | department_id | RESTRICT |
| major | student | major_id | RESTRICT |
| student | account | student_id | RESTRICT |
| teacher | account | teacher_id | RESTRICT |
| teacher | teaching_class | teacher_id | RESTRICT |
| course | teaching_class | course_id | RESTRICT |
| semester | teaching_class | semester_id | RESTRICT |
| teaching_class | class_schedule | teaching_class_id | CASCADE |
| classroom | class_schedule | classroom_id | RESTRICT |
| student | enrollment | student_id | RESTRICT |
| teaching_class | enrollment | teaching_class_id | RESTRICT |
| teaching_class | grade_item | teaching_class_id | CASCADE |
| enrollment | grade | enrollment_id | RESTRICT |
| grade_item | grade | grade_item_id | RESTRICT |
| account | grade | updated_by_id | SET NULL |

---

## 5. 视图

### 5.1 `v_enrollment_total` 选课总评

一行一条 `status='selected'` 的选课。

| 列 | 说明 |
|---|---|
| enrollment_id | 选课 id |
| student_id | 学生 id |
| teaching_class_id | 教学班 id |
| course_id | 课程 id |
| semester_id | 学期 id |
| grade_item_count | 该教学班成绩项数量 |
| graded_item_count | 该选课已录入的成绩项数量 |
| total_score | 加权总评，numeric(5,2)；任一项未录或没有成绩项时为 NULL |
| is_pass | total_score >= 60；total_score 为 NULL 时为 NULL |

计算：

```text
total_score =
  CASE WHEN COUNT(grade_item.id) > 0
        AND COUNT(grade.id) = COUNT(grade_item.id)
       THEN ROUND(SUM(grade.score * grade_item.weight / 100.0), 2)
       ELSE NULL
  END
```

### 5.2 `v_student_semester_course_best` 学期内课程最高合格成绩

| 列 | 说明 |
|---|---|
| student_id | 学生 id |
| semester_id | 学期 id |
| course_id | 课程 id |
| best_score | 该学期该课程的最高合格总评 |

来源：`v_enrollment_total` 中 `is_pass = true` 的记录，按 `(student_id, semester_id, course_id)` 取 `MAX(total_score)`。

### 5.3 `v_student_course_best` 全部学期课程最高合格成绩

| 列 | 说明 |
|---|---|
| student_id | 学生 id |
| course_id | 课程 id |
| best_score | 该课程跨学期最高合格总评 |
| best_semester_id | 取得最高分的那次选课所在学期 |

来源：`v_enrollment_total` 中 `is_pass = true` 的记录，按 `(student_id, course_id)` 取最高总评。重修只算最高的一次。

### 5.4 `v_student_avg_score` 学生平均分

| 列 | 说明 |
|---|---|
| student_id | 学生 id |
| semester_id | 学期 id；`scope='all'` 时为 NULL |
| scope | `'semester'` 或 `'all'` |
| avg_score | 算术平均分，numeric(5,2) |
| course_count | 参与平均的课程数 |

计算：

- `scope='semester'`：对 `v_student_semester_course_best` 按 `(student_id, semester_id)` 求 `AVG(best_score)`。
- `scope='all'`：对 `v_student_course_best` 按 `student_id` 求 `AVG(best_score)`。
- 两段 `UNION ALL`。
- 不按学分加权；只统计合格成绩。

### 5.5 `v_class_score_rank` 班内成绩排名

| 列 | 说明 |
|---|---|
| teaching_class_id | 教学班 id |
| student_id | 学生 id |
| student_no | 学号 |
| student_name | 姓名 |
| total_score | 总评 |
| rank_no | 班内排名，`RANK() OVER (PARTITION BY teaching_class_id ORDER BY total_score DESC)` |

只包含 `total_score IS NOT NULL` 的已选记录。

### 5.6 `v_student_timetable` 学生课表

| 列 | 说明 |
|---|---|
| student_id | 学生 id |
| enrollment_id | 选课 id |
| semester_id | 学期 id |
| teaching_class_id | 教学班 id |
| class_code | 教学班代码 |
| course_code / course_name | 课程代码 / 名称 |
| teacher_name | 主讲教师姓名 |
| weekday | 星期 1–5 |
| period_start / period_end | 起止节次 |
| week_start / week_end | 起止周 |
| classroom | `building-room_no` |

来源：已选选课 → 教学班 → 排课 → 课程、教室、主讲教师。
一行一个排课时段；前端按周过滤 `week_start <= 周次 <= week_end`。

### 5.7 `v_teacher_timetable` 教师课表

| 列 | 说明 |
|---|---|
| teacher_id | 教师 id |
| semester_id | 学期 id |
| teaching_class_id | 教学班 id |
| class_code | 教学班代码 |
| course_code / course_name | 课程代码 / 名称 |
| weekday / period_start / period_end / week_start / week_end | 排课信息 |
| classroom | 教室 |

来源：`teaching_class.teacher_id` → 排课 → 课程、教室。

### 5.8 `v_class_enrollment` 教学班选课人数

| 列 | 说明 |
|---|---|
| teaching_class_id / class_code | 教学班 |
| course_id / semester_id | 课程 / 学期 |
| capacity | 容量 |
| selected_count | `status='selected'` 的人数 |
| remaining | `capacity - selected_count` |
| status | 教学班状态 |

### 5.9 `v_course_enrollment` 课程选课人数

| 列 | 说明 |
|---|---|
| course_id / course_code / course_name | 课程 |
| semester_id | 学期 |
| class_count | 教学班数量 |
| selected_count | 该学期该课程所有教学班的已选人数合计 |

---

## 6. 函数

### 6.1 `fn_select_class(p_student_id bigint, p_teaching_class_id bigint) RETURNS bigint`

选课的唯一写入路径。在调用方事务内执行，不自行提交。

步骤：

1. 对 `teaching_class` 目标行和 `student` 行分别 `SELECT ... FOR UPDATE`：前者锁容量，后者串行化同一学生的并发选课。
2. 校验学生存在且 `student.is_active`、`account.is_active`。
3. 校验教学班状态为 `open`，否则 `CLASS_NOT_OPEN`。
4. 校验当前时间在学期 `[select_start, select_end]`，否则 `SELECT_WINDOW_CLOSED`。
5. 校验该学生该教学班没有 `selected` 记录，否则 `DUPLICATE_CLASS`。
6. 校验该学生该学期该课程没有其他 `selected` 教学班，否则 `SAME_COURSE_SELECTED`。
7. 校验 `selected_count < capacity`，否则 `CLASS_FULL`。
8. 校验与该学生本学期其他已选课程的排课不冲突（星期相同、节次区间重叠、周次区间重叠），否则 `TIME_CONFLICT`。
9. 判定重修：
   - 历史同课程存在完整总评且最高总评 >= 60 → `ALREADY_PASSED`。
   - 历史同课程存在完整总评且最高总评 < 60 → `type = 'retake'`。
   - 否则 `type = 'normal'`。
10. 插入 `enrollment(student_id, teaching_class_id, 'selected', type, now(), NULL)`。
11. 返回新 `enrollment.id`。

说明：并发由第 1 步行锁保证；触发器再做一次容量和冲突兜底。

### 6.2 `fn_drop_class(p_student_id bigint, p_teaching_class_id bigint) RETURNS void`

1. 查找该学生该教学班的 `selected` 记录，否则 `NOT_ENROLLED`。
2. 校验 `now() <= semester.drop_deadline`，否则 `DROP_WINDOW_CLOSED`。
3. 更新 `status='dropped'`、`dropped_at=now()`。
4. 不删除记录，不调整任何冗余计数。

---

## 7. 触发器与硬约束

| 名称 | 事件 | 行为 | 错误码 |
|---|---|---|---|
| `ex_class_schedule_room` | `class_schedule` INSERT/UPDATE | EXCLUDE 约束：教室 + 星期 + 节次区间 + 周次区间重叠即拒绝 | `ROOM_CONFLICT` |
| `trg_schedule_self_conflict` | `class_schedule` BEFORE INSERT/UPDATE | 同一教学班的两条排课不能在同一星期、节次区间和周次区间上重叠 | `TIME_CONFLICT` |
| `trg_enrollment_capacity` | `enrollment` BEFORE INSERT/UPDATE OF status | 若 `status='selected'`，锁定教学班行并统计已选人数；`>= capacity` 拒绝 | `CLASS_FULL` |
| `trg_enrollment_same_course` | `enrollment` BEFORE INSERT/UPDATE OF status | 同一学生、同一学期、同一课程不能有第二个 `selected` 教学班 | `SAME_COURSE_SELECTED` |
| `trg_enrollment_time_conflict` | `enrollment` BEFORE INSERT/UPDATE OF status | 与该学生同学期其他已选课程的排课做重叠校验 | `TIME_CONFLICT` |
| `trg_enrollment_retake` | `enrollment` BEFORE INSERT | 历史同课程已合格则拒绝；有不及格完整总评则把 `type` 置为 `retake` | `ALREADY_PASSED` |
| `trg_class_status_guard` | `teaching_class` BEFORE INSERT/UPDATE | `open` 前 `teacher_id` 必须非空且至少有一条排课；有已选记录时禁止 `closed/cancelled`、禁止降容量、禁止改课程/学期 | `CLASS_NOT_READY`、`CLASS_HAS_ENROLLMENTS`、`CAPACITY_BELOW_ENROLLED` |
| `trg_schedule_teacher_conflict` | `class_schedule` BEFORE INSERT/UPDATE | 该班主讲教师在同一学期不能有重叠排课；忽略 `cancelled` 班级 | `TEACHER_CONFLICT` |
| `trg_schedule_student_conflict` | `class_schedule` BEFORE INSERT/UPDATE | 该班已选学生不能因新排课与其他已选课程冲突 | `TIME_CONFLICT` |
| `trg_class_teacher_conflict` | `teaching_class` BEFORE INSERT/UPDATE OF teacher_id | 教师被分配到两个时间重叠的教学班时拒绝 | `TEACHER_CONFLICT` |
| `trg_grade_item_match` | `grade` BEFORE INSERT/UPDATE | `grade_item.teaching_class_id` 必须等于 `enrollment.teaching_class_id` | `GRADE_ITEM_MISMATCH` |
| `trg_grade_item_weight` | `grade_item` AFTER INSERT/UPDATE/DELETE，`CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED` | 事务提交时检查该教学班所有成绩项权重和；有成绩项则必须为 100 | `WEIGHT_SUM_INVALID` |

补充说明：

- `trg_enrollment_*` 是 `fn_select_class` 的兜底，防止绕过函数直接写表。
- `trg_grade_item_weight` 必须是可延迟的，否则教师逐条插入成绩项时无法在中间状态通过校验。
- 重建/删除成绩项时，`grade.grade_item_id` 是 RESTRICT，存在成绩的成绩项不能删除。
- 修改排课、教学班主讲教师、教学班状态时，相关触发器必须重新校验；不要只在创建时校验。

---

## 8. 索引清单

| 索引 | 表 | 说明 |
|---|---|---|
| `uq_enrollment_selected` | enrollment | 部分唯一：`(student_id, teaching_class_id) WHERE status='selected'` |
| `idx_enrollment_student_status` | enrollment | `(student_id, status)` |
| `idx_enrollment_class_status` | enrollment | `(teaching_class_id, status)` |
| `idx_grade_enrollment` | grade | `(enrollment_id)` |
| `idx_grade_item` | grade | `(grade_item_id)` |
| `idx_grade_item_class` | grade_item | `(teaching_class_id)` |
| `idx_class_semester_status` | teaching_class | `(semester_id, status)` |
| `idx_class_course` | teaching_class | `(course_id)` |
| `idx_class_teacher` | teaching_class | `(teacher_id)` |
| `idx_schedule_class` | class_schedule | `(teaching_class_id)` |
| `idx_schedule_time` | class_schedule | `(weekday, period_start, period_end)` |
| `idx_student_major` | student | `(major_id)` |
| `idx_teacher_department` | teacher | `(department_id)` |
| `idx_course_department` | course | `(department_id)` |
| `uq_semester_current` | semester | 部分唯一：`(is_current) WHERE is_current` |

业务编号的 UNIQUE 约束（`student_no`、`teacher_no`、`course.code`、`teaching_class.class_code`、`account.username`、`(academic_year, term)`、`(building, room_no)`、`period_no`）由建表时声明，不再重复列索引名。

---

## 9. 错误码与数据库异常的映射

| 错误码 | 来源 | HTTP 建议 |
|---|---|---|
| `CLASS_NOT_OPEN` | 函数/触发器 | 409 |
| `SELECT_WINDOW_CLOSED` | 函数 | 409 |
| `DUPLICATE_CLASS` | 函数/部分唯一索引 | 409 |
| `SAME_COURSE_SELECTED` | 函数/触发器 | 409 |
| `CLASS_FULL` | 函数/触发器 | 409 |
| `TIME_CONFLICT` | 函数/触发器 | 409 |
| `ALREADY_PASSED` | 函数/触发器 | 409 |
| `NOT_ENROLLED` | 函数 | 404 |
| `DROP_WINDOW_CLOSED` | 函数 | 409 |
| `CLASS_NOT_READY` | 触发器 | 409 |
| `CLASS_HAS_ENROLLMENTS` | 触发器 | 409 |
| `CAPACITY_BELOW_ENROLLED` | 触发器 | 409 |
| `TEACHER_CONFLICT` | 触发器 | 409 |
| `ROOM_CONFLICT` | EXCLUDE 约束（SQLSTATE 23P01） | 409 |
| `GRADE_ITEM_MISMATCH` | 触发器 | 400 |
| `WEIGHT_SUM_INVALID` | 延迟约束触发器 | 400 |
| `SCORE_OUT_OF_RANGE` | CHECK 约束 | 400 |
| `PERMISSION_DENIED` | Django 权限层 | 403 |

函数抛出异常时，消息统一使用 `CODE|中文说明` 格式，例如 `CLASS_FULL|教学班已满`，Django 解析出 `CODE` 并映射为接口错误码。
