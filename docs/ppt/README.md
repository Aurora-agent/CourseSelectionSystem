# 答辩 PPT 文档与生成说明

- 日期：2026-12-12
- 成品：`submission/第16组_答辩PPT.pptx`（9 页正文 + 5 页附录，5 分钟版）
- 旧版备份：`submission/第16组_答辩PPT_v1_19页.pptx`
- 预览：`docs/ppt/preview.pdf`
- 页面文案：`docs/ppt/copy-v2.md`
- 内容大纲：`docs/ppt/outline.md`
- 设计规范：`docs/ppt/design-system.md`
- 语言风格：`docs/ppt/language-style.md`（V2）
- 主题调研：`docs/ppt/theme-research.md`

## 1. 页面结构

| 页 | 内容 |
|---|---|
| 1 | 封面（课题、第16组、2026 年 12 月、核心 ER 线稿） |
| 2 | 目录（系统概览 / 选课与冲突 / 成绩 / 异常处理） |
| 3 | 系统概览（三类角色、架构、核心 ER、数据库对象计数） |
| 4 | 选课与退课（9 步校验、双行锁、触发器兜底、选课截图） |
| 5 | 时间冲突检查（EXCLUDE、三类触发器、冲突提示截图） |
| 6 | 成绩（成绩项、总评、NULL、重修、教师录入截图） |
| 7 | 异常处理：选课与退课（9 条） |
| 8 | 异常处理：排课、成绩与权限（8 条） |
| 9 | 结束 |
| A1 | 附录：完整 14 表 ER 图 |
| A2 | 附录：必做 SQL 与索引 Q01–Q09 |
| A3 | 附录：异常清单（25 条） |
| A4 | 附录：14 表结构与关键约束 |
| A5 | 附录：关键 SQL（双行锁、延迟约束触发器、EXCLUDE） |

## 2. 时间安排

- PPT 讲解约 2 分钟；现场演示约 3 分钟；问答 2–3 分钟。
- 演示顺序建议：学生登录选课 → 触发满员/时间冲突 → 查看课表 → 教师登录录入成绩 → 查看班级统计。
- PPT 本身能独立讲完；演示失败时用截图和表格继续。

## 3. 重新生成

```bash
cd tools/ppt
npm install
node build.js
```

生成结果写入 `docs/ppt/samples/course-selection-defense.pptx`。该目录是本地产物，已加入 `.gitignore`；需要提交时再复制到 `submission/第16组_答辩PPT.pptx`。

导出 PNG/PDF 预览可使用本机 PowerPoint COM，或直接打开 PPTX 检查。`docs/ppt/preview.pdf` 是当前成品预览。

## 4. 素材

| 路径 | 内容 |
|---|---|
| `docs/ppt/assets/er-core.png` | 封面和系统概览用核心 ER 线稿 |
| `docs/ppt/assets/screenshots/student-classes.png` | 学生选课页 |
| `docs/ppt/assets/screenshots/teacher-class-grades.png` | 教师成绩录入页 |
| `docs/ppt/assets/screenshots/conflict-toast.png` | 时间冲突提示的局部截图 |
| `docs/er-diagram.png` | 附录用完整 14 表 ER 图 |
| `docs/ppt/references/` | 主题调研时实际访问的参考页面截图 |

截图使用演示账号 `2024001`、`T001`，数据由 `seed_demo` 生成，均为合成数据。

## 5. 已确认内容

- 封面只写“第16组”，不列成员姓名。
- 不设小组分工页；分工信息在课程报告第 6 章。
- 不展示“未实现”“非目标”“待定”内容。
- 正文不写功能总数，按角色列功能，避免 18 项与 29 项两套口径混用。
- 正文不写测试数量；测试结果在报告和问答中说明。

## 6. 相关文档

- `docs/er-diagram.md`：Mermaid 源码与关系说明
- `tools/er/render_er.py`：ER 图渲染脚本
- `tools/ppt/theme.js`：颜色、字体、页面尺寸
- `tools/ppt/layouts.js`：标题、页脚、卡片、表格、截图、代码块组件
- `tools/ppt/build.js`：14 页组装逻辑与演讲备注
