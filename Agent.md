# Agent.md — 开发者与 AI 编码助手工作约定

本文件面向参与本项目的开发者与 AI 编码助手。开始修改前，先读 [`README.md`](README.md) 和下方的文档优先级；任何实现都应以设计文档为准，不要静默扩大功能范围。

## 1. 文档优先级

| 优先级 | 文档 | 作用 |
|---|---|---|
| 1 | [`docs/design.md`](docs/design.md) | 功能范围、角色权限、业务规则、验收标准 |
| 2 | [`docs/database.md`](docs/database.md) | 表、字段、约束、索引、视图、函数、触发器 |
| 3 | [`docs/api.md`](docs/api.md) | REST 接口、错误码、页面与接口对应关系 |
| 4 | [`docs/functional-list.md`](docs/functional-list.md) | 功能清单、SQL 查询清单 |
| 参考 | [`docs/demo-data.md`](docs/demo-data.md) | 演示数据规模与已知简化 |

**改设计先改文档，再改代码。** 如果发现文档与实现冲突，以文档为准；如果文档确实需要调整，先更新文档，并在提交说明中写明原因。

## 2. 技术栈与模块职责

| 层 | 技术 | 职责 |
|---|---|---|
| 数据库 | PostgreSQL 14+，`btree_gist` | 表结构、约束、视图、函数、触发器、索引 |
| 后端 | Django + DRF + SimpleJWT | 鉴权、事务编排、错误码映射、Admin |
| 前端 | Astro + Bootstrap + Tailwind | 学生端、教师端、登录页 |
| 管理端 | Django Admin | 基础数据维护、只读统计 |

后端模块：

| 模块 | 职责 |
|---|---|
| `backend/apps/accounts` | 账号、角色、JWT、学生/教师个人信息 |
| `backend/apps/academics` | 院系、专业、课程、学期、教室、节次 |
| `backend/apps/teaching` | 教学班、任课教师、排课、教师端课程与名单 |
| `backend/apps/enrollment` | 学生检索、选课、退课、课表 |
| `backend/apps/grades` | 成绩项、成绩矩阵、成绩查询、班级统计 |
| `backend/apps/common` | 统一错误响应、分页、权限、数据库查询工具 |
| `backend/apps/db` | `schema_extra.sql` 迁移、`seed_demo` 命令 |

## 3. 不可动摇的业务与数据库规则

1. **14 张业务表**，清单见 `docs/database.md`。不要新增表，除非先更新设计文档并说明理由。
2. **不做补考/缓考**：没有 `exam_attempt`，`grade_item` 没有 `kind`，总评不做替换或封顶。
3. **不做 GPA/绩点**：没有绩点字段和 GPA 页面；平均分只统计每门课最高合格总评，且为算术平均，不按学分加权。
4. **教学班只有一个主讲教师**：`teaching_class.teacher_id`；不做辅导教师，也不做多教师关联表。
5. **选课/退课只能通过数据库函数**：`fn_select_class` / `fn_drop_class`。应用层不得直接 `INSERT`/`UPDATE` `enrollment`，`enrollment` 在 Django Admin 中只读。
6. **选课硬规则必须有数据库层保障**：容量、重复选班、同学期同课程、时间冲突、选课/退课窗口、重修资格。Django 负责鉴权和友好报错，不能绕过数据库约束。
7. **成绩项权重和必须为 100**：用可延迟约束触发器在事务提交时校验；成绩项一次性配置。任一分项未录，总评为 `NULL`。
8. **删除策略**：学生/教师/课程用 `is_active` 停用；院系/专业/学期被引用时 `RESTRICT`；教学班有 `selected` 记录时禁止置为 `closed`/`cancelled`，容量不得低于已选人数。
9. **命名**：数据库标识符英文小写 `snake_case`，表名单数；中文写在 `COMMENT`、文档和 UI 里；密码只存 Django 哈希。
10. **时区**：`Asia/Shanghai`，Django `USE_TZ=True`。

完整非目标清单见 `docs/design.md` 第 6 节。不要自行加入候补队列、课程评价、公告、考勤、先修课程、跨院系限制、单双周、志愿抽签、通知、成绩审计或成绩恢复等功能。

## 4. 数据库变更流程

1. 修改 `backend/apps/*/models.py`。
2. 生成迁移：`python manage.py makemigrations`。
3. 如涉及视图、函数、触发器、EXCLUDE 约束或延迟约束，修改 `backend/db/schema_extra.sql`，并确保迁移会重新执行它。
4. 同步更新 `docs/database.md`，包括字段、约束、索引、视图、函数、触发器。
5. 运行 `python manage.py migrate` 和 `python manage.py test tests`。
6. 演示数据需要同步时，修改 `backend/apps/db/management/commands/seed_demo.py`，再执行 `python manage.py seed_demo --reset`。

注意事项：

- `schema_extra.sql` 是数据库对象的唯一真源，不要把触发器/视图散落到 Python 代码里。
- 数据库函数/触发器约定用 `CODE|中文说明` 作为异常消息，后端 `apps/common/errors.py` 会把它转换成统一错误响应。
- 并发选课依赖教学班行锁与学生行锁；修改函数时不要移除锁顺序。

## 5. 接口变更流程

1. 先更新 `docs/api.md`：路径、请求、响应、错误码。
2. 在 `backend/apps/*/views.py` 实现，必要时在 `services.py` 中拆出事务逻辑。
3. 错误响应统一为：

```json
{
  "code": "CLASS_FULL",
  "message": "教学班已满",
  "detail": {}
}
```

4. 新增错误码时，同步更新 `apps/common/errors.py` 的 `STATUS_BY_CODE` 和 `MESSAGES`。
5. 教师端接口必须做对象级校验：只能访问 `teaching_class.teacher_id` 等于自己的教学班。
6. 学生端接口只能返回当前登录学生自己的数据。

## 6. 前端约定

- 前端 UI 用中文；标识符、表名、接口字段用英文。
- 页面脚本通过 `src/lib/page-lifecycle.ts` 的 `onPageInit(pageKey, rootSelector, init)` 初始化。
- `init` 内部必须重新查询 DOM，不要在模块顶层缓存 DOM 引用；客户端导航后旧节点会被替换。
- 不要给带 `import` 的 `<script>` 加 `data-astro-rerun`，否则会报 `Cannot use import statement outside a module`。
- `AppLayout` 的 `initShell` 与 `BaseLayout` 的 `initTheme` 会在 `astro:page-load` 后重跑；`auth-ok` 必须每次导航后重新添加，否则 `.app-body` 会被隐藏。
- 登录成功后通过 `astro:transitions/client` 的 `navigate()` 进入系统，保持全站 Canvas 不重建。
- 课程色按语义固定为四类，新增页面沿用 `src/lib/colors.ts` 的定义，不要另造色板。
- JWT 存在 `localStorage`（`css.access`、`css.refresh`、`css.user`）；Admin 不使用前端登录。

## 7. 常用命令

```bash
# 后端
cd backend
python manage.py check
python manage.py migrate
python manage.py seed_demo --reset
python manage.py runserver 0.0.0.0:8000
python manage.py test tests
python scripts/demo_api.py          # 需先启动后端

# 前端
cd frontend
npm install
npm run dev
npm run check
npm run build
npm run preview
```

浏览器截图/自动化按 [`docs/tooling.md`](docs/tooling.md)：优先系统 Chrome；Playwright 使用系统 Python 或已有 venv，不要用 `npx` 自动安装。

## 8. 测试与验收

提交前至少运行：

```bash
cd backend && python manage.py test tests
cd frontend && npm run check && npm run build
```

后端测试覆盖登录与权限、选课/退课、四类选课异常、并发抢容量、教学班状态与容量保护、四类排课冲突、成绩项与成绩、统计排名。新增规则时先补测试，再改实现。

验收时按 `docs/design.md` 的「答辩演示主线」和「验收标准」逐项走一遍。

## 9. 协作与提交

- 不要提交 `.env`、数据库密码、密钥、`node_modules`、构建产物或本地截图。
- 数据库和前端依赖的本地配置分别放在 `backend/.env`、`frontend/.env`，这两个文件已被忽略。
- 提交前检查 `git status`，确认没有把演示数据、临时文件或敏感配置带进版本库。
- 提交信息写清楚「改了什么、为什么改」；涉及文档变更时一并提交。
- 合并或推送前先与项目负责人确认。

## 10. 当前阶段

系统实现、数据库对象、演示数据和自动化测试已完成。前端包含登录页星轨动效、学生端和教师端页面；后端包含 65 项自动化测试。课程报告、ER 图与答辩 PPT 仍在准备中。

如果任务超出当前设计范围，先回到 `docs/design.md` 确认是否属于非目标；属于非目标的需求应先讨论，而不是直接实现。
