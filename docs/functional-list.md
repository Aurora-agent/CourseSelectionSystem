# 功能清单（可直接整理为提交表格）

- 版本：v2
- 日期：2026-11-05
- 依据：`docs/design.md`
- 用途：`user_docs/2.md` 要求 2026-11-12 前提交“功能名称 + 功能描述”；本文件可直接复制到 Excel，再截图贴入 Word。

---

## 1. 系统功能清单

优先级说明：P0 = 文档明确要求，必须完成；P1 = 支撑数据库设计与答辩演示，应完成；P2 = 有余力再做，不影响验收。

提交说明：作业要求的“功能清单”可只保留 C/S/T/A 组（用户可见功能）；D 组是数据库实现对象，放在报告的“数据库设计”章节展开，不占功能清单行。

| 编号 | 模块 | 角色 | 功能名称 | 功能描述 | 优先级 |
|---|---|---|---|---|---|
| C01 | 公共 | 全部 | 登录与鉴权 | 用户名密码登录，签发 JWT；按角色进入学生端、教师端或 Django Admin。 | P0 |
| C02 | 公共 | 全部 | 角色与对象权限 | 学生只能访问自己的数据；教师只能访问 `teaching_class.teacher_id` 等于自己的教学班；管理员拥有全局权限。 | P0 |
| C03 | 公共 | 全部 | 退出登录 | 前端清除 token，回到登录页。 | P1 |
| S01 | 学生 | 学生 | 选课 | 按课程号/课程名、开课学院、星期、节次、是否余量筛选本学期可选课程；列表显示学分、课序号、教师、时间、地点、已选/容量。 | P0 |
| S02 | 学生 | 学生 | 选课 | 在选课窗口内选择状态为 open 且有余量的教学班；系统校验重复选班、同学期同课程、时间冲突、重修资格。 | P0 |
| S03 | 学生 | 学生 | 退课 | 在退课截止时间前退掉已选教学班；保留退课记录，可重新选择。 | P0 |
| S04 | 学生 | 学生 | 我的课表 | 以周一至周五 × 12 节网格展示所选学期全部课程，支持学期切换，显示课程、教师、教室、周次范围。 | P1 |
| S05 | 学生 | 学生 | 成绩查询 | 按学期查看每门课的分项成绩、总评、是否及格，以及全部修读历史（含重修）。 | P0 |
| S06 | 学生 | 学生 | 个人信息 | 查看学号、姓名、专业、院系、行政班。 | P1 |
| T01 | 教师 | 教师 | 我的课程 | 按学期查看自己主讲的课程与课序号，显示学分、人数/容量、状态。 | P0 |
| T02 | 教师 | 教师 | 学生名单 | 查看选中本教学班的学生学号、姓名、专业、行政班。 | P0 |
| T03 | 教师 | 教师 | 成绩项配置 | 为教学班配置成绩项名称、权重、排序；提交时权重和必须为 100。 | P0 |
| T04 | 教师 | 教师 | 成绩录入与修改 | 按成绩项录入 0–100 分；总评由各分项加权自动计算；教师只能修改自己教学班的成绩。 | P0 |
| T05 | 教师 | 教师 | 班级统计与排名 | 查看本班平均分、及格率、分数段分布和按总评的班内排名。 | P1 |
| T06 | 教师 | 教师 | 教师课表 | 按学期查看自己的全部课程排课。 | P1 |
| T07 | 教师 | 教师 | 个人信息 | 查看工号、姓名、职称、院系。 | P1 |
| A01 | 管理 | 管理员 | 院系管理 | 新增、修改、删除院系；被专业/教师/课程引用时禁止删除。 | P0 |
| A02 | 管理 | 管理员 | 专业管理 | 新增、修改、删除专业，挂接院系；被学生引用时禁止删除。 | P0 |
| A03 | 管理 | 管理员 | 学生管理 | 新增、修改、停用/启用学生，维护学号、专业、行政班。 | P0 |
| A04 | 管理 | 管理员 | 教师管理 | 新增、修改、停用/启用教师，维护工号、职称、院系。 | P0 |
| A05 | 管理 | 管理员 | 课程管理 | 新增、修改、停用/启用课程，维护代码、名称、学分、开课院系、简介。 | P0 |
| A06 | 管理 | 管理员 | 学期管理 | 维护学年、秋/春学期、起止日期、选课开始/结束、退课截止、当前学期。 | P0 |
| A07 | 管理 | 管理员 | 教室管理 | 维护教学楼、房间号、容量；容量仅展示，不作为选课约束。 | P1 |
| A08 | 管理 | 管理员 | 节次管理 | 维护 1–12 节的起止时间，供课表展示。 | P1 |
| A09 | 管理 | 管理员 | 教学班管理 | 新增、修改教学班，维护课程、学期、主讲教师、容量、状态；有选课记录时限制关闭/取消/降容量。 | P0 |
| A10 | 管理 | 管理员 | 排课管理 | 维护教学班的星期、节次、周次、教室；教室/教师/学生冲突即时拒绝。 | P0 |
| A11 | 管理 | 管理员 | 账号与角色管理 | 创建账号、设置初始密码、启用/停用、绑定学生或教师、分配角色。 | P0 |
| A12 | 管理 | 管理员 | 全局统计 | 查看学期选课人数、课程选课人数、教学班余量。 | P1 |
| A13 | 管理 | 管理员 | 平均分前 10 | 查看全校平均分排名前 10 的学生；平均分只统计最高合格成绩。 | P1 |
| D01 | 数据库 | 系统 | 选课函数 | `fn_select_class` 在事务内完成行锁、窗口、容量、重复、冲突、重修校验并写入选课记录。 | P0 |
| D02 | 数据库 | 系统 | 退课函数 | `fn_drop_class` 校验退课截止时间并更新选课状态。 | P0 |
| D03 | 数据库 | 系统 | 统计视图 | 总评、课表、选课人数、平均分、班内排名等视图，供接口和报告查询使用。 | P0 |
| D04 | 数据库 | 系统 | 完整性约束与触发器 | 容量、三重冲突、同学期同课程、重修资格、权重和等数据库级保障。 | P0 |
| D05 | 数据库 | 系统 | 索引与查询优化 | 为选课、成绩、排课、统计的高频查询建立索引，并在报告中给出 EXPLAIN 说明。 | P1 |

---

## 2. 异常处理清单

答辩时按此表逐项演示；接口错误码与 `docs/api.md` 一致。

| 编号 | 场景 | 预期行为 | 错误码 |
|---|---|---|---|
| E01 | 教学班已满 | 拒绝选课，提示剩余 0 | `CLASS_FULL` |
| E02 | 重复选同一教学班 | 拒绝，提示已选 | `DUPLICATE_CLASS` |
| E03 | 同学期选同一课程的两个教学班 | 拒绝，提示同课程只能选一个班 | `SAME_COURSE_SELECTED` |
| E04 | 与已选课程时间冲突 | 拒绝，提示冲突的课程与时段 | `TIME_CONFLICT` |
| E05 | 不在选课窗口 | 拒绝，提示选课开始/结束时间 | `SELECT_WINDOW_CLOSED` |
| E06 | 超过退课截止时间 | 拒绝退课 | `DROP_WINDOW_CLOSED` |
| E07 | 未选课就退课 | 返回未选课 | `NOT_ENROLLED` |
| E08 | 教学班不是 open | 拒绝选课 | `CLASS_NOT_OPEN` |
| E09 | 已修合格仍尝试重修 | 拒绝，提示已合格 | `ALREADY_PASSED` |
| E10 | 关闭/取消有选课记录的教学班 | 拒绝 | `CLASS_HAS_ENROLLMENTS` |
| E11 | 容量改到低于已选人数 | 拒绝 | `CAPACITY_BELOW_ENROLLED` |
| E12 | 教学班缺主讲教师或排课就置为 open | 拒绝 | `CLASS_NOT_READY` |
| E13 | 教师被排到两个时间重叠的班 | 拒绝 | `TEACHER_CONFLICT` |
| E14 | 同一教室同一时间排两门课 | 拒绝 | `ROOM_CONFLICT` |
| E15 | 已有学生选课时修改排课导致学生冲突 | 拒绝 | `TIME_CONFLICT` |
| E15a | 同一教学班的两条排课时间重叠 | 拒绝保存排课 | `TIME_CONFLICT` |
| E16 | 成绩项权重和不等于 100 | 提交时拒绝 | `WEIGHT_SUM_INVALID` |
| E17 | 成绩超出 0–100 | 拒绝 | `SCORE_OUT_OF_RANGE` |
| E18 | 成绩项不属于该选课的教学班 | 拒绝 | `GRADE_ITEM_MISMATCH` |
| E19 | 学生或其他角色调用教师接口 | 拒绝 | `PERMISSION_DENIED` |
| E20 | 教师访问非自己教学班 | 拒绝 | `PERMISSION_DENIED` |
| E21 | 两个请求并发选最后一个名额 | 只有一个成功，另一个 `CLASS_FULL` | `CLASS_FULL` |
| E22 | 账号停用后登录 | 拒绝登录 | `ACCOUNT_INACTIVE` |
| E23 | 成绩项重名 | 拒绝保存 | `VALIDATION_ERROR` |
| E24 | 删除已有成绩的成绩项 | 拒绝 | `VALIDATION_ERROR` |

---

## 3. 文档要求的 SQL 查询清单

| 编号 | 查询 | 涉及表/视图 | 说明 |
|---|---|---|---|
| Q01 | 查询某学生本学期所选的教学班 | `enrollment`、`teaching_class`、`course`、`teacher`、`semester` | 多表连接；也可基于 `v_student_timetable` 去重 |
| Q02 | 查询某教师本学期承担的教学班及课程 | `teaching_class`、`course`、`semester` | 多表连接；按 `teaching_class.teacher_id` 过滤 |
| Q03 | 统计每门课程或教学班的选课人数 | `enrollment`、`teaching_class`、`course` | 按教学班和按课程两种粒度；使用 `v_class_enrollment`、`v_course_enrollment` |
| Q04 | 查询平均成绩排名前 10 的学生 | `v_student_avg_score`、`student` | 只统计最高合格成绩；管理员端展示 |
| Q05 | 查询某学生本学期课表 | `v_student_timetable` | 支持按周次过滤 |
| Q06 | 查询某教学班成绩名单与总评 | `v_enrollment_total`、`v_class_score_rank` | 教师端成绩页 |
| Q07 | 查询某学生全部修读历史（含重修） | `enrollment`、`v_enrollment_total`、`course`、`semester` | 展示多次修读 |
| Q08 | 查询教师课表 | `v_teacher_timetable` | 支持按周次过滤 |
| Q09 | 查询课程/教学班余量 | `v_class_enrollment`、`v_course_enrollment` | 学生选课页和统计页 |

报告中的查询说明应至少覆盖：

- 多表连接的连接条件；
- 聚合与分组口径；
- 使用的视图或索引；
- 与业务规则（容量、及格、重修）的对应关系。

---

## 4. ER 图关系摘要

```text
department 1 ─── N major
department 1 ─── N teacher
department 1 ─── N course
major      1 ─── N student
student    1 ─── 1 account
teacher    1 ─── 1 account
teacher    1 ─── N teaching_class
course     1 ─── N teaching_class
semester   1 ─── N teaching_class
teaching_class 1 ─── N class_schedule
teaching_class 1 ─── N enrollment
teaching_class 1 ─── N grade_item
classroom  1 ─── N class_schedule
student    1 ─── N enrollment
enrollment 1 ─── N grade
grade_item 1 ─── N grade
```

关键基数：

- 课程与教学班：1:N（同一课程可在不同学期开多个班）。
- 教师与教学班：1:N，教学班只有一个主讲教师（`teaching_class.teacher_id`）。
- 学生与教学班：N:M，通过 `enrollment` 解决，并带 `status`、`type`。
- 教学班与成绩项：1:N；选课与成绩项通过 `grade` 形成 N:M 的成绩矩阵。
- 一个教学班可以有多个排课时段。

---

## 5. 数据库对象清单（报告用）

### 5.1 表（14 张）

`department`、`major`、`student`、`teacher`、`account`、`course`、`semester`、`classroom`、`period`、`teaching_class`、`class_schedule`、`enrollment`、`grade_item`、`grade`

### 5.2 视图（9 个）

`v_enrollment_total`、`v_student_semester_course_best`、`v_student_course_best`、`v_student_avg_score`、`v_class_score_rank`、`v_student_timetable`、`v_teacher_timetable`、`v_class_enrollment`、`v_course_enrollment`

### 5.3 函数（2 个）

`fn_select_class`、`fn_drop_class`

### 5.4 触发器与约束

- `EXCLUDE`：教室排课冲突
- 选课：容量、同学期同课程、时间冲突、重修资格
- 教学班：开班条件、关闭/取消保护、容量回退保护
- 排课：教师冲突、学生冲突
- 成绩：成绩项归属、权重和延迟校验

### 5.5 索引

见 `docs/database.md` 第 8 节。报告里至少说明：

- 选课表按 `(student_id, status)`、`(teaching_class_id, status)` 建索引；
- 成绩表按 `(enrollment_id)`、`(grade_item_id)` 建索引；
- 排课表按 `(teaching_class_id)`、`(weekday, period_start, period_end)` 建索引；
- 部分唯一索引保证“同一教学班只能有一个 selected 记录”。

---

## 6. 非目标（不要写进功能清单）

补考、缓考、GPA/绩点、多教师/辅导教师、成绩修改审计、候补队列、课程评价、公告、考勤、先修课程、学分上限、跨院系限制、单双周排课、选课志愿/抽签、邮件短信通知、成绩恢复。
