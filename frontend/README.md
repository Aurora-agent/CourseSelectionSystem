# 学生选课与成绩管理系统 — 前端

Astro 5/7 + Bootstrap 5 + Tailwind CSS 4 的学生端与教师端页面。设计基线见仓库根目录的 `docs/design.md`、`docs/api.md`；视觉方向为 A（纸上的学期）+ C（课表网格）+ B（登录页/周切换点缀）。

## 1. 环境要求

- Node.js 20+（当前验证环境：Node 24.15.0）
- npm 10+（当前验证环境：npm 12.0.2）
- 后端 Django 运行在 `http://127.0.0.1:8000`

## 2. 初始化

```bash
cd frontend
npm install
```

后端接口地址默认是 `http://127.0.0.1:8000/api`。如需修改，在 `frontend/.env` 中设置：

```dotenv
PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api
```

## 3. 运行

```bash
# 终端 1：后端
cd backend
python manage.py runserver 0.0.0.0:8000

# 终端 2：前端
cd frontend
npm run dev
```

- 前端：`http://127.0.0.1:4321`
- 登录页：`http://127.0.0.1:4321/login`
- 管理端：`http://127.0.0.1:8000/admin/`

## 4. 构建与检查

```bash
npm run check    # astro check + TypeScript
npm run build    # astro check && astro build（Node standalone SSR）
npm run preview  # 预览构建产物
```

生产运行使用 `@astrojs/node` standalone 适配器，构建后执行 `node dist/server/entry.mjs`。

## 5. 目录

```text
src/
  layouts/          Base / Auth / App 布局
  components/       Sidebar 等共享组件
  lib/              API 客户端、JWT、格式化、课表渲染、token
  pages/            路由页面
  scripts/          页面脚本（登录、学生端、教师端）
  styles/           设计 token、全局样式、课表与登录页样式
public/             favicon 等静态资源
```

## 6. 界面命名

界面品牌为「本科教务系统」，面向学生/教师的文案使用真实教务系统叫法：**课程号**、**课序号**、**选课**、**成绩查询**。数据库与接口层仍保留 `course` / `teaching_class`，页面不展示内部 `class_code`（例如 `2026F-301038010-01`），只展示课序号 `01`。

课程色按语义固定为四类：专业核心（赭石红）、专业实践（普鲁士蓝）、数理基础（鼠尾草绿）、通识/安全（古典紫）。课程表格、课表卡片和成绩卡片使用对应的 2px 顶部色条与色点。

## 7. 认证约定

- 登录调用 `POST /api/auth/login`，把 `access`、`refresh`、`user` 存在 `localStorage`。
- 请求头带 `Authorization: Bearer <access>`；401 时用 refresh 换新 access，失败则回登录页。
- 路由守卫在 `<head>` 内联脚本里先按 `user.role` 检查，避免未登录页面闪现。
- 管理端不使用本前端，继续走 Django Admin 的 session 登录。

## 8. 主题

侧栏底部和登录页右上角提供浅色/深色主题切换；偏好存 `localStorage` 的 `css.theme`。默认浅色，深色主题使用同一套 A+C+B 结构，只是替换为深色画布、低亮度表面和四色课程语义色。

## 9. 字体

字体由 npm 包本地打包，不依赖外网：

- `@fontsource/noto-serif-sc`：中文衬线标题
- `@fontsource-variable/noto-sans-sc`：中文正文
- `@fontsource-variable/jetbrains-mono`：时间、课程代码、分数

## 10. 与设计资料的关系

视觉方向（A 纸上的学期 + C 课表网格 + B 登录页/周切换点缀）已落在 `src/styles/` 的设计 token 与组件样式中，本仓库不包含设计板源文件。

## 11. 星轨浑天球与贯穿动效

- 组件：`src/components/AstrolabeCanvas.astro`；渲染引擎：`src/lib/astrolabe.ts`；样式：`src/styles/astrolabe.css`。
- 全站只保留一个 Canvas，挂在 `BaseLayout` 中，通过 Astro `<ClientRouter />` 与 `transition:persist="global-astrolabe"` 在页面导航时保持不重建。
- 三幕状态：
  - `hero`：全屏居中球体，配竖排品牌刊头（本科教务系统 + 选课/课表/成绩）、描边艺术字 CHRONO、星座连线、外围虚线轨道、00/06/12/18 刻度与星点底纹。
  - `login`：登录页真实滚动 200vh，滚动进度通过 `--hero-progress` 从 0 连续过渡到 1；开屏装饰渐隐，登录卡渐显并左移，球体同步左移、放大。滚动、方向键、触摸、点击都可进入。背景增加星图刻度盘、96px 边缘网格、RA/DEC/ALT/AZ 坐标标注、两组星座与天球-登录卡连接线。
  - `system`：球体移到右下角背景，尺寸约 `0.62 × min(宽, 高)`，浅色透明度 0.27（深色 0.34），转速降到约 `0.0009`/帧，避免干扰阅读。
- 球体由原生 Canvas 2D 绘制：斐波那契球面点、经纬线、三条陀螺环、72 格外围刻度环和抽象几何节点；不使用旋转文字环，也不引入动画库。
- 登录页装饰由 `login.css` 的 `.hero-ui`、`.login-decor` 与 `login-page::after` 星点底纹实现；登录卡在右侧栏内左对齐，避免过于贴边。
- 登录成功后通过 `astro:transitions/client` 的 `navigate()` 进入系统，保证画布不刷新；新增页面脚本应使用 `astro:page-load` 或 `astro:before-swap` 处理客户端导航。
- `prefers-reduced-motion: reduce` 下不启动 `requestAnimationFrame`，只渲染静态帧。

## 12. 客户端导航与页面脚本

- 页面脚本统一通过 `src/lib/page-lifecycle.ts` 的 `onPageInit(pageKey, rootSelector, init)` 初始化。
- `init` 内部必须重新查询 DOM 元素；不要在模块顶层缓存 `const el = $("#...")`，因为客户端导航后旧节点会被替换。
- 同一个页面再次访问时，模块可能被浏览器缓存而不重新执行；`onPageInit` 会监听 `astro:page-load`，用 body 上的 `pageInit` 标记避免重复绑定。
- 不要给带 `import` 的 `<script>` 添加 `data-astro-rerun`：Astro 会把它当作普通脚本执行，报 `Cannot use import statement outside a module`。
- `AppLayout` 的 `initShell` 与 `BaseLayout` 的 `initTheme` 也会在 `astro:page-load` 后重跑；`auth-ok` 必须每次导航后重新添加，否则 `.app-body` 会被 `visibility: hidden` 隐藏。

## 13. 当前状态（2026-11-10）

- 学生端：选课、我的课表、成绩查询、个人信息已完成；成绩查询移除打印/导出入口，成绩卡片统一为相同宽高。
- 教师端：我的课程、我的课表、个人信息、教学班详情（名单/成绩项/成绩/统计）已完成。
- 登录页：开屏星轨球、滚动渐隐渐现、星图刻度/网格/坐标背景、登录卡信息层次已完成。
- 全站：Astro ClientRouter + `transition:persist` 贯穿；页面脚本使用 `onPageInit`，重复进入栏目不再需要刷新。
- ER 图：`docs/er-diagram.md`（Mermaid 源码与 SVG/PNG）。
