# 前端视觉方向提案：配色、字体、课程卡片与动效

- 日期：2026-11-07
- 阶段：**只讨论视觉气质与配色/动效，不讨论最终布局**
- 配套：`docs/design.md`、`docs/api.md`
- 技术边界：Astro + Bootstrap 5 + Tailwind CSS；中文界面；学生端优先
- 设计板：`docs/design-assets/*.html`（可直接双击打开）、`docs/design-assets/*.png`

> **2026-11-08 已选定实施方向：A + C + B 混合，比例 7:2:1。**
> A 的暖白/陶土/衬线标题打底；C 的 1px 网格与等宽节次数字用于课表；B 的毛玻璃与轻弹簧只用于登录页和周切换点缀。
> 浅色界面；学生端与教师端共用同一套 token，教师端减少装饰、提高信息密度。提供浅色/深色主题切换，默认浅色；主题偏好存 `localStorage`。
> 登录页最终采用居中卡片，不使用大面积 hero 或宣传式文案。

> 先选“气质”，再选“主色”，最后再谈布局。  
> 本轮的产出是 5 套可选方向，不是最终定稿。

---

## 0. 先看总览

![五套配色方向总览](design-assets/overview.png)

五套方案分别对应五种完全不同的产品性格：

| 方案 | 名称 | 一句话 | 最适合的感觉 |
|---|---|---|---|
| A | 纸上的学期 / Paper & Clay | 温暖、安静、像一本摊开的课程手帐 | 学术、耐看、适合报告截图 |
| B | 雾面校园 / Frosted Campus | 有空气感、有光，但不过度炫技 | 精致、现代、演示抓眼 |
| C | 瑞士信号 / Swiss Signal | 像一张被设计师重新排过的课表 | 清晰、理性、设计感强 |
| D | 校园手帐 / Campus Planner | 把一学期排成一张愿意每天打开的贴纸页 | 亲切、年轻、学生友好 |
| E | 夜航自习室 / Night Study | 为晚间自习、专注和一点点科技感准备 | 沉浸、专注、偏 tech |

每套方案都单独做了一张设计板，包含：配色色块、字体样例、5 天课表局部、课程卡片、按钮/筛选控件、动效时长与缓动曲线。

- [方案 A 设计板](design-assets/scheme-paper.html) · [PNG](design-assets/scheme-paper.png)
- [方案 B 设计板](design-assets/scheme-glass.html) · [PNG](design-assets/scheme-glass.png)
- [方案 C 设计板](design-assets/scheme-swiss.html) · [PNG](design-assets/scheme-swiss.png)
- [方案 D 设计板](design-assets/scheme-planner.html) · [PNG](design-assets/scheme-planner.png)
- [方案 E 设计板](design-assets/scheme-night.html) · [PNG](design-assets/scheme-night.png)

> 设计板里的课表是 5×12 课表的局部，只用于看颜色和卡片质感；正式页面会保留完整 12 节、周次切换和移动端适配。

**动效预览（真实动画）**：[motion-preview.html](design-assets/motion-preview.html) · [静态 PNG](design-assets/motion-preview.png)

> 5 张设计板本身是静态的，只写了动效参数。`motion-preview.html` 把入场、悬停、周次切换做成了可交互预览：每个方案都能切换第 1/3/5 周、重播卡片入场、悬停课程卡片。用浏览器直接打开即可，不依赖网络。

---

## 1. 这次先定什么，不定什么

**这次要定：**

1. 整体气质：温暖 / 冷静 / 友好 / 科技 / 设计感。
2. 主色和课程色：一套能支撑课表、成绩、选课页的色板。
3. 明暗：只做浅色、只做深色，还是两者都做。
4. 动效强度：克制 / 中等 / 明显。
5. 课程卡片的方向：纸张 / 玻璃 / 硬边色块 / 贴纸 / 深色微光。

**这次不定：**

- 页面栅格、侧边栏、顶部导航的具体布局；
- 每个页面有哪些区块、信息层级怎么排；
- 教师端和管理端是否与学生端完全同一套视觉；
- 具体组件库的取舍（Bootstrap 组件要保留多少、重写多少）。

---

## 2. 共同的设计约束

不论选哪套，下面几条建议保持不变：

- **课表是主角**：课程卡片必须比背景更“实”，空单元格要安静，不能和数据抢注意力。
- **课程颜色固定**：同一门课在所有页面用同一种颜色，颜色由课程代码稳定映射，不随页面变化。
- **不靠颜色单独传达信息**：课程卡片同时有课程代码、课程名、时间；颜色只是辅助。
- **分数/时间用等宽数字**：`08:00–09:40`、`80.1`、`CS101` 这类信息用等宽字体更整齐。
- **动效只做三件事**：帮助理解层级、提示状态变化、让周切换更自然；不做无意义的漂浮和闪烁。
- **必须支持 `prefers-reduced-motion`**：关闭位移、缩放和视差，只保留淡入淡出。
- **正文对比度至少 4.5:1**，大字号/装饰色可以放宽，但不能用低对比色承载关键信息。

---

## 3. 方案 A：纸上的学期 / Paper & Clay

![方案 A](design-assets/scheme-paper.png)

### 气质

Anthropic 官网式的暖白画布、陶土色点缀、衬线标题和大量留白。它不像“管理后台”，更像一本排版讲究的课程手帐。适合把系统做成一个**有学术气质、耐看、截图好看**的产品。

### 配色

| 色值 | 角色 | 用法 | 对比度备注 |
|---|---|---|---|
| `#FAF9F5` | 画布 / Ivory | 页面底色，不用纯白 | 与墨色 17.5:1 |
| `#141413` | 墨色 / Ink | 主文字、深色按钮 | 与画布 17.5:1 |
| `#6F6D66` | 次级文字 / Muted | 说明、教师、教室 | 与画布 4.58:1，达 AA |
| `#D97757` | 陶土 / Clay | 装饰、强调、图表 | 与画布 2.96:1，**只做大字/色块/边框** |
| `#A9583E` | 深陶土 / Clay Deep | 链接、主按钮、正文强调 | 与画布 4.80:1，可用于小字 |
| `#E3DACC` | 燕麦 / Oat | 分隔线、浅填充、标签底 | 与墨色 13.31:1 |
| `#6A9BCC` | 天空 / Sky | 课程色、辅助图表 | 适合做色块/边线 |
| `#788C5D` | 橄榄 / Olive | 课程色、通过状态 | 适合做色块/边线 |

课程色建议：`#A9583E`、`#6A9BCC`、`#788C5D`、`#C46686`、`#D97757`、`#8A6A9E`。  
卡片使用“8% 课程色 + 白色”的浅底，左侧 4px 课程色竖线，正文保持墨色，避免低对比。

### 字体

- 标题：`"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, serif`
- 正文：`"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif`
- 时间/代码：`Consolas, "Cascadia Code", monospace`
- 中文标题建议用宋体/思源宋体，英文标题用 Georgia；不要全站衬线，正文保持无衬线。

### 课程卡片

- 像一张浅色纸片：1px 暖灰边框，9px 圆角，很轻的阴影。
- 左侧 4px 课程色竖线，卡片底色是课程色的 8% 浅染。
- 课程名用衬线 17px，课程代码/教师/教室用无衬线小字，时间用等宽。
- 悬停只上移 2px，阴影略微加深；不做旋转和弹跳。

### 动效

- 时长：`180ms`（悬停）/ `260ms`（卡片入场）/ `420ms`（周切换）
- 缓动：`cubic-bezier(.22, 1, .36, 1)`
- 入场：卡片 `opacity 0→1`、`translateY(8px)→0`，按 35ms 错峰。
- 周切换：旧卡片交叉淡出，新卡片淡入；不做整页横向滑动。
- 顶部“当前周”胶囊用一个 200ms 的背景滑动。

### 优点 / 风险

- 优点：辨识度高、温暖、适合长文报告和答辩截图；中文衬线标题很出效果。
- 风险：陶土色本身对比度低，不能直接拿来做小字；衬线字体在数据密集页面要克制使用。
- 适合：学生课表、成绩、选课检索；教师端可复用同一套色板，但减少装饰。

### 参考网站

- [Anthropic 官网](https://www.anthropic.com/)：暖白 `#FAF9F5`、陶土 `#D97757`、衬线/无衬线混排。
- [Notion](https://www.notion.com/)：纸张感、低饱和、温和的层级。
- [Are.na](https://www.are.na/)：安静的编辑式排版。
- [Cosmos](https://www.cosmos.so/)：克制的视觉策展风格。

---

## 4. 方案 B：雾面校园 / Frosted Campus

![方案 B](design-assets/scheme-glass.png)

### 气质

Apple 官网式的留白、柔和网格渐变、毛玻璃面板和轻弹簧动效。它的第一眼最“贵”，适合在演示时制造“这不像课程作业”的惊喜。核心不是堆特效，而是**光感、层次和动效的节制**。

### 配色

| 色值 | 角色 | 用法 | 对比度备注 |
|---|---|---|---|
| `#F5F5F7` | 画布 | 浅灰白页面底 | 与墨色 15.46:1 |
| `#1D1D1F` | 墨色 | 主文字、深色按钮 | 15.46:1 |
| `#6E6E73` | 次级文字 | 说明、meta | 4.66:1 |
| `#0071E3` | 苹果蓝 | 主按钮、链接 | 与白 4.70:1；与画布 4.31:1 |
| `#0A84FF` | 亮蓝 | 课程色/高亮 | 适合色块与大面积 |
| `#FF9F0A` | 橙色 | 课程色 | 适合色块 |
| `#30D158` | 绿色 | 课程色/成功 | 适合色块 |
| `#BF5AF2` | 紫色 | 课程色 | 适合色块 |

背景用三层柔和径向渐变（蜜桃、天蓝、淡紫）+ 大模糊，前景面板用 `rgba(255,255,255,.55)` + `backdrop-filter: blur(26px) saturate(140%)`。课程卡片建议用“课程色 18% + 白色”的渐变，而不是纯白，否则整页会发灰。

### 字体

- 标题/正文：`"SF Pro Display", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`
- 数字/代码：`Consolas, "Cascadia Code", monospace`
- 标题用大字号、负字距；正文保持中性；中文不要强行用衬线。

### 课程卡片

- 18px 圆角、半透明玻璃底、1px 白色高光边框。
- 左侧 4px 课程色，右上角一个 8px 课程色圆点；卡片底色带课程色渐变。
- 悬停 `scale(1.02)` + 阴影扩散；按下 `scale(0.98)`。
- 卡片之间留出足够空气，不要做密集表格线。

### 动效

- 时长：`220ms`（悬停）/ `420ms`（卡片）/ `680ms`（周切换）
- 小元素：`cubic-bezier(.34, 1.56, .64, 1)` 轻弹簧；布局移动：`cubic-bezier(.22, 1, .36, 1)`
- 周切换：旧周向左淡出 12px，新周从右淡入 24px，带轻微模糊过渡。
- 页面入场只做一次：标题先出现，课表卡片按 40ms 错峰浮起。
- 顶部极光/渐变可以 12s 缓慢漂移，但透明度控制在 8% 以内。

### 优点 / 风险

- 优点：第一眼最精致，演示效果好；课程色 + 玻璃底可以做得很有记忆点。
- 风险：`backdrop-filter` 在低端设备和部分浏览器上性能一般；大面积透明会损失文字对比度；容易做成“苹果官网仿站”。
- 建议：只在学生端课表/首页使用玻璃；成绩表、教师端用实色面板，避免全站透明。

### 参考网站

- [Apple 官网](https://www.apple.com/)：黑色英雄区、蓝色 CTA、滚动编排、产品级留白。
- [Apple Human Interface Guidelines · Motion](https://developer.apple.com/design/human-interface-guidelines/motion)：动效原则、Reduce Motion。
- [Stripe](https://stripe.com/)：渐变网格、清晰排版、克制的边框。
- [Raycast](https://www.raycast.com/)：深色玻璃、微光、命令面板式交互。

---

## 5. 方案 C：瑞士信号 / Swiss Signal

![方案 C](design-assets/scheme-swiss.png)

### 气质

瑞士国际主义排版 + 现代 Web 的硬边网格：大字号、强对比、一个高饱和信号色、没有多余阴影。它会让课表看起来像一张**被设计师重新排过的课程海报**，而不是后台表格。适合想强调“数据库设计 + 界面设计都在线”的小组。

### 配色

| 色值 | 角色 | 用法 | 对比度备注 |
|---|---|---|---|
| `#F7F7F5` | 画布 | 暖白页面底 | 与墨色 17.60:1 |
| `#111111` | 墨色 | 主文字、硬边框 | 17.60:1 |
| `#6B6B66` | 次级文字 | 说明、meta | 适合辅助信息 |
| `#FF4D00` | 信号橙 | 强调、徽标、选中态 | 与画布 3.10:1，**只做大字/色块** |
| `#C63A00` | 深橙 | 小字链接/按钮 | 与画布 4.89:1 |
| `#D9D9D4` | 网格 | 分隔线、空单元格 | 低对比背景线 |
| `#002FA7` | 克莱因蓝 | 课程色、图表 | 与白 10.69:1 |
| `#E8E8E3` | 面板 | 浅色填充 | 与墨色高对比 |

课程色建议：`#C63A00`、`#002FA7`、`#0F6B5C`、`#6A3FA0`、`#1D4ED8`。这些深色配白字都在 5:1 以上，适合做纯色课程块。

### 字体

- 标题/正文：`"Helvetica Neue", Arial, "Microsoft YaHei", sans-serif`
- 数字/代码：`Consolas, "Cascadia Code", monospace`
- 标题用 800 字重、负字距；中文标题尽量短，靠字号和留白建立层级。
- 课表节次用等宽大数字，例如 `01`、`02`，比“第 1 节”更干净。

### 课程卡片

- 纯色块，白字，3–4px 小圆角，无阴影。
- 课程名 17px/800，课程代码/教师用 10–11px 白字，透明度分层。
- 网格线用 1px `#D9D9D4`，空单元格保持纸面感。
- 选中/悬停只做底色明度变化，不做浮起。

### 动效

- 时长：`120ms`（悬停）/ `180ms`（卡片）/ `260ms`（周切换）
- 缓动：`cubic-bezier(.2, 0, 0, 1)`
- 网格线自上而下画出 260ms；周数字用 180ms 翻转/切换；卡片 15ms 错峰硬切。
- 不做弹簧、不做漂浮；所有动效都应该“短、准、可预期”。

### 优点 / 风险

- 优点：课表可读性最强，视觉记忆点明确；实现成本低，CSS 就能做得很好。
- 风险：高饱和橙比较挑人；整体偏冷、偏“设计作品”，学生亲和力不如 D；教师端可能显得太硬。
- 适合：课表、统计排名、教师端；学生选课页可加一点暖色缓冲。

### 参考网站

- [Vercel](https://vercel.com/)：黑白大字号、网格、极简导航。
- [Awwwards](https://www.awwwards.com/)：看硬边网格和排版实验。
- [International Typographic Style（Wikipedia）](https://en.wikipedia.org/wiki/International_Typographic_Style)：瑞士网格的理论背景。
- [IBM Carbon Design System](https://carbondesignsystem.com/)：数据密集型界面的网格与表格规范。

---

## 6. 方案 D：校园手帐 / Campus Planner

![方案 D](design-assets/scheme-planner.png)

### 气质

柔和粉彩、圆角卡片、贴纸胶带、轻弹簧。它最像“学生会愿意每天打开”的课表产品，亲和力最强，适合把选课系统做得不那么像教务系统。

### 配色

| 色值 | 角色 | 用法 | 对比度备注 |
|---|---|---|---|
| `#FFF9F0` | 画布 / Paper | 暖白纸底 | 与墨色 13.70:1 |
| `#2B2A28` | 墨色 | 主文字 | 13.70:1 |
| `#7A756B` | 次级文字 | 说明、meta | 辅助信息 |
| `#C77D77` | 腮红 | 课程色/装饰 | 适合色块；小字用 `#9C4A44` |
| `#5F7F63` | 鼠尾草 | 课程色/成功 | 与画布 4.27:1；小字用 `#4A664E`（6.08:1） |
| `#557F9E` | 雾蓝 | 课程色/信息 | 与画布 4.08:1；小字用 `#3F627D`（6.16:1） |
| `#B07A1E` | 蜂蜜 | 课程色/提醒 | 小字用 `#8A5E12`（5.44:1） |
| `#8A6A9E` | 丁香 | 课程色/次要 | 小字用 `#6B4E7E`（6.65:1） |

课程卡片用 22% 课程色 + 暖白纸底，正文保持墨色；课程色只用于边框、胶带、小标签，不用于正文小字。

### 字体

- 标题/正文：`"Trebuchet MS", "Microsoft YaHei", "PingFang SC", sans-serif`
- 数字/代码：`Consolas, "Cascadia Code", monospace`
- 如果想更有手帐感，可选 **霞鹜文楷（LXGW WenKai）** 作为标题/标签字体；但它是额外字体文件，需要你确认是否安装。

### 课程卡片

- 18px 圆角、柔和粉彩底、1px 同色系深边框。
- 顶部一小段“胶带”装饰（旋转 -3°，不要每张都完全一样）。
- 课程名用略圆润的字重，教师/教室用低对比小字。
- 悬停 `translateY(-2px)` + 轻微旋转 0.5°；按下回弹。

### 动效

- 时长：`240ms`（悬停）/ `340ms`（卡片）/ `480ms`（周切换）
- 缓动：`cubic-bezier(.34, 1.4, .64, 1)`
- 卡片入场像贴纸落位：`scale(.96)→1`、`rotate(1deg)→0`，45ms 错峰。
- 周切换做轻微 shuffle：旧卡片淡出，新卡片从下方 8px 落位。
- 胶带/装饰不要参与动画，避免页面太吵。

### 优点 / 风险

- 优点：亲和力最强，学生端容易出效果；课程色多但可控；适合移动端。
- 风险：容易滑向“可爱但幼稚”；教师端/管理端不适合大量贴纸装饰；粉彩对比度需要暗色文字兜底。
- 建议：学生端用完整手帐风格，教师端只继承色板和圆角，减少装饰。

### 参考网站

- [Notion](https://www.notion.com/)：柔和纸张、低饱和、轻松的 productivity 气质。
- [Notion Calendar](https://www.notion.com/product/calendar)：日历/课表类产品的信息密度与留白。
- [Figma](https://www.figma.com/)：活泼但克制的品牌色与圆角。
- [Land-book](https://land-book.com/)：找教育、日程、planner 类落地页参考。

---

## 7. 方案 E：夜航自习室 / Night Study

![方案 E](design-assets/scheme-night.png)

### 气质

Linear 式近黑画布、低亮度层次、靛蓝主色、极光和微光。它适合“晚上打开系统选课/看成绩”的场景，也最容易做出 tech 感。深色不等于纯黑：用 `#08090A` 画布 + `#151A21` 卡片 + 半透明白边框，层次会更好。

### 配色

| 色值 | 角色 | 用法 | 对比度备注 |
|---|---|---|---|
| `#08090A` | 画布 | 近黑页面底 | 与主文字 14.78:1 |
| `#F7F8F8` | 主文字 | 标题、正文 | 14.78:1 |
| `#8A8F98` | 次级文字 | meta、说明 | 7.40:1 |
| `#5E6AD2` | 靛蓝 | 主按钮、选中态 | 深色底上做强调 |
| `#7C8CFF` | 亮靛 | 课程色/高亮 | 适合微光 |
| `#E8A55A` | 琥珀 | 课程色/提醒 | 与画布 8.97:1 |
| `#5DB8A6` | 薄荷 | 课程色/成功 | 与画布 7.99:1 |
| `#23252A` | 边框 | 分隔线、卡片边 | 低对比层次 |

课程色建议：`#7C8CFF`、`#E8A55A`、`#5DB8A6`、`#C084FC`、`#F07178`。深色卡片用 1px 半透明白边 + 顶部 2px 课程色 + 低透明度外发光。

### 字体

- 标题/正文：`"Inter", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`
- 数字/代码：`Consolas, "Cascadia Code", monospace`
- 标题用 600–700 字重、负字距；正文不要用纯白，用 `#F7F8F8`。

### 课程卡片

- 12px 圆角、`#151A21` 底、1px `rgba(255,255,255,.08)` 边。
- 顶部 2px 课程色边，悬停时课程色微光扩散（`box-shadow` 透明度 <20%）。
- 课程名白色，meta 用 `#9AA1AC`，时间用等宽。
- 空单元格只保留极淡的网格线，不要做发光网格。

### 动效

- 时长：`180ms`（悬停）/ `300ms`（卡片）/ `520ms`（周切换）
- 缓动：`cubic-bezier(.22, 1, .36, 1)`
- 周切换：旧周淡出 8px，新周淡入 + 12px 位移；不做横向大滑动。
- 顶部极光 12s 缓慢漂移，透明度控制在 10% 以内；`prefers-reduced-motion` 时停止。
- 悬停只做微光扩散，不做缩放。

### 优点 / 风险

- 优点：专注、沉浸、tech 感强；深色课表的课程色很容易做出高级感。
- 风险：白天/投影环境可能偏暗；需要额外做浅色模式或打印样式；长时间阅读成绩表不如浅色舒适。
- 建议：如果选 E，学生端深色 + 教师端浅色，或者提供一个浅色切换。

### 参考网站

- [Linear](https://linear.app/)：近黑 `#08090A`、靛蓝 `#5E6AD2`、100–180ms 微交互。
- [Raycast](https://www.raycast.com/)：深色玻璃、微光、命令面板。
- [GitHub Primer](https://primer.style/)：深色界面的层级与可访问性规范。
- [Arc](https://arc.net/)：浏览器产品的深色/浅色混合与空间感。

---

## 8. 横向对比

| 维度 | A 纸上的学期 | B 雾面校园 | C 瑞士信号 | D 校园手帐 | E 夜航自习室 |
|---|---|---|---|---|---|
| 第一印象 | 温暖、学术 | 精致、现代 | 强烈、设计感 | 亲切、年轻 | 沉浸、tech |
| 课表可读性 | 高 | 中高 | 最高 | 中高 | 高（深色） |
| 独特性 | 高 | 中高（容易像苹果） | 最高 | 高 | 中高（容易像 Linear） |
| 实现难度 | 低 | 中高 | 低 | 中 | 中 |
| 动画表现空间 | 中 | 高 | 中 | 高 | 中高 |
| 报告/截图效果 | 很好 | 很好 | 很好 | 好 | 很酷但偏暗 |
| 教师端适配 | 好 | 中（要减少玻璃） | 很好 | 中（要减少装饰） | 中（建议浅色） |
| 主要风险 | 陶土色小字对比 | 性能/透明对比 | 偏冷、橙色挑人 | 容易幼稚 | 白天偏暗 |

---

## 9. 我的推荐

### 如果只选一套

**推荐 A（纸上的学期）。**  
原因：它和“学生选课 + 成绩”的学术场景最契合，中文衬线标题有辨识度，配色耐看，答辩截图和报告排版都容易出效果；实现成本也低，不依赖复杂动效。

### 如果希望演示更抓眼

**选 B（雾面校园）。**  
但建议只把玻璃和渐变用在学生端课表/首页，成绩表和教师端用实色面板，否则信息密度一高就会显脏。

### 如果希望课表最清晰、最有设计作品感

**选 C（瑞士信号）。**  
它最适合做“卡片课程表”这个页面，网格和色块天然适合 5×12。代价是整体偏冷，学生亲和力不如 D。

### 如果希望学生真的愿意每天打开

**选 D（校园手帐）。**  
学生端完整使用，教师端只继承色板和圆角。注意不要把所有页面都做成贴纸风。

### 我最建议的混合方案

> **A 的暖白/陶土底色 + C 的课表网格纪律 + B 的少量弹簧动效。**

具体可以落成：

- 画布 `#FAF9F5`，卡片 `#FFFDF8`，墨色 `#141413`，主强调 `#A9583E`。
- 课表用 1px 暖灰网格 + 纯色/浅染课程卡片，节次数字用等宽大数字。
- 周切换和卡片入场用 220–300ms 的轻弹簧，其他交互保持 180ms 的克制过渡。
- 课程色固定为 6 色：陶土、天空、橄榄、无花果、琥珀、丁香。
- 标题用宋体/思源宋体，正文用系统黑体，时间和代码用等宽。

这样既有 A 的气质，又有 C 的清晰，还保留 B 的一点点“高级动效”，不会变成任何一家的仿站。

---

## 10. 参考网站清单（可直接访问）

> 我这次实际用无头 Chrome 查看了 Anthropic、Apple、Linear、Stripe、Vercel 的首页；以下链接都可直接打开。参考截图只用于内部分析，没有写入仓库。

### 配色 / 气质

| 网站 | 地址 | 可以借鉴什么 |
|---|---|---|
| Anthropic | https://www.anthropic.com/ | 暖白 `#FAF9F5`、陶土 `#D97757`、衬线/无衬线混排、纸张感 |
| Claude | https://claude.ai/ | 安静的对话界面、低饱和层级、克制的边框 |
| Apple | https://www.apple.com/ | 黑色英雄区、蓝色 CTA、产品级留白、滚动编排 |
| Apple HIG · Motion | https://developer.apple.com/design/human-interface-guidelines/motion | 动效原则、Reduce Motion、何时不该动 |
| Linear | https://linear.app/ | 近黑 `#08090A`、靛蓝 `#5E6AD2`、100–180ms 微交互 |
| Stripe | https://stripe.com/ | 渐变网格、清晰排版、克制的边框 |
| Vercel | https://vercel.com/ | 黑白大字号、网格、极简导航 |

### 课程表 / 日历 / 手帐

| 网站 | 地址 | 可以借鉴什么 |
|---|---|---|
| Notion | https://www.notion.com/ | 柔和纸张、低饱和、轻松的 productivity 气质 |
| Notion Calendar | https://www.notion.com/product/calendar | 日历/课表的信息密度、时间轴、留白 |
| Figma | https://www.figma.com/ | 活泼但克制的品牌色、圆角与插画 |
| Land-book | https://land-book.com/ | 教育、日程、planner 类落地页参考 |
| Mobbin | https://mobbin.com/ | 真实 App 的课表/日历/日程界面（可能需要登录） |
| Refero | https://refero.design/ | UI 截图参考库 |

### 深色 / 数据密集 / 设计灵感

| 网站 | 地址 | 可以借鉴什么 |
|---|---|---|
| Raycast | https://www.raycast.com/ | 深色玻璃、微光、命令面板 |
| GitHub Primer | https://primer.style/ | 深色界面层级、可访问性规范 |
| IBM Carbon | https://carbondesignsystem.com/ | 数据密集型界面的网格、表格、表单 |
| Awwwards | https://www.awwwards.com/ | 硬边网格、排版实验、动效灵感 |
| Godly | https://godly.website/ | 高审美的网站策展 |
| Cosmos | https://www.cosmos.so/ | 克制的视觉策展、编辑式排版 |
| Are.na | https://www.are.na/ | 安静的编辑式排版 |
| International Typographic Style | https://en.wikipedia.org/wiki/International_Typographic_Style | 瑞士网格的理论背景 |

---

## 11. 下一步需要你决定

动效不要只看参数：先打开 [motion-preview.html](design-assets/motion-preview.html)，切换周次、悬停卡片、点“重播入场”，感受五套方案的差异，再回来选。

请先只看“气质 + 主色 + 明暗 + 动效强度”，不用急着定布局。可以直接按下面几项回复：

1. **主方向**：A / B / C / D / E，还是“A + C + B”的混合？
2. **主色**：陶土 `#A9583E` / 苹果蓝 `#0071E3` / 信号橙 `#FF4D00` / 鼠尾草 `#5F7F63` / 靛蓝 `#5E6AD2`？
3. **明暗**：只做浅色 / 只做深色 / 学生端深色 + 教师端浅色 / 两套都做？
4. **动效强度**：克制（A/C）/ 中等（E）/ 明显（B/D）？
5. **课程卡片**：纸张 / 玻璃 / 硬边色块 / 贴纸 / 深色微光？
6. **中文标题**：宋体/思源宋体（文学感）/ 系统黑体（现代）/ 圆润字体（亲切）/ 霞鹜文楷（手帐感，需要额外安装）？
7. **学生端与教师端**：同一套视觉，还是学生端更活泼、教师端更工具化？
8. **是否接受额外字体/依赖**：例如 `@fontsource-variable/inter`、`@fontsource/noto-serif-sc`、`lxgw-wenkai-webfont`；如果不接受，我就全部用系统字体栈。

你确定 1–4 项后，我再进入布局讨论：页面骨架、导航、课表网格、选课/成绩页的信息层级、移动端适配和具体的 Tailwind/Bootstrap 实现。

---

## 12. 实现层面的初步约定

这些等布局确定后再细化，但先记下来，避免后面返工：

### 设计 token

建议在 `frontend/src/styles/tokens.css` 里定义：

```css
:root {
  --canvas: #FAF9F5;
  --surface: #FFFDF8;
  --ink: #141413;
  --muted: #6F6D66;
  --line: #E3DACC;
  --accent: #A9583E;
  --accent-strong: #8F452E;

  --course-1: #A9583E;
  --course-2: #6A9BCC;
  --course-3: #788C5D;
  --course-4: #C46686;
  --course-5: #B07A1E;
  --course-6: #8A6A9E;

  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 22px;

  --motion-fast: 180ms;
  --motion-base: 260ms;
  --motion-slow: 420ms;
  --ease-out: cubic-bezier(.22, 1, .36, 1);
}
```

同时映射 Bootstrap：

```css
:root {
  --bs-body-bg: var(--canvas);
  --bs-body-color: var(--ink);
  --bs-primary: var(--accent);
  --bs-border-color: var(--line);
  --bs-border-radius: var(--radius-sm);
}
```

### Astro / Tailwind / Bootstrap 的分工

- **Bootstrap**：栅格、表单、按钮、下拉、分页、无障碍基础；不要直接用默认蓝色主题。
- **Tailwind**：间距、布局、响应式、状态变体；用 `@theme` / CSS 变量接设计 token。
- **自定义 CSS**：课程卡片、课表网格、玻璃/纸张质感、动效。不要在模板里堆大量内联样式。

### 课表组件

- CSS Grid：`grid-template-columns: 64px repeat(5, 1fr)`，`grid-template-rows: 40px repeat(12, minmax(56px, 1fr))`。
- 课程卡片用 `grid-row: start / span n` 跨节次；同一时段多门课时再考虑并列/堆叠。
- 周次切换用 URL query（`?week=3`）或客户端状态；切换时只更新卡片，不整页刷新。
- 移动端：横向滚动保留 5 天网格，或切换为“按天列表”；不要强行把 12 节压进 375px。
- 键盘：左右箭头切周，Tab 聚焦课程卡片，Enter 打开详情。
- 打印：提供浅色、无动效、隐藏导航的打印样式，方便报告截图。

### 动效实现

- 第一版只用 CSS transition + `@starting-style` / View Transitions API（Astro 支持）。
- 弹簧效果用 CSS `linear()` 缓动或 Motion One；不要为了动效引入大型动画库。
- 所有动画只改 `transform` / `opacity`；避免动画 `box-shadow`、`filter` 大面积重绘。
- 统一在 `prefers-reduced-motion: reduce` 下关闭位移/缩放/视差，保留 120ms 淡入。

---

## 13. 附：文件索引

```text
docs/
  frontend-design-proposals.md      ← 本文件
  design-assets/
    overview.html / overview.png    ← 五套方案总览
    scheme-paper.html / .png        ← 方案 A
    scheme-glass.html / .png        ← 方案 B
    scheme-swiss.html / .png        ← 方案 C
    scheme-planner.html / .png      ← 方案 D
    scheme-night.html / .png        ← 方案 E
    motion-preview.html / .png      ← 五套方案的真实动效预览（可交互）
    build_boards.py                 ← 生成设计板 HTML 的脚本
    build_motion_preview.py         ← 生成动效预览的脚本
    render_boards.py                ← 用 Playwright 截图
```

设计板 HTML 是静态的，直接用浏览器打开即可；`build_boards.py` 里的 `SCHEMES` 是配色/文案的唯一来源，改颜色后重新运行生成与截图即可。
