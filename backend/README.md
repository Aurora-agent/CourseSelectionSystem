# 学生选课与成绩管理系统 — 后端

本目录是 Django + DRF 后端。设计基线见仓库根目录的 `docs/design.md`、`docs/database.md`、`docs/api.md`。

## 1. 环境要求

- Python 3.12+（当前验证环境：Python 3.14.5）
- PostgreSQL 14+（当前验证环境：PostgreSQL 18.6）
- 依赖见 `requirements.txt`

## 2. 初始化

```bash
# 1) 创建数据库（示例）
createdb -h localhost -U postgres course_selection

# 2) 配置连接
cp .env.example .env
# 编辑 .env，至少填写 DB_PASSWORD

# 3) 安装依赖
python -m pip install -r requirements.txt

# 4) 建表 + 视图/函数/触发器/EXCLUDE
python manage.py migrate

# 5) 生成演示数据
python manage.py seed_demo
```

`.env` 示例：

```dotenv
DB_NAME=course_selection
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
```

## 3. 运行

```bash
python manage.py runserver 0.0.0.0:8000
```

- REST 接口前缀：`/api`
- Django Admin：`http://127.0.0.1:8000/admin/`

## 4. 演示账号

| 角色 | 用户名 | 密码 | 说明 |
|---|---|---|---|
| 管理员 | `admin` | `admin123456` | 可进入 Django Admin |
| 学生 | `2024001` | `student123` | 张三，有不及格重修历史 |
| 学生 | `2024002` | `student123` | 李四，历史已合格 |
| 学生 | `2024003` | `student123` | 王五，当前数据结构教学班已满 |
| 学生 | `2024004` | `student123` | 赵六，数据库原理已录成绩 |
| 学生 | `2024005` | `student123` | 钱七，数据库原理已录成绩 |
| 学生 | `2024006` | `student123` | 孙八，人工智能/机器学习 |
| 学生 | `2024007` | `student123` | 周九，信息安全方向 |
| 学生 | `2024008` | `student123` | 吴十，计算机网络/组成原理 |
| 教师 | `T001` | `teacher123` | 李明，数据库原理/操作系统/软件工程等 |
| 教师 | `T002` | `teacher123` | 王芳，数据结构/计算机网络等 |
| 教师 | `T003` | `teacher123` | 陈强，算法/组成原理/人工智能等 |
| 教师 | `T004` | `teacher123` | 赵磊，信息安全/密码学 |
| 教师 | `T005` | `teacher123` | 刘敏，网络攻防/Web 开发等 |

演示数据以计算机相关课程为主：14 门课程、28 个当前学期开放课序号，另有 1 个历史学期演示班和 1 个草稿班，覆盖数据库、数据结构、操作系统、网络、软件工程、组成原理、算法、AI、Web、编译、机器学习、信息安全、密码学和网络攻防。

> 已知简化：为了让教师端页面有足够数据，部分教师承担了多门不同课程；现实中更常见的是 1–2 门课 + 多个课序号。暂不修改，详见 `docs/demo-data.md`。

重新生成演示数据：

```bash
python manage.py seed_demo --reset
```

## 5. 接口摘要

| 方法 | 路径 | 角色 |
|---|---|---|
| POST | `/api/auth/login` | 公共 |
| POST | `/api/auth/refresh` | 公共 |
| GET | `/api/auth/me` | 登录用户 |
| GET | `/api/student/classes` | 学生 |
| GET | `/api/student/classes/{id}` | 学生 |
| POST | `/api/student/classes/{id}/select` | 学生 |
| POST | `/api/student/classes/{id}/drop` | 学生 |
| GET | `/api/student/timetable` | 学生 |
| GET | `/api/student/grades` | 学生 |
| GET | `/api/student/profile` | 学生 |
| GET | `/api/teacher/classes` | 教师 |
| GET | `/api/teacher/classes/{id}` | 教师 |
| GET | `/api/teacher/classes/{id}/students` | 教师 |
| GET/PUT | `/api/teacher/classes/{id}/grade-items` | 教师 |
| GET/PUT | `/api/teacher/classes/{id}/grades` | 教师 |
| GET | `/api/teacher/classes/{id}/stats` | 教师 |
| GET | `/api/teacher/timetable` | 教师 |
| GET | `/api/teacher/profile` | 教师 |

完整请求/响应与错误码见 `docs/api.md`。

## 6. 数据库对象

`db/schema_extra.sql` 由迁移 `db_objects.0001_schema_extra` 执行，包含：

- 9 个视图：总评、学期/全部学期最高合格成绩、平均分、班内排名、学生/教师课表、教学班/课程选课人数
- 2 个函数：`fn_select_class`、`fn_drop_class`
- 触发器：容量、同学期同课程、时间冲突、重修资格、教学班状态/容量保护、排课自冲突、教师冲突、学生冲突、成绩项归属、权重和延迟校验
- `EXCLUDE USING gist`：教室排课冲突
- `btree_gist` 扩展

数据库对象与业务规则的对应关系见 `docs/database.md` 第 5–8 节。

## 7. 测试

```bash
python manage.py test tests
```

测试覆盖：

- 登录、停用账号、角色/对象权限
- 选课成功、重复选班、同学期同课程、容量满、时间冲突、窗口关闭、已合格重修、重修标记
- 退课、退课截止、未选课退课
- 并发抢最后一个名额（PostgreSQL 行锁）
- 教学班开班条件、关闭/取消保护、降容量保护
- 教室/教师/学生/同班排课四类冲突
- 成绩项权重和、分数越界、成绩项归属、成绩项删除保护、成绩统计排名
- Admin 统计页与选课记录只读

## 8. 接口演示脚本

服务启动后：

```bash
python scripts/demo_api.py
```

脚本会以学生和教师身份走一遍登录、检索、四类选课异常（重复选班、同学期同课程、满员、时间冲突）、课表、成绩、统计。

## 9. 说明

- 前端（Astro）已实现，接口契约以 `docs/api.md` 为准；运行方式见 `frontend/README.md`。
- 选课/退课只通过数据库函数写入；`enrollment` 在 Admin 中只读。
- 演示数据中的当前学期选课窗口会随生成时间自动保证可用。
