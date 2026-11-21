# 学生选课与成绩管理系统

> 2026 数据库课程设计（方案二）。当前阶段：**系统开发已完成并通过答辩前回归（后端 65 项测试、前端构建、API 演示脚本、浏览器端到端）；剩余 ER 图与项目报告/PPT**。
> 最后更新：2026-11-21

## 项目一句话

学生按教学班选课、查看课表和成绩；教师维护自己教学班的成绩项与成绩；管理员通过 Django Admin 维护课程、学期、教学班和排课。系统严格区分“课程（course）”和“教学班（teaching_class）”。

## 文档优先级

实现前必须先读以下文档，冲突时按优先级取权威：

| 优先级 | 文档 | 作用 |
|---|---|---|
| 1 | `docs/design.md` | 功能范围、角色权限、业务规则、演示主线的唯一权威 |
| 2 | `docs/database.md` | 14 张业务表、字段、约束、索引、视图、函数、触发器 |
| 3 | `docs/api.md` | REST 接口、前端页面、错误码 |
| 4 | `docs/functional-list.md` | 可直接整理为作业提交格式的功能清单 |
| 参考 | `docs/demo-data.md` | 演示数据规模、教师-课程分配等已知限制 |
| 参考 | `user_docs/1.md`、`user_docs/2.md` | 原始作业要求，只读，不修改 |

**改设计必须先改文档，再改代码。** 如果实现与文档冲突，以文档为准；如果文档确实需要调整，先更新文档并在提交说明里写清原因。

## 技术栈（已定）

| 层 | 选型 |
|---|---|
| 数据库 | PostgreSQL 14+，启用 `btree_gist` |
| 后端 | Django + DRF + SimpleJWT |
| 前端 | Astro + Bootstrap + Tailwind CSS |
| 管理端 | Django Admin（session 登录） |
| Schema 真源 | Django migrations 建表；触发器、视图、函数、EXCLUDE、延迟约束触发器集中在 `db/schema_extra.sql`，通过 `RunSQL` 迁移执行 |
| 时区 | `Asia/Shanghai`，Django `USE_TZ=True` |

## 计划目录

```text
backend/                  Django 项目
  apps/accounts/          账号、角色、JWT
  apps/academics/         院系、专业、课程、学期、教室、节次
  apps/teaching/          教学班、任课教师、排课
  apps/enrollment/        选课、退课
  apps/grades/            成绩项、成绩
  db/schema_extra.sql     视图、函数、触发器、EXCLUDE、延迟约束
frontend/                 Astro 前端
docs/                     设计文档（本目录）
user_docs/                作业原始要求（只读）
```

目录为计划结构，落地时可微调，但模块职责不变。

## 不可动摇的决策

1. **14 张业务表**，清单见 `docs/database.md`。不要新增表，除非先更新设计文档并说明理由。
2. **不做补考/缓考**：没有 `exam_attempt`，`grade_item` 没有 `kind`，总评不做替换或封顶。
3. **不做 GPA/绩点**：没有绩点字段和 GPA 页面；平均分只统计最高合格成绩，且为算术平均，不按学分加权。
4. **明确不做**：多教师/辅导教师、成绩修改审计、候补队列、课程评价、公告、考勤、先修课程、学期学分上限、跨院系选课限制、单双周排课、选课志愿/抽签、邮件短信通知、成绩恢复。
5. **选课硬规则必须有数据库层保障**：容量、重复选班、同学期同课程、三重时间冲突、选课/退课窗口、重修资格。Django 负责鉴权和友好报错，不能绕过数据库约束。
6. **`enrollment` 只允许通过 `fn_select_class` / `fn_drop_class` 写入**。应用层不直接 INSERT/UPDATE 选课表。
7. **成绩项权重和必须 100**，用可延迟约束触发器在事务提交时校验；成绩项一次性配置。任一分项未录，总评为 NULL。
8. **删除策略**：学生/教师/课程用 `is_active` 停用；院系/专业/学期被引用时 RESTRICT；教学班有 `selected` 记录时禁止置为 `closed/cancelled`，容量不得低于已选人数。
9. **命名**：数据库标识符英文小写 snake_case，表名单数；中文写在 COMMENT、文档和 UI 里；密码只存 Django 哈希。
10. **教学班只有一个主讲教师**：`teaching_class.teacher_id`；不做辅导教师、不做多教师关联表。

## 给 agent 的工作约定

- 先读 `docs/design.md` 和 `docs/database.md`，再动代码。
- 不要静默增加功能；超出范围的需求先改文档。
- 任何表结构变更都要同步更新 `docs/database.md`，包括字段、约束、索引、视图、函数、触发器。
- 数据库规则以 `docs/database.md` 为准；Django 层负责鉴权、事务编排、错误码映射和友好提示。
- 接口和错误码以 `docs/api.md` 为准；新增接口先补文档。
- 后端已可运行：Django 项目在 `backend/`，迁移与 `backend/db/schema_extra.sql` 已落地；测试命令为 `cd backend && python manage.py test tests`。
- 前端在 `frontend/`（Astro 7 + Bootstrap 5 + Tailwind 4），运行 `cd frontend && npm run dev`，默认接口 `http://127.0.0.1:8000/api`。
- 前端视觉方向已选定 A+C+B 并实现学生/教师页面（2026-11-08）；报告与 ER 图未完成，不要声称全部完成。
- 截图/浏览器自动化按 `docs/tooling.md`：优先系统 Chrome；Playwright 用系统 Python 或已有 venv，不要用 `npx` 自动安装。
- 前端 UI 用中文；标识符、表名、接口字段用英文。
- 前端已接入 Astro ClientRouter；页面脚本必须用 `onPageInit`（`src/lib/page-lifecycle.ts`）初始化，并在 init 内重新查询 DOM，不要在模块顶层缓存 DOM 引用；不要给带 `import` 的脚本加 `data-astro-rerun`。
- 验收时按 `docs/design.md` 的“答辩演示主线”和 `docs/functional-list.md` 的异常清单逐项走一遍。

## 当前状态

- [x] 功能范围与表结构设计确认（2026-11-05）
- [x] 设计文档落库
- [x] 功能清单整理为 Word/Excel 提交版（2026-11-05 生成；2026-11-21 清理组号占位，统一为第16组）
- [x] Django 后端：14 表模型与迁移、DRF 学生/教师接口、Django Admin（2026-11-07）
- [x] 数据库对象：9 视图、2 函数、11 触发器、EXCLUDE 约束、索引（2026-11-07）
- [x] 种子数据与接口演示脚本（2026-11-07）
- [x] 后端自动化测试 65 项通过（2026-11-08，`python manage.py test tests`）
- [x] 前端视觉方向选定 A+C+B，完成设计 token 与交互动效预览（2026-11-08）
- [x] Astro 学生端与教师端页面、JWT 路由守卫、联调（2026-11-08）
- [x] 演示数据改为计算机类课程（14 门、28 个当前学期开放课序号，另有 1 个历史班和 1 个草稿班），页面使用课程号/课序号命名（2026-11-08）
- [x] 四色课程语义色板、顶部色条与浅色/深色主题切换（2026-11-08）
- [x] 课表改为按学期展示全部课程（2026-11-08）
- [x] 登录页星轨浑天球与全站贯穿动效（2026-11-10，Astro ClientRouter + 原生 Canvas）
- [x] 前端设计收尾：登录页星图/网格/坐标背景、成绩卡片统一尺寸、页面脚本 `onPageInit` 生命周期修复（2026-11-10）
- [x] 答辩前全链路回归：后端 65 项测试、前端 `astro check`/`build`、API 演示脚本、浏览器端到端（学生选课/退课/冲突提示、教师四个标签页、Admin 统计页）通过；修复演示脚本课程号与空错误详情提示（2026-11-21）
- [ ] 演示数据中教师承担多门不同课程，属于已知简化，暂不修改；说明见 `docs/demo-data.md`
- [ ] ER 图与项目报告（前后端全部完成后统一撰写）
