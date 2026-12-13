# 学生选课与成绩管理系统

> 2026 年数据库课程设计（方案二）· 第 16 组

一个面向高校教务场景的选课与成绩管理系统。学生按**教学班**选课、查看课表与成绩；教师维护自己教学班的成绩项和成绩；管理员通过 Django Admin 维护课程、学期、教学班与排课。

系统严格区分「课程（course）」与「教学班（teaching_class）」：同一门课可以在不同学期、由不同教师开设多个教学班，学生选择的是具体教学班。

## 功能概览

| 角色 | 功能 |
|---|---|
| 学生 | 检索教学班、选课/退课、我的课表、成绩查询（含重修历史）、个人信息 |
| 教师 | 我的课程、学生名单、成绩项配置、成绩录入/修改、班级统计与排名、教师课表 |
| 管理员 | 院系/专业/学生/教师/课程/学期/教室/节次/教学班/排课/账号维护、全局选课统计、平均分前 10 |

核心业务规则的兜底在数据库层：容量、重复选班、同学期同课程、时间冲突、选课/退课窗口、重修资格、成绩项权重、排课冲突等均由 PostgreSQL 函数、触发器或约束保证，Django 负责鉴权、事务编排和友好错误提示。

## 技术栈

| 层 | 选型 |
|---|---|
| 数据库 | PostgreSQL 14+，启用 `btree_gist` |
| 后端 | Python 3.12+，Django 6.1，Django REST Framework，SimpleJWT |
| 前端 | Node.js 20+，Astro 7，Bootstrap 5，Tailwind CSS 4 |
| 管理端 | Django Admin（session 登录） |
| 认证 | JWT（学生/教师前端）+ Django session（管理端） |

## 快速开始

### 1. 准备数据库

```bash
# 创建数据库（示例）
createdb -h localhost -U postgres course_selection
```

数据库迁移会启用 `btree_gist` 扩展，数据库账号需要相应权限。

### 2. 启动后端

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# 编辑 .env，至少填写 DB_PASSWORD；生产环境请同时修改 DJANGO_SECRET_KEY

python manage.py migrate
python manage.py seed_demo        # 生成演示数据；重复生成用 --reset
python manage.py runserver 0.0.0.0:8000
```

- REST 接口：<http://127.0.0.1:8000/api>
- Django Admin：<http://127.0.0.1:8000/admin/>

### 3. 启动前端

```bash
cd frontend
npm install
cp .env.example .env   # 可选；默认接口地址已经是 127.0.0.1:8000/api
npm run dev
```

- 前端入口：<http://127.0.0.1:4321>
- 登录页：<http://127.0.0.1:4321/login>

前端默认调用 `http://127.0.0.1:8000/api`。如需修改，在 `frontend/.env` 中设置：

```dotenv
PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api
```

## 演示账号

演示数据由 `python manage.py seed_demo` 生成。完整账号列表见 [`backend/README.md`](backend/README.md#4-演示账号)。

| 角色 | 用户名 | 密码 | 说明 |
|---|---|---|---|
| 管理员 | `admin` | `admin123456` | 可进入 Django Admin |
| 学生 | `2024001` | `student123` | 张三，含重修历史 |
| 学生 | `2024008` | `student123` | 吴十，可用于演示时间冲突 |
| 教师 | `T001` | `teacher123` | 李明 |

## 数据库设计

- **14 张业务表**：`department`、`major`、`student`、`teacher`、`account`、`course`、`semester`、`classroom`、`period`、`teaching_class`、`class_schedule`、`enrollment`、`grade_item`、`grade`
- **9 个视图**：总评、学期/全部学期最高合格成绩、平均分、班内排名、学生/教师课表、教学班/课程选课人数
- **2 个函数**：`fn_select_class`、`fn_drop_class`；选课/退课只能通过函数写入
- **11 个触发器**与 **EXCLUDE 约束**：容量、时间冲突、重修资格、排课冲突、成绩项权重等
- **索引**：按学生、教学班、学期、成绩等常用查询路径建立

数据库对象集中在 [`backend/db/schema_extra.sql`](backend/db/schema_extra.sql)，由迁移执行；完整字段、约束与索引说明见 [`docs/database.md`](docs/database.md)。

## 文档

| 文档 | 内容 |
|---|---|
| [`docs/design.md`](docs/design.md) | 功能范围、角色权限、业务规则、答辩演示主线 |
| [`docs/database.md`](docs/database.md) | 表结构、约束、索引、视图、函数、触发器 |
| [`docs/api.md`](docs/api.md) | REST 接口、错误码、前端页面 |
| [`docs/functional-list.md`](docs/functional-list.md) | 功能清单与 SQL 查询清单 |
| [`docs/demo-data.md`](docs/demo-data.md) | 演示数据规模与已知简化 |
| [`docs/er-diagram.md`](docs/er-diagram.md) | ER 图 Mermaid 源码与关系说明 |
| [`docs/ppt/README.md`](docs/ppt/README.md) | 答辩 PPT 结构、素材与重新生成说明 |
| [`backend/README.md`](backend/README.md) | 后端初始化、接口摘要、演示账号 |
| [`frontend/README.md`](frontend/README.md) | 前端运行、构建、认证与页面约定 |
| [`Agent.md`](Agent.md) | 开发者与 AI 编码助手的工作约定 |

出现冲突时，优先级为 `design.md` > `database.md` > `api.md` > `functional-list.md`。

## 测试与演示

```bash
# 后端自动化测试（需要可连接的 PostgreSQL）
cd backend
python manage.py test tests

# 前端类型检查与生产构建
cd frontend
npm run check
npm run build

# 接口演示：先启动后端，再执行
cd backend
python scripts/demo_api.py
```

`backend/scripts/demo_api.py` 会以学生和教师身份走一遍登录、检索、四类选课异常、课表、成绩和统计。

`backend/db/demo_queries.sql` 包含答辩/报告用的多表查询与 `EXPLAIN` 示例，可在 psql 中执行：

```bash
psql -h localhost -U postgres -d course_selection -f backend/db/demo_queries.sql
```

## 答辩材料

- 答辩 PPT：`submission/第16组_答辩PPT.pptx`（9 页正文 + 5 页附录，5 分钟版）
- 旧版备份：`submission/第16组_答辩PPT_v1_19页.pptx`
- PPT 预览：`docs/ppt/preview.pdf`
- ER 图：`docs/er-diagram.md`、`docs/er-diagram.svg`、`docs/er-diagram.png`
- 重新生成 PPT：

```bash
cd tools/ppt
npm install
node build.js
```

生成结果写入 `docs/ppt/samples/`（本地产物，不纳入版本库）；需要提交时再复制到 `submission/第16组_答辩PPT.pptx`。封面只写“第16组”，不列成员姓名；不设分工页。

## 目录结构

```text
.
├── backend/                  Django 项目
│   ├── apps/
│   │   ├── accounts/         账号、角色、JWT
│   │   ├── academics/        院系、专业、课程、学期、教室、节次
│   │   ├── teaching/         教学班、任课教师、排课
│   │   ├── enrollment/       选课、退课
│   │   ├── grades/           成绩项、成绩
│   │   ├── common/           错误处理、分页、权限、数据库工具
│   │   └── db/               数据库对象迁移、演示数据命令
│   ├── config/               Django 配置与 AdminSite
│   ├── db/                   schema_extra.sql、demo_queries.sql
│   ├── scripts/              API 演示脚本
│   ├── templates/admin/      管理端统计页模板
│   └── tests/                65 项自动化测试
├── frontend/                 Astro + Bootstrap + Tailwind 前端
│   └── src/
│       ├── components/       侧栏、星轨 Canvas 等共享组件
│       ├── layouts/          Base / Auth / App 布局
│       ├── lib/              API 客户端、JWT、课表与主题工具
│       ├── pages/            学生端、教师端、登录页
│       ├── scripts/          页面脚本
│       └── styles/           设计 token、全局样式
├── docs/                     设计文档与视觉参考
├── submission/               课程设计提交材料
├── tools/                    提交材料生成脚本
└── user_docs/                原始作业要求与参考材料（只读）
```

## 已知限制

- 演示数据中部分教师承担多门不同课程，属于为了让教师端页面有足够数据的简化，说明见 [`docs/demo-data.md`](docs/demo-data.md)。
- 不包含补考/缓考、GPA/绩点、候补队列、课程评价、公告、考勤、先修课程、学期学分上限、跨院系选课限制、单双周排课、志愿抽签、通知、成绩修改审计、成绩恢复等功能，完整非目标清单见 [`docs/design.md`](docs/design.md) 第 6 节。
- ER 图见 `docs/er-diagram.md`（同时提供 SVG/PNG）；答辩 PPT 见 `submission/第16组_答辩PPT.pptx`，生成脚本在 `tools/ppt/`。
- 课程报告见 `submission/第16组_学生选课与成绩管理系统_课程报告.pdf`，同名 DOCX 可编辑。
