# 答辩 PPT 页面文案（5 分钟版）

- 日期：2026-12-12
- 依据：`docs/ppt/outline.md`、`docs/design.md` §8、`docs/database.md`、`docs/api.md`
- 用法：每页先给标题与页面内容，再给演讲备注
- 约束：只写已实现内容；不出现“未实现”“非目标”“待定”；不用修饰词，只写操作、规则和结果

---

## 第 1 页 · 封面

- 栏目：2026 数据库课程设计 · 第16组
- 标题：学生选课与成绩管理系统
- 副标题：课程设计答辩
- 信息：第16组 · 2026 年 12 月
- 右侧：核心 ER 线稿
- 底部：数据库设计 · 系统实现 · 演示

**演讲备注**

各位老师好，我们是第16组。下面先介绍系统概览，再用选课、冲突和成绩三个功能说明数据库如何保证业务规则，最后是异常处理。

---

## 第 2 页 · 目录

- 标题：目录
- 章节：
  - 01 系统概览：三类角色、系统架构与数据库对象
  - 02 选课与冲突：选课事务、双行锁与三类时间冲突
  - 03 成绩：成绩项、总评、重修与统计
  - 04 异常处理：选课、排课、成绩与权限错误码
- 底部：附录：完整 ER 图、必做 SQL、异常清单、表结构与关键 SQL

**演讲备注**

内容分四部分：系统概览、选课与冲突、成绩、异常处理。附录留给问答时使用。

---

## 第 3 页 · 系统概览

- 栏目：01 系统概览
- 标题：系统概览
- 副标题：学生按教学班选课，教师维护自己教学班的成绩，管理员维护课程、学期、教学班和排课。
- 学生（数据范围：本人）：检索教学班 / 选课与退课 / 我的课表 / 成绩查询
- 教师（数据范围：本人教学班）：我的课程 / 学生名单 / 成绩项配置 / 成绩录入 / 班级统计
- 管理员（数据范围：全部）：院系、专业、课程 / 教学班与排课 / 选课统计 / 平均分排名
- 架构：Astro 前端 → Django DRF / JWT → PostgreSQL。管理端走 Django Admin。
- 核心关系：课程 1:N 教学班；学生 N:M 教学班（经 enrollment）；教学班 1:N 成绩项；选课 1:N 成绩。
- 数字条：14 表 / 9 视图 / 2 业务函数 / 11 触发器 / 1 EXCLUDE / 15 命名索引

**演讲备注**

系统分学生、教师、管理员三类角色。学生选教学班，教师管自己教学班的成绩，管理员维护基础数据。数据库有 14 张表、9 个视图、2 个业务函数和 11 个触发器。

---

## 第 4 页 · 选课与退课

- 栏目：02 选课与冲突
- 标题：选课与退课
- 副标题：选课和退课只通过 `fn_select_class` 和 `fn_drop_class` 写入。
- 九步：
  1. 锁定记录：教学班行 + 学生行
  2. 学生状态：student / account 有效
  3. 教学班状态：必须为 open
  4. 选课窗口：当前时间在选课窗口内
  5. 重复选班：没有 selected 记录
  6. 同学期同课程：没有其他 selected 班
  7. 剩余容量：已选人数 < capacity
  8. 时间冲突：与已选课程不重叠
  9. 重修资格：已合格拒绝；不及格标记 retake
- 重点：第 1 步先锁教学班、再锁学生；并发选课在容量检查前串行化。
- 补充：触发器再检查容量、同学期同课程、时间冲突和重修资格。
- 截图：学生端选课页，按课程号、课程名、学院和时间筛选；同一课程号只能选一个课序号。
- 退课：校验 `drop_deadline`，status 改为 dropped；记录保留。
- 选课窗口由 `semester.select_start / select_end` 控制。

**演讲备注**

选课函数按 9 步检查：锁记录、学生状态、教学班状态、窗口、重复、同课程、容量、时间冲突、重修资格。第 1 步先锁教学班再锁学生，避免并发超容量。这里切到学生端演示一次选课。

---

## 第 5 页 · 时间冲突检查

- 栏目：02 选课与冲突
- 标题：时间冲突检查
- 副标题：教室冲突由 EXCLUDE 约束拒绝；教师、学生和同班冲突由触发器检查。
- 教室冲突：同一教室、星期、节次和周次重叠；EXCLUDE 约束 + btree_gist
- 教师冲突：同一教师不能有两个重叠教学班；两个触发器检查
- 学生冲突：已选课程之间不能时间重叠；选课和改排课都检查
- 同班自身：同一教学班两条排课不能重叠；`trg_schedule_self_conflict`
- SQL：

```sql
EXCLUDE USING gist (
  classroom_id WITH =,
  weekday WITH =,
  int4range(period_start::int, period_end::int + 1) WITH &&,
  int4range(week_start::int, week_end::int + 1) WITH &&
)
```

- 说明：半开区间，第 1–2 节与第 3–4 节不冲突。
- 截图：学生端提示“与已选课程时间冲突”。

**演讲备注**

冲突分四类：教室由 EXCLUDE 约束拒绝，教师、学生和同班自身由触发器检查。改排课时也会重新检查已选学生，避免把学生课表改乱。这里演示一次时间冲突。

---

## 第 6 页 · 成绩

- 栏目：03 成绩
- 标题：成绩
- 副标题：成绩项按权重计算总评，权重和在事务提交时校验。
- 公式：总评 = SUM(score × weight) / 100
- 示例：

| 成绩项 | 权重 | 分数 | 加权分 |
|---|---:|---:|---:|
| 平时 | 20% | 85 | 17.00 |
| 实验 | 30% | 88 | 26.40 |
| 期末 | 50% | 90 | 45.00 |
| 总评 | 100% |  | 88.40 |

- 规则：
  - 权重合计：必须为 100；事务提交时校验。
  - 未录入：任一项未录入，总评为 NULL。
  - 重修：取最高合格总评，不及格记录保留。
  - 平均分：只统计最高合格成绩，算术平均。
- 截图：教师端成绩录入，行是学生，列是成绩项；分数 0–100，保存时批量提交。
- 补充：成绩项一次性配置；已有成绩时锁定。教师只能写自己教学班的成绩。总评由 `v_enrollment_total` 视图计算，不存冗余字段。

**演讲备注**

成绩项按权重算总评。权重和必须为 100，由延迟约束在事务提交时检查；任一项没录，总评为空。重修取最高合格成绩。这里演示教师录入成绩。

---

## 第 7 页 · 异常处理：选课与退课

- 栏目：04 异常处理
- 标题：异常处理：选课与退课
- 副标题：9 类异常由函数和触发器检查，接口返回错误码和中文提示。
- 表格：

| 场景 | 错误码 | 数据库保障 |
|---|---|---|
| 教学班满员 | CLASS_FULL | fn 检查容量；trg_enrollment_capacity 锁行复核 |
| 重复选同一班 | DUPLICATE_CLASS | 部分唯一索引 uq_enrollment_selected |
| 同学期同课程 | SAME_COURSE_SELECTED | fn 检查；trg_enrollment_same_course |
| 与已选课程时间冲突 | TIME_CONFLICT | fn 检查；trg_enrollment_time_conflict |
| 不在选课窗口 | SELECT_WINDOW_CLOSED | fn 比较 semester.select_start / select_end |
| 过退课截止 | DROP_WINDOW_CLOSED | fn_drop_class 比较 semester.drop_deadline |
| 未选就退 | NOT_ENROLLED | fn_drop_class 查不到 selected 记录 |
| 教学班非 open | CLASS_NOT_OPEN | fn 检查 status；trg_class_status_guard |
| 已合格仍重修 | ALREADY_PASSED | fn 查最高合格总评；trg_enrollment_retake |

- 底部：演示时触发满员、时间冲突和重复选班；错误码与 `docs/api.md` 一致。

**演讲备注**

选课和退课有 9 类异常。容量、重复、同课程、时间冲突和重修资格由函数和触发器检查；窗口和退课截止时间比较 semester 表。老师如果追问异常处理，可以看这一页和附录的 25 条清单。

---

## 第 8 页 · 异常处理：排课、成绩与权限

- 栏目：04 异常处理
- 标题：异常处理：排课、成绩与权限
- 副标题：8 类异常由约束、触发器和对象级权限检查。
- 表格：

| 场景 | 错误码 | 数据库保障 |
|---|---|---|
| 关闭/取消有选课的班 | CLASS_HAS_ENROLLMENTS | trg_class_status_guard |
| 容量低于已选人数 | CAPACITY_BELOW_ENROLLED | trg_class_status_guard |
| 缺主讲/排课就 open | CLASS_NOT_READY | trg_class_status_guard |
| 教师被排到重叠班 | TEACHER_CONFLICT | trg_schedule_teacher_conflict / trg_class_teacher_conflict |
| 同教室同时间 | ROOM_CONFLICT | EXCLUDE 约束（SQLSTATE 23P01） |
| 权重和不为 100 | WEIGHT_SUM_INVALID | 延迟约束触发器 trg_grade_item_weight |
| 分数越界 | SCORE_OUT_OF_RANGE | CHECK (score BETWEEN 0 AND 100) |
| 教师访问非自己教学班 | PERMISSION_DENIED | Django 对象级校验 teacher_id |

- 底部：错误码统一映射到 HTTP 400 / 403 / 404 / 409；前端按错误码显示中文提示。权限校验在 Django 层，数据库约束保证数据本身不会错。

**演讲备注**

排课、成绩和权限有 8 类异常。状态变更由 trg_class_status_guard 拦住；教室冲突由 EXCLUDE 约束；成绩权重由延迟约束；教师只能访问自己的教学班。

---

## 第 9 页 · 结束

- 标题：谢谢各位老师
- 副标题：第16组 · 学生选课与成绩管理系统
- 底部：附录：完整 ER、必做 SQL、异常清单、表结构与关键 SQL

**演讲备注**

以上是系统功能和数据库规则的介绍。接下来回答各位老师的问题。

---

## 附录 A1 · 完整 ER 图

- 标题：附录：完整 ER 图
- 内容：14 张业务表、16 条关系；组织与人员 5 张、教学基础 6 张、选课与成绩 3 张。
- 说明：`period` 为独立字典，`class_schedule` 只存节次号，不画外键。

**演讲备注**

附录是完整 14 表 ER 图。课程、教学班、选课、成绩项和成绩是核心；period 只存节次时间，class_schedule 用节次号，不建外键。

---

## 附录 A2 · 必做 SQL 与索引

- 标题：附录：必做 SQL 与索引
- 表格：

| 编号 | 查询目的 | 实现 | 索引 |
|---|---|---|---|
| ★ Q01 | 某学生本学期所选教学班 | v_student_timetable | idx_enrollment_student_status |
| ★ Q02 | 某教师本学期承担的教学班 | teaching_class + course | idx_class_teacher / idx_class_semester_status |
| ★ Q03 | 每门课程或教学班的选课人数 | v_course_enrollment | idx_enrollment_class_status |
| ★ Q04 | 平均成绩排名前 10 的学生 | v_student_avg_score | idx_grade_enrollment |
| Q05 | 某学生本学期课表 | v_student_timetable | idx_schedule_class |
| Q06 | 某教学班成绩名单与总评 | v_enrollment_total + rank | idx_enrollment_class_status |
| Q07 | 某学生全部修读历史 | enrollment + v_enrollment_total | idx_enrollment_student_status |
| Q08 | 教师课表 | v_teacher_timetable | idx_class_teacher |
| Q09 | 课程或教学班余量 | v_class_enrollment | idx_enrollment_class_status |

- 说明：★ 为作业要求的 4 条必做查询。索引按过滤条件建立，执行计划可在 psql 中用 EXPLAIN 查看。Q03 / Q04 通过视图计算，不存冗余统计列；Q01 也可直接查 v_student_timetable。

**演讲备注**

附录列出 9 条查询，其中 Q01–Q04 是作业要求的必做查询。Q01、Q02 是多表查询；Q03、Q04 通过视图统计；索引对应常用的过滤条件。

---

## 附录 A3 · 异常清单（25 条）

- 标题：附录：异常清单（25 条）
- 表格：编号 / 场景 / 错误码 / 数据库保障，共 25 条（E01–E24，含 E15a）。
- 底部：E15a 为同一教学班两条排课自身重叠；E21 为并发抢最后名额。

**演讲备注**

附录是 25 条异常清单，按选课、排课、成绩、权限分组。每条都写明了数据库保障。

---

## 附录 A4 · 表结构与关键约束

- 标题：附录：表结构与关键约束
- 表格：14 张表的表名、中文、关键字段、关键约束。
- 底部：字段类型与完整约束见 `docs/database.md`；14 张表按组织人员、教学基础、选课成绩三组。

**演讲备注**

附录是 14 张表的字段和关键约束。重点看 account 的角色一致性、semester 的当前学期唯一索引、enrollment 的在选唯一索引和 grade_item 的权重合计。

---

## 附录 A5 · 关键 SQL

- 标题：附录：关键 SQL
- 选课：固定顺序加锁

```sql
SELECT * FROM teaching_class
 WHERE id = p_teaching_class_id
 FOR UPDATE;

SELECT * FROM student
 WHERE id = p_student_id
 FOR UPDATE;
```

- 成绩：延迟约束触发器

```sql
CREATE CONSTRAINT TRIGGER
  trg_grade_item_weight
AFTER INSERT OR UPDATE OR DELETE
  ON grade_item
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION
  fn_grade_item_weight_check();
```

- 教室冲突：半开区间

```sql
EXCLUDE USING gist (
  classroom_id WITH =,
  weekday WITH =,
  int4range(period_start::int, period_end::int + 1) WITH &&,
  int4range(week_start::int, week_end::int + 1) WITH &&
)
```

- 底部：选课和退课只通过函数写入；触发器在直接写表时兜底。

**演讲备注**

附录是三个关键 SQL：选课函数的固定顺序双行锁、成绩项权重的延迟约束触发器、教室冲突的 EXCLUDE 约束。
