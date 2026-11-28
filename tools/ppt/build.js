import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

import { C, FONT, PAGE, TOTAL_PAGES } from "./theme.js";
import {
  newSlide,
  addText,
  addRule,
  addHeader,
  addFooter,
  addCard,
  addNumberedItem,
  addScreenshot,
  addNotes,
} from "./layouts.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const ASSETS = path.join(ROOT, "docs/ppt/assets");
const OUT_DIR = path.join(ROOT, "docs/ppt/samples");

function createDeck() {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "第16组";
  pptx.company = "2026 数据库课程设计";
  pptx.subject = "学生选课与成绩管理系统";
  pptx.title = "学生选课与成绩管理系统 · 答辩PPT";
  pptx.lang = "zh-CN";
  pptx.theme = {
    headFontFace: FONT.serif,
    bodyFontFace: FONT.body,
    lang: "zh-CN",
  };
  pptx.defineSlideMaster({
    title: "BLANK",
    background: { color: C.canvas },
  });
  return pptx;
}

function addArrow(slide, { x1, y1, x2, y2, color = C.muted, width = 0.9, label, labelX, labelY }) {
  const reversed = x2 < x1 || y2 < y1;
  slide.addShape("line", {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1),
    line: {
      color,
      width,
      beginArrowType: reversed ? "triangle" : "none",
      endArrowType: reversed ? "none" : "triangle",
    },
  });
  if (label) {
    addText(
      slide,
      label,
      { x: labelX ?? (x1 + x2) / 2 - 0.4, y: labelY ?? (y1 + y2) / 2 - 0.28, w: 0.8, h: 0.22 },
      { size: 9, color: C.muted, align: "center", fit: "none" },
    );
  }
}

function addBox(slide, { x, y, w, h, title, lines = [], accent = C.accent, fill = C.surface }) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.06,
    fill: { color: fill },
    line: { color: C.line, width: 0.75 },
  });
  slide.addShape("rect", {
    x,
    y: y + 0.1,
    w: 0.035,
    h: h - 0.2,
    fill: { color: accent },
    line: { color: accent, width: 0 },
  });
  addText(
    slide,
    title,
    { x: x + 0.16, y: y + 0.1, w: w - 0.28, h: 0.28 },
    { size: 12, color: C.ink, bold: true, line: 1.1 },
  );
  if (lines.length) {
    addText(
      slide,
      lines.map((line) => ({ text: line, options: { breakLine: true } })),
      { x: x + 0.16, y: y + 0.42, w: w - 0.28, h: h - 0.5 },
      { size: 9.5, color: C.muted, line: 1.25 },
    );
  }
}

// 01 封面
function slideCover(pptx) {
  const s = newSlide(pptx);
  const imgX = 7.05;
  const imgW = PAGE.w - imgX;
  const erW = 5.05;
  const erH = 6.15;

  s.addImage({
    path: path.join(ASSETS, "er-core.png"),
    x: imgX + (imgW - erW) / 2,
    y: 0.65,
    w: erW,
    h: erH,
    sizing: { type: "contain", w: erW, h: erH },
  });
  s.addShape("line", {
    x: imgX,
    y: 0.55,
    w: 0,
    h: 6.4,
    line: { color: C.line, width: 0.75 },
  });

  addText(
    s,
    "2026 数据库课程设计 · 第16组",
    { x: PAGE.marginX, y: 0.72, w: 5.8, h: 0.26 },
    { size: 10.5, color: C.accent, font: FONT.body, fit: "none" },
  );
  addText(
    s,
    "学生选课与\n成绩管理系统",
    { x: PAGE.marginX, y: 1.55, w: 5.9, h: 2.05 },
    { size: 40, color: C.ink, font: FONT.serif, bold: true, line: 1.12 },
  );
  addRule(s, PAGE.marginX, 3.92, 1.25, C.accent, 2.25);
  addText(
    s,
    "课程设计答辩",
    { x: PAGE.marginX, y: 4.15, w: 5.6, h: 0.36 },
    { size: 16, color: C.inkSoft, line: 1.2 },
  );
  addText(
    s,
    "第16组 · 2026 年 11 月",
    { x: PAGE.marginX, y: 4.58, w: 5.5, h: 0.3 },
    { size: 11, color: C.muted, line: 1.2 },
  );
  addText(
    s,
    "成员：[待定]",
    { x: PAGE.marginX, y: 4.9, w: 5.5, h: 0.3 },
    { size: 10.5, color: C.muted, line: 1.2 },
  );

  addRule(s, PAGE.marginX, 6.55, 5.4, C.line, 0.75);
  addText(
    s,
    "数据库设计 · 系统实现 · 演示与测试",
    { x: PAGE.marginX, y: 6.68, w: 5.2, h: 0.24 },
    { size: 9.5, color: C.muted, fit: "none" },
  );
  addNotes(s, "各位老师好，我们是第16组。这个项目是学生选课与成绩管理系统，下面按功能、数据库设计和系统实现三部分介绍。");
}

// 02 目录
function slideToc(pptx) {
  const s = newSlide(pptx);
  addText(
    s,
    "目录",
    { x: PAGE.marginX, y: 0.72, w: 5, h: 0.75 },
    { size: 38, color: C.ink, font: FONT.serif, bold: true, line: 1.05 },
  );
  addRule(s, PAGE.marginX, 1.55, PAGE.w - PAGE.marginX * 2, C.line, 0.75);

  const items = [
    { no: "01", title: "项目背景", desc: "课程、教学班与选课场景" },
    { no: "02", title: "系统设计", desc: "角色、架构与功能范围" },
    { no: "03", title: "数据库设计", desc: "ER、数据表、约束与事务" },
    { no: "04", title: "系统实现", desc: "页面、接口与课表组件" },
    { no: "05", title: "演示与测试", desc: "选课流程、异常与测试结果" },
    { no: "06", title: "总结", desc: "完成情况与项目边界" },
  ];
  const colX = [PAGE.marginX, 6.85];
  const rowY = [2.0, 3.35, 4.7];

  items.forEach((item, i) => {
    const x = colX[i % 2];
    const y = rowY[Math.floor(i / 2)];
    addText(
      s,
      item.no,
      { x, y, w: 0.6, h: 0.3 },
      { size: 14, color: C.accent, font: FONT.mono, fit: "none" },
    );
    addText(
      s,
      item.title,
      { x: x + 0.62, y: y - 0.04, w: 4.1, h: 0.4 },
      { size: 20, color: C.ink, font: FONT.serif, bold: true, line: 1.1 },
    );
    addText(
      s,
      item.desc,
      { x: x + 0.62, y: y + 0.4, w: 4.3, h: 0.3 },
      { size: 10.5, color: C.muted, line: 1.2 },
    );
  });

  s.addShape("line", {
    x: 6.5,
    y: 1.95,
    w: 0,
    h: 4.6,
    line: { color: C.line, width: 0.75 },
  });
  addFooter(s, 2, TOTAL_PAGES);
  addNotes(s, "内容分为六部分。先介绍项目背景和系统设计，再重点讲数据库设计，最后看界面、测试和总结。");
}

// 03 项目背景
function slideBackground(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "01 项目背景",
    title: "项目背景",
    section: "01",
    subtitle: "系统管理课程、教学班、选课记录和成绩。",
  });

  const points = [
    { no: "01", title: "课程与教学班", body: "一门课程可以在不同学期开设多个教学班。" },
    { no: "02", title: "学生选择教学班", body: "选课记录关联学生和教学班。" },
    { no: "03", title: "人数与时间限制", body: "教学班有容量上限，选课和退课有时间窗口。" },
    { no: "04", title: "成绩构成", body: "成绩由多个成绩项按权重计算。" },
  ];
  points.forEach((p, i) => {
    const y = 1.92 + i * 1.12;
    addText(s, p.no, { x: 0.9, y, w: 0.45, h: 0.26 }, { size: 11, color: C.accent, font: FONT.mono, fit: "none" });
    addText(s, p.title, { x: 1.45, y: y - 0.04, w: 4.5, h: 0.3 }, { size: 14, color: C.ink, bold: true });
    addText(s, p.body, { x: 1.45, y: y + 0.3, w: 4.6, h: 0.5 }, { size: 10.5, color: C.muted, line: 1.3 });
  });

  // 右侧：课程 1:N 教学班
  addBox(s, { x: 7.55, y: 1.9, w: 2.1, h: 0.55, title: "课程", lines: [], accent: C.accent });
  addArrow(s, { x1: 8.6, y1: 2.45, x2: 8.6, y2: 3.15, label: "1:N", labelX: 8.72, labelY: 2.62 });
  const classes = ["教学班 01", "教学班 02", "教学班 03"];
  classes.forEach((name, i) => {
    addBox(s, { x: 6.55 + i * 2.0, y: 3.15, w: 1.7, h: 0.5, title: name, lines: [], accent: C.sky });
  });
  addText(
    s,
    "一门课程可开设多个教学班",
    { x: 6.55, y: 3.75, w: 5.7, h: 0.25 },
    { size: 9.5, color: C.muted, align: "center", fit: "none" },
  );

  // 右侧：学生 N:M 教学班
  addBox(s, { x: 6.55, y: 4.35, w: 1.7, h: 0.5, title: "学生", lines: [], accent: C.olive });
  addArrow(s, { x1: 8.25, y1: 4.6, x2: 8.55, y2: 4.6 });
  addBox(s, { x: 8.55, y: 4.35, w: 1.7, h: 0.5, title: "选课记录", lines: [], accent: C.fig });
  addArrow(s, { x1: 10.25, y1: 4.6, x2: 10.55, y2: 4.6 });
  addBox(s, { x: 10.55, y: 4.35, w: 1.7, h: 0.5, title: "教学班", lines: [], accent: C.sky });
  addText(
    s,
    "学生与教学班通过选课记录关联",
    { x: 6.55, y: 4.95, w: 5.7, h: 0.25 },
    { size: 9.5, color: C.muted, align: "center", fit: "none" },
  );

  addFooter(s, 3, TOTAL_PAGES);
  addNotes(s, "这一页说明业务背景。课程是培养方案里的课，教学班是某学期实际开设的班；学生选的是教学班。教学班有人数上限，选课和退课也有时间限制。");
}

// 04 系统角色与功能
function slideRoles(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "02 系统设计",
    title: "系统角色与功能",
    section: "02",
    subtitle: "系统包含学生、教师、管理员三类角色。",
  });

  const cards = [
    {
      x: 0.9,
      accent: C.sky,
      title: "学生",
      lines: [
        "检索教学班",
        "选课与退课",
        "查看课表",
        "查询成绩",
        "查看个人信息",
      ],
      footer: "数据范围：本人",
    },
    {
      x: 4.83,
      accent: C.olive,
      title: "教师",
      lines: [
        "查看我的课程",
        "查看教学班名单",
        "配置成绩项",
        "录入和修改成绩",
        "查看班级统计",
        "查看教师课表",
      ],
      footer: "数据范围：本人教学班",
    },
    {
      x: 8.76,
      accent: C.accent,
      title: "管理员",
      lines: [
        "维护院系、专业、课程、学期",
        "维护教室和节次",
        "维护教学班和排课",
        "查看选课统计",
        "查看平均分排名",
        "维护账号",
      ],
      footer: "数据范围：全部",
    },
  ];
  cards.forEach((card) => addCard(s, { x: card.x, y: 1.92, w: 3.66, h: 4.15, ...card }));

  addText(
    s,
    "权限范围：学生只看自己的选课、课表和成绩；教师只看自己的教学班；管理员维护全部数据。",
    { x: 0.9, y: 6.25, w: 11.5, h: 0.35 },
    { size: 10.5, color: C.muted, line: 1.3 },
  );
  addFooter(s, 4, TOTAL_PAGES);
  addNotes(s, "这一页是三类角色的功能。学生只处理自己的选课、课表和成绩；教师只能管理自己的教学班；管理员通过 Django Admin 维护基础数据。");
}

// 05 系统整体架构
function slideArchitecture(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "02 系统设计",
    title: "系统整体架构",
    section: "02",
    subtitle: "前端通过 REST 接口访问后端，业务数据保存在 PostgreSQL。",
  });

  addCard(s, {
    x: 0.9,
    y: 1.9,
    w: 3.2,
    h: 2.35,
    accent: C.sky,
    title: "前端 · Astro",
    lines: ["学生端页面", "教师端页面", "Bootstrap + Tailwind"],
  });
  addCard(s, {
    x: 4.85,
    y: 1.9,
    w: 3.35,
    h: 2.35,
    accent: C.accent,
    title: "后端 · Django DRF",
    lines: ["Django REST Framework", "JWT 鉴权", "选课、课表、成绩接口", "事务编排与错误码映射"],
  });
  addCard(s, {
    x: 8.95,
    y: 1.9,
    w: 3.45,
    h: 2.35,
    accent: C.olive,
    title: "数据库 · PostgreSQL 14+",
    lines: ["14 张业务表", "9 视图 / 2 函数 / 11 触发器", "btree_gist + EXCLUDE"],
  });
  addArrow(s, { x1: 4.1, y1: 3.05, x2: 4.85, y2: 3.05, label: "REST / JWT", labelX: 4.08, labelY: 2.72 });
  addArrow(s, { x1: 8.2, y1: 3.05, x2: 8.95, y2: 3.05, label: "SQL", labelX: 8.3, labelY: 2.72 });

  addCard(s, {
    x: 4.85,
    y: 4.65,
    w: 3.35,
    h: 1.15,
    accent: C.amber,
    title: "管理端 · Django Admin",
    lines: ["基础数据维护", "session 登录"],
  });
  addArrow(s, { x1: 6.5, y1: 4.65, x2: 6.5, y2: 4.25, label: "Admin", labelX: 6.6, labelY: 4.35 });

  addText(
    s,
    "选课、退课和成绩校验主要在数据库函数、触发器和约束中执行；Django 层负责鉴权、事务和错误提示。",
    { x: 0.9, y: 6.1, w: 11.5, h: 0.4 },
    { size: 10.5, color: C.muted, line: 1.3 },
  );
  addFooter(s, 5, TOTAL_PAGES);
  addNotes(s, "这一页是整体架构。学生和教师页面调用 /api 接口，接口完成鉴权和业务检查；管理员通过 Django Admin 维护基础数据。业务规则主要放在数据库函数、触发器和约束里。");
}

// 08 数据表与完整性约束
function slideTables(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "数据表与完整性约束",
    section: "03",
    subtitle: "14 张业务表分为组织人员、教学基础、选课成绩三组。",
  });

  const cards = [
    {
      x: 0.9,
      accent: C.sky,
      title: "组织与人员 · 5",
      lines: [
        { text: "department   院系", mono: true },
        { text: "major          专业", mono: true },
        { text: "student        学生", mono: true },
        { text: "teacher        教师", mono: true },
        { text: "account        账号", mono: true },
        { text: " " },
        { text: "关键约束", size: 10.5, color: C.muted, bold: true },
        { text: "· 学生/教师与账号 1:1", size: 10.5, color: C.inkSoft },
        { text: "· 角色与关联字段互斥 CHECK", size: 10.5, color: C.inkSoft },
        { text: "· 停用保留历史", size: 10.5, color: C.inkSoft },
      ],
    },
    {
      x: 4.83,
      accent: C.olive,
      title: "教学基础 · 6",
      lines: [
        { text: "course             课程", mono: true },
        { text: "semester         学期", mono: true },
        { text: "classroom       教室", mono: true },
        { text: "period             节次", mono: true },
        { text: "teaching_class 教学班", mono: true },
        { text: "class_schedule 排课", mono: true },
        { text: " " },
        { text: "关键约束", size: 10.5, color: C.muted, bold: true },
        { text: "· 课程 1:N 教学班", size: 10.5, color: C.inkSoft },
        { text: "· 当前学期部分唯一索引", size: 10.5, color: C.inkSoft },
        { text: "· 只有 open 状态可选", size: 10.5, color: C.inkSoft },
      ],
    },
    {
      x: 8.76,
      accent: C.accent,
      title: "选课与成绩 · 3",
      lines: [
        { text: "enrollment   选课", mono: true },
        { text: "grade_item   成绩项", mono: true },
        { text: "grade          成绩", mono: true },
        { text: " " },
        { text: "关键约束", size: 10.5, color: C.muted, bold: true },
        { text: "· 学生 ↔ 教学班 N:M", size: 10.5, color: C.inkSoft },
        { text: "· 选课唯一：学生 + 教学班", size: 10.5, color: C.inkSoft },
        { text: "· 成绩唯一：选课 + 成绩项", size: 10.5, color: C.inkSoft },
        { text: "· 权重和 100 延迟校验", size: 10.5, color: C.inkSoft },
      ],
    },
  ];
  cards.forEach((card) => addCard(s, { x: card.x, y: 1.92, w: 3.66, h: 4.05, ...card }));

  addText(
    s,
    "这些约束由 PostgreSQL 的 CHECK、部分唯一索引和延迟约束触发器执行；应用层不能绕过。",
    { x: 0.9, y: 6.22, w: 11.5, h: 0.4 },
    { size: 10.5, color: C.muted, line: 1.3 },
  );
  addFooter(s, 8, TOTAL_PAGES);
  addNotes(s, "这一页把 14 张表分成三组。重点看几条完整性约束：账号角色、当前学期、选课唯一性和成绩项权重。这些规则在数据库层执行，应用层不能绕过。");
}

// 14 系统界面
function slideScreenshot(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "04 系统实现",
    title: "系统界面",
    section: "04",
    subtitle: "学生端和教师端使用同一套课表组件。",
  });

  addScreenshot(s, {
    path: path.join(ASSETS, "screenshots/student-timetable.png"),
    x: 0.9,
    y: 1.9,
    w: 7.3,
    h: 4.56,
    caption: "学生端「我的课表」· 2024001 张三 · 2026-2027 秋季",
  });

  const items = [
    {
      no: "01",
      title: "节次时间",
      body: "12 条 period 记录通过 /api/meta 返回，课表左侧显示每节开始时间。",
    },
    {
      no: "02",
      title: "5×12 网格",
      body: "周一至周五、每天 12 节；课程卡片按 period_start 和 period_end 跨行。",
    },
    {
      no: "03",
      title: "共用组件",
      body: "学生端和教师端调用同一个 renderTimetable；教师端多显示课序号。",
    },
  ];
  items.forEach((item, i) => {
    addNumberedItem(s, { x: 8.55, y: 2.02 + i * 1.5, w: 3.9, ...item });
  });

  addFooter(s, 14, TOTAL_PAGES);
  addNotes(s, "这一页看学生端课表。左侧的 08:15、09:10 等时间来自 period 表，由 /api/meta 返回；课程卡片按节次跨行显示。");
}

async function main() {
  const sample = process.argv.includes("--sample");
  const batch1 = process.argv.includes("--batch1");
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pptx = createDeck();
  slideCover(pptx);

  if (batch1) {
    slideToc(pptx);
    slideBackground(pptx);
    slideRoles(pptx);
    slideArchitecture(pptx);
  } else if (sample) {
    slideTables(pptx);
    slideScreenshot(pptx);
  } else {
    slideToc(pptx);
    slideBackground(pptx);
    slideRoles(pptx);
    slideArchitecture(pptx);
  }

  const outName = batch1
    ? "batch1-pages1-5.pptx"
    : sample
      ? "sample-3pages.pptx"
      : "course-selection-defense.pptx";
  const out = path.join(OUT_DIR, outName);
  await pptx.writeFile({ fileName: out });
  console.log(`Wrote ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
