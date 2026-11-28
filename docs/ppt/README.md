# 答辩 PPT 文档与生成说明

- 日期：2026-11-28
- 成品：`submission/第16组_答辩PPT.pptx`（18 页正文 + 2 页附录）
- 预览：`docs/ppt/preview.pdf`
- 页面文案：`docs/ppt/copy-v2.md`
- 内容大纲：`docs/ppt/outline.md`
- 设计规范：`docs/ppt/design-system.md`
- 语言风格：`docs/ppt/language-style.md`（V2）
- 主题调研：`docs/ppt/theme-research.md`

## 1. 页面结构

| 页 | 内容 |
|---|---|
| 1 | 封面（核心 ER 线稿） |
| 2 | 目录 |
| 3 | 项目背景 |
| 4 | 系统角色与功能 |
| 5 | 系统整体架构 |
| 6 | 系统功能（18 项，学生/教师/管理端各 6 项） |
| 7 | 核心实体关系 |
| 8 | 数据表与完整性约束 |
| 9 | 选课事务处理（9 项检查） |
| 10 | 排课与选课冲突检查 |
| 11 | 成绩计算规则 |
| 12 | 数据库对象 |
| 13 | SQL 查询与索引 |
| 14 | 系统界面（选课、课表、教师成绩录入） |
| 15 | 异常处理 |
| 16 | 系统测试 |
| 17 | 项目完成情况 |
| 18 | 小组分工 |
| A1 | 附录：完整 14 表 ER 图 |
| A2 | 附录：答辩 SQL 清单 Q01–Q09 |

## 2. 重新生成

```bash
cd tools/ppt
npm install
node build.js
```

生成结果写入 `docs/ppt/samples/course-selection-defense.pptx`。该目录是本地产物，已加入 `.gitignore`；需要提交时再复制到 `submission/第16组_答辩PPT.pptx`。

导出 PNG/PDF 预览可使用本机 PowerPoint COM，或直接打开 PPTX 检查。`docs/ppt/preview.pdf` 是当前成品预览。

## 3. 素材

| 路径 | 内容 |
|---|---|
| `docs/ppt/assets/er-core.png` | 封面用核心 ER 线稿 |
| `docs/ppt/assets/screenshots/` | 登录、学生选课/课表/成绩、教师课程/成绩录入截图 |
| `docs/er-diagram.png` | 附录用完整 14 表 ER 图 |
| `docs/ppt/references/` | 主题调研时实际访问的参考页面截图 |

截图使用演示账号 `2024001`、`T001`，数据由 `seed_demo` 生成，均为合成数据。

## 4. 待补内容

- 封面成员名单。
- 第 18 页成员姓名、具体分工与占比。

以上内容在 `tools/ppt/build.js` 的 `slideCover` 和 `slideTeam` 中替换后重新生成即可。

## 5. 相关文档

- `docs/er-diagram.md`：Mermaid 源码与关系说明
- `tools/er/render_er.py`：ER 图渲染脚本
- `tools/ppt/theme.js`：颜色、字体、页面尺寸
- `tools/ppt/layouts.js`：标题、页脚、卡片、表格、截图、代码块组件
- `tools/ppt/build.js`：20 页组装逻辑与演讲备注
