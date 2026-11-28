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
  addCodeBlock,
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

function addTable(slide, { x, y, w, colW, rows, fontSize = 10.5, rowH = 0.32, header = true }) {
  const tableRows = rows.map((row, ri) =>
    row.map((cell) => {
      if (typeof cell === "object" && cell !== null) {
        return { text: cell.text, options: { fontSize, ...cell.options } };
      }
      const isHeader = header && ri === 0;
      return {
        text: String(cell),
        options: isHeader
          ? { bold: true, color: C.muted, fill: { color: C.surface2 }, fontSize: fontSize - 0.5 }
          : { color: C.inkSoft, fontSize },
      };
    }),
  );
  slide.addTable(tableRows, {
    x,
    y,
    w,
    colW,
    rowH,
    border: { type: "solid", color: C.line, pt: 0.5 },
    fontFace: FONT.body,
    valign: "middle",
    margin: 0.06,
    autoPage: false,
  });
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
    subtitle: "学生选课、课表和教师成绩录入页面。",
  });

  const shots = [
    {
      x: 0.9,
      path: path.join(ASSETS, "screenshots/student-classes.png"),
      caption: "学生端 · 选课",
      title: "检索教学班",
      body: "按课程号、课程名、学院和时间筛选；在列表中选课或退课。",
    },
    {
      x: 4.83,
      path: path.join(ASSETS, "screenshots/student-timetable.png"),
      caption: "学生端 · 我的课表",
      title: "查看课表",
      body: "5×12 网格；左侧节次时间从 period 表读取。",
    },
    {
      x: 8.76,
      path: path.join(ASSETS, "screenshots/teacher-class-grades.png"),
      caption: "教师端 · 成绩录入",
      title: "录入成绩",
      body: "行是学生，列是成绩项；保存时批量提交。",
    },
  ];
  shots.forEach((shot) => {
    addScreenshot(s, {
      path: shot.path,
      x: shot.x,
      y: 1.9,
      w: 3.66,
      h: 2.29,
      caption: shot.caption,
    });
    addText(s, shot.title, { x: shot.x, y: 4.5, w: 3.66, h: 0.28 }, { size: 13, color: C.ink, bold: true });
    addText(s, shot.body, { x: shot.x, y: 4.82, w: 3.66, h: 0.62 }, { size: 9.8, color: C.muted, line: 1.35 });
  });

  addText(
    s,
    "截图使用演示账号 2024001 和 T001；页面数据由 seed_demo 生成。",
    { x: 0.9, y: 6.0, w: 11.5, h: 0.3 },
    { size: 10, color: C.muted },
  );
  addFooter(s, 14, TOTAL_PAGES);
  addNotes(s, "这一页看三个页面。学生选课页可以按课程号、课程名、学院和时间筛选；课表按 5×12 网格展示，左侧时间来自节次表；教师成绩录入用表格，行是学生，列是成绩项，保存时一次提交。");
}

// 06 系统功能
function slideFunctions(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "02 系统设计",
    title: "系统功能",
    section: "02",
    subtitle: "提交版功能清单共 18 项。",
  });

  const cards = [
    {
      x: 0.9,
      accent: C.sky,
      title: "学生端",
      lines: ["登录与权限", "检索教学班", "选课与退课", "我的课表", "成绩查询", "个人信息"],
    },
    {
      x: 4.83,
      accent: C.olive,
      title: "教师端",
      lines: ["我的课程", "学生名单", "成绩项配置", "成绩录入", "班级统计", "教师课表"],
    },
    {
      x: 8.76,
      accent: C.accent,
      title: "管理端",
      lines: ["基础数据维护", "教学班管理", "排课", "选课统计", "平均分排名", "账号管理"],
    },
  ];
  cards.forEach((card) => addCard(s, { x: card.x, y: 1.92, w: 3.66, h: 3.55, ...card }));

  addText(
    s,
    "完整清单见 submission/第16组_软件功能清单.xlsx；这里列出主要功能。",
    { x: 0.9, y: 5.72, w: 11.5, h: 0.35 },
    { size: 10.5, color: C.muted, line: 1.3 },
  );
  addFooter(s, 6, TOTAL_PAGES);
  addNotes(s, "功能按角色分组，提交版清单共 18 项。这里列的是主要功能，完整条目在提交的 Excel 里。");
}

// 07 核心实体关系
function slideEr(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "核心实体关系",
    section: "03",
    subtitle: "课程与教学班是一对多关系，学生通过选课记录选择教学班。",
  });

  s.addImage({
    path: path.join(ASSETS, "er-core.png"),
    x: 0.95,
    y: 1.82,
    w: 3.82,
    h: 5.02,
    sizing: { type: "contain", w: 3.82, h: 5.02 },
  });

  const items = [
    { no: "01", title: "课程 1:N 教学班", body: "同一课程可以在不同学期开设多个教学班。" },
    { no: "02", title: "学生 N:M 教学班", body: "学生和教学班通过 enrollment 关联。" },
    { no: "03", title: "教学班 1:N 成绩项", body: "每个教学班单独配置成绩项和权重。" },
    { no: "04", title: "选课 1:N 成绩", body: "一条选课记录对应多个成绩项分数。" },
  ];
  items.forEach((item, i) => {
    const y = 1.98 + i * 1.06;
    addText(s, item.no, { x: 5.2, y, w: 0.45, h: 0.25 }, { size: 11, color: C.accent, font: FONT.mono, fit: "none" });
    addText(s, item.title, { x: 5.72, y: y - 0.04, w: 6.4, h: 0.3 }, { size: 15, color: C.ink, bold: true });
    addText(s, item.body, { x: 5.72, y: y + 0.32, w: 6.4, h: 0.4 }, { size: 10.5, color: C.muted, line: 1.3 });
  });
  addText(
    s,
    "图中只画核心实体；完整 14 表 ER 见附录。",
    { x: 5.72, y: 6.3, w: 6.4, h: 0.25 },
    { size: 9.5, color: C.muted, fit: "none" },
  );

  addFooter(s, 7, TOTAL_PAGES);
  addNotes(s, "这一页看核心关系。课程和教学班分开存储，一门课程可以开多个教学班；学生和教学班通过选课表建立多对多关系；成绩项属于教学班，成绩记录某个学生某个成绩项的分数。");
}

// 09 选课事务处理
function slideSelectFlow(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "选课事务处理",
    section: "03",
    subtitle: "选课和退课只能通过 fn_select_class 和 fn_drop_class 写入。",
  });

  const steps = [
    ["01", "锁定记录", "教学班行 + 学生行"],
    ["02", "学生状态", "student / account 有效"],
    ["03", "教学班状态", "必须为 open"],
    ["04", "选课窗口", "当前时间在选课区间"],
    ["05", "重复选班", "没有 selected 记录"],
    ["06", "同学期同课程", "没有其他 selected 班"],
    ["07", "剩余容量", "已选人数 < capacity"],
    ["08", "时间冲突", "与已选课程不重叠"],
    ["09", "重修资格", "已合格拒绝；不及格标记 retake"],
  ];
  const xs = [0.9, 4.83, 8.76];
  const ys = [1.92, 3.05, 4.18];
  steps.forEach((step, i) => {
    const x = xs[i % 3];
    const y = ys[Math.floor(i / 3)];
    s.addShape("roundRect", {
      x,
      y,
      w: 3.66,
      h: 0.96,
      rectRadius: 0.06,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    addText(s, step[0], { x: x + 0.16, y: y + 0.14, w: 0.42, h: 0.24 }, { size: 10.5, color: C.accent, font: FONT.mono, fit: "none" });
    addText(s, step[1], { x: x + 0.62, y: y + 0.1, w: 2.9, h: 0.28 }, { size: 12.5, color: C.ink, bold: true });
    addText(s, step[2], { x: x + 0.62, y: y + 0.45, w: 2.9, h: 0.36 }, { size: 9.5, color: C.muted, line: 1.2 });
  });

  s.addShape("roundRect", {
    x: 0.9,
    y: 5.35,
    w: 11.52,
    h: 0.52,
    rectRadius: 0.05,
    fill: { color: C.accentSoft },
    line: { color: C.accentSoft, width: 0 },
  });
  addText(
    s,
    "9 项检查全部通过 → 写入选课记录",
    { x: 0.9, y: 5.43, w: 11.52, h: 0.36 },
    { size: 13, color: C.accentStrong, bold: true, align: "center" },
  );
  addText(
    s,
    "第 1 步使用 SELECT ... FOR UPDATE；触发器再检查容量和冲突。",
    { x: 0.9, y: 6.08, w: 11.52, h: 0.28 },
    { size: 10.5, color: C.muted, align: "center" },
  );
  addFooter(s, 9, TOTAL_PAGES);
  addNotes(s, "这一页是选课函数。前 9 步按顺序检查，任何一步不通过就返回对应错误码；全部通过后写入选课记录。第 1 步锁住教学班和学生记录，处理并发选课。");
}

// 10 课程冲突检查
function slideConflict(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "排课与选课冲突检查",
    section: "03",
    subtitle: "排课和选课时检查教室、教师、学生和自身排课冲突。",
  });

  const cards = [
    {
      x: 0.9,
      accent: C.sky,
      title: "教室冲突",
      lines: ["同一教室、星期、节次和周次重叠时拒绝。", "由 EXCLUDE 约束检查"],
    },
    {
      x: 3.83,
      accent: C.olive,
      title: "教师冲突",
      lines: ["同一教师不能有两个重叠教学班。", "由两个触发器检查"],
    },
    {
      x: 6.76,
      accent: C.accent,
      title: "学生冲突",
      lines: ["已选课程之间不能有时间重叠。", "选课和修改排课时都检查"],
    },
    {
      x: 9.69,
      accent: C.fig,
      title: "自身排课冲突",
      lines: ["同一教学班两条排课不能重叠。", "由 trg_schedule_self_conflict 检查"],
    },
  ];
  cards.forEach((card) => addCard(s, { x: card.x, y: 1.92, w: 2.73, h: 2.75, fontSize: 10.2, ...card }));

  const states = ["draft", "open", "closed", "cancelled"];
  states.forEach((state, i) => {
    const x = 0.9 + i * 2.95;
    s.addShape("roundRect", {
      x,
      y: 5.05,
      w: 2.45,
      h: 0.52,
      rectRadius: 0.05,
      fill: { color: C.surface2 },
      line: { color: C.line, width: 0.75 },
    });
    addText(s, state, { x, y: 5.13, w: 2.45, h: 0.28 }, { size: 10.5, color: C.ink, font: FONT.mono, align: "center", fit: "none" });
    if (i < states.length - 1) {
      addText(s, "→", { x: x + 2.45, y: 5.15, w: 0.5, h: 0.25 }, { size: 12, color: C.muted, align: "center", fit: "none" });
    }
  });
  addText(
    s,
    "有选课记录时，教学班不能改为 closed 或 cancelled，容量也不能降到已选人数以下。",
    { x: 0.9, y: 5.78, w: 11.5, h: 0.3 },
    { size: 10.5, color: C.muted },
  );
  addFooter(s, 10, TOTAL_PAGES);
  addNotes(s, "这一页是冲突检查。教室冲突由 EXCLUDE 约束处理，教师冲突和学生冲突由触发器处理。除了选课，修改排课时也会重新检查学生冲突。");
}

// 11 成绩计算规则
function slideGrades(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "成绩计算规则",
    section: "03",
    subtitle: "总评由各成绩项按权重加权求和。",
  });

  s.addShape("roundRect", {
    x: 0.9,
    y: 1.92,
    w: 6.3,
    h: 0.78,
    rectRadius: 0.06,
    fill: { color: C.accentSoft },
    line: { color: C.accentSoft, width: 0 },
  });
  addText(
    s,
    "总评 = SUM(score × weight) / 100",
    { x: 0.9, y: 2.08, w: 6.3, h: 0.46 },
    { size: 17, color: C.accentStrong, font: FONT.mono, align: "center" },
  );

  addTable(s, {
    x: 0.9,
    y: 2.95,
    w: 6.3,
    colW: [1.7, 1.2, 1.2, 1.7],
    rowH: 0.4,
    rows: [
      ["成绩项", "权重", "分数", "加权分"],
      ["平时", "20%", "85", "17.00"],
      ["实验", "30%", "88", "26.40"],
      ["期末", "50%", "90", "45.00"],
      [{ text: "总评", options: { bold: true, color: C.accentStrong } }, { text: "100%", options: { bold: true } }, { text: "", options: {} }, { text: "88.40", options: { bold: true, color: C.accentStrong } }],
    ],
  });

  const rules = [
    ["01", "权重合计", "成绩项权重合计必须为 100，事务提交时校验。"],
    ["02", "未录入", "任一成绩项未录入，总评为 NULL。"],
    ["03", "重修", "重修取最高合格总评，不及格记录保留。"],
    ["04", "平均分", "只统计最高合格成绩，使用算术平均。"],
  ];
  rules.forEach((rule, i) => {
    const y = 1.95 + i * 1.05;
    addText(s, rule[0], { x: 7.55, y, w: 0.42, h: 0.24 }, { size: 10.5, color: C.accent, font: FONT.mono, fit: "none" });
    addText(s, rule[1], { x: 8.02, y: y - 0.04, w: 1.5, h: 0.28 }, { size: 12.5, color: C.ink, bold: true });
    addText(s, rule[2], { x: 8.02, y: y + 0.3, w: 4.2, h: 0.55 }, { size: 9.8, color: C.muted, line: 1.3 });
  });

  addFooter(s, 11, TOTAL_PAGES);
  addNotes(s, "这一页是成绩计算。总评按权重加权求和，示例的总评是 88.40。权重合计低于或高于 100 时，事务提交会失败；有成绩项未录入时，总评保持为空。");
}

// 12 数据库对象
function slideObjects(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "数据库对象",
    section: "03",
    subtitle: "表、视图、函数、触发器和索引用于数据校验与查询。",
  });

  const objects = [
    ["14", "业务表"],
    ["9", "视图"],
    ["2", "业务函数"],
    ["11", "触发器"],
    ["1", "EXCLUDE 约束"],
    ["15", "命名索引"],
  ];
  objects.forEach((obj, i) => {
    const x = [0.9, 4.83, 8.76][i % 3];
    const y = i < 3 ? 1.92 : 3.38;
    s.addShape("roundRect", {
      x,
      y,
      w: 3.66,
      h: 1.25,
      rectRadius: 0.08,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    addText(s, obj[0], { x: x + 0.2, y: y + 0.16, w: 1.2, h: 0.6 }, { size: 30, color: C.accent, font: FONT.serif, bold: true, fit: "none" });
    addText(s, obj[1], { x: x + 1.5, y: y + 0.36, w: 2.0, h: 0.5 }, { size: 13, color: C.ink, bold: true, valign: "middle" });
  });

  addText(
    s,
    "业务函数：fn_select_class、fn_drop_class。代表性视图：v_enrollment_total、v_student_avg_score、v_class_score_rank、v_student_timetable、v_teacher_timetable。",
    { x: 0.9, y: 5.0, w: 11.5, h: 0.75 },
    { size: 10.2, color: C.muted, line: 1.35 },
  );
  addText(
    s,
    "11 个触发器负责容量、冲突、重修、成绩项归属和权重校验；EXCLUDE 约束负责教室排课冲突。",
    { x: 0.9, y: 5.9, w: 11.5, h: 0.4 },
    { size: 10.2, color: C.muted, line: 1.3 },
  );
  addFooter(s, 12, TOTAL_PAGES);
  addNotes(s, "这一页是数据库对象清单。2 个业务函数负责选课和退课；11 个触发器负责容量、冲突、重修和成绩项权重；视图用于总评、平均分、排名和课表查询。");
}

// 13 SQL 查询与索引
function slideSql(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 数据库设计",
    title: "SQL 查询与索引",
    section: "03",
    subtitle: "答辩演示使用 9 条查询，覆盖课表、选课人数和平均分排名。",
  });

  const queries = [
    {
      x: 0.9,
      title: "Q01 学生本学期教学班",
      code: "SELECT course_code, course_name,\n       weekday, period_start, period_end\nFROM v_student_timetable\nWHERE student_id = :id;",
      note: "关联 enrollment、teaching_class、course、teacher、semester。",
    },
    {
      x: 4.83,
      title: "Q03 课程选课人数",
      code: "SELECT course_code, selected_count\nFROM v_course_enrollment\nORDER BY selected_count DESC;",
      note: "按教学班统计使用 v_class_enrollment。",
    },
    {
      x: 8.76,
      title: "Q04 平均分前 10",
      code: "SELECT s.student_no, a.avg_score\nFROM v_student_avg_score a\nJOIN student s ON s.id = a.student_id\nWHERE a.scope = 'all'\nORDER BY a.avg_score DESC\nLIMIT 10;",
      note: "只统计最高合格成绩；scope = 'all' 取全部学期平均分。",
    },
  ];
  queries.forEach((q) => {
    s.addShape("roundRect", {
      x: q.x,
      y: 1.92,
      w: 3.66,
      h: 3.3,
      rectRadius: 0.08,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    addText(s, q.title, { x: q.x + 0.18, y: 2.02, w: 3.3, h: 0.3 }, { size: 12.5, color: C.ink, bold: true });
    addText(s, q.code, { x: q.x + 0.18, y: 2.42, w: 3.3, h: 1.55 }, { size: 8.6, color: C.ink, font: FONT.mono, line: 1.25, fit: "none" });
    addText(s, q.note, { x: q.x + 0.18, y: 4.12, w: 3.3, h: 0.55 }, { size: 9.3, color: C.muted, line: 1.22 });
  });

  addText(
    s,
    "索引：idx_enrollment_student_status 支持按学生和状态过滤；idx_enrollment_class_status 支持按教学班和状态过滤。完整 9 条 SQL 见附录。",
    { x: 0.9, y: 5.6, w: 11.5, h: 0.35 },
    { size: 10.2, color: C.muted, line: 1.3 },
  );
  addFooter(s, 13, TOTAL_PAGES);
  addNotes(s, "这一页选三条查询说明。Q01 查学生本学期教学班，Q03 统计课程人数，Q04 查平均分前 10。索引主要用在选课表的学生加状态、教学班加状态两个过滤条件上。");
}

// 15 异常处理
function slideExceptions(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "04 系统实现",
    title: "异常处理",
    section: "04",
    subtitle: "业务规则不满足时，接口返回错误码和中文提示。",
  });

  addTable(s, {
    x: 0.9,
    y: 1.9,
    w: 11.5,
    colW: [3.4, 3.4, 4.7],
    rowH: 0.42,
    rows: [
      ["场景", "错误码", "提示"],
      ["教学班满员", "CLASS_FULL", "教学班人数已满"],
      ["时间冲突", "TIME_CONFLICT", "与已选课程时间冲突"],
      ["重复选班", "DUPLICATE_CLASS", "已经选过该教学班"],
      ["选课窗口关闭", "SELECT_WINDOW_CLOSED", "不在选课时间内"],
      ["已合格仍重修", "ALREADY_PASSED", "该课程已合格，不能重修"],
      ["权重和不为 100", "WEIGHT_SUM_INVALID", "成绩项权重合计必须为 100"],
      ["分数越界", "SCORE_OUT_OF_RANGE", "分数必须在 0 到 100 之间"],
    ],
  });
  addText(
    s,
    "错误码与 docs/api.md 第 6 节一致；前端按错误码显示中文提示。演示时触发满员、时间冲突和重复选班。",
    { x: 0.9, y: 5.75, w: 11.5, h: 0.4 },
    { size: 10.2, color: C.muted, line: 1.3 },
  );
  addFooter(s, 15, TOTAL_PAGES);
  addNotes(s, "这一页列了七条常见异常。每条异常由数据库检查触发，接口把错误码和中文提示返回给前端。演示时会分别触发满员、时间冲突和重复选班。");
}

// 16 系统测试
function slideTests(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "05 演示与测试",
    title: "系统测试",
    section: "05",
    subtitle: "后端 65 项自动化测试全部通过。",
  });

  addCodeBlock(s, {
    x: 0.9,
    y: 1.9,
    w: 7.1,
    h: 3.85,
    code: "python manage.py test tests\n  65 tests, OK\n\nnpm run check\n  0 errors\n\nnpm run build\n  Complete!\n\npython scripts/demo_api.py\n  登录、检索、四类选课异常、课表、成绩、统计\n\n浏览器端到端\n  学生选课/退课/冲突提示、教师四个页签、Admin 统计页",
    fontSize: 10.5,
  });

  const stats = [
    ["65", "后端测试"],
    ["0", "类型错误"],
    ["通过", "生产构建"],
    ["通过", "端到端"],
  ];
  stats.forEach((stat, i) => {
    const y = 1.9 + i * 1.0;
    s.addShape("roundRect", {
      x: 8.35,
      y,
      w: 4.05,
      h: 0.78,
      rectRadius: 0.06,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    addText(s, stat[0], { x: 8.5, y: y + 0.1, w: 1.2, h: 0.5 }, { size: 22, color: C.accent, font: FONT.serif, bold: true, fit: "none" });
    addText(s, stat[1], { x: 9.8, y: y + 0.2, w: 2.4, h: 0.35 }, { size: 11.5, color: C.ink, valign: "middle" });
  });

  addFooter(s, 16, TOTAL_PAGES);
  addNotes(s, "这一页是测试结果。后端 65 项测试覆盖选课、退课、排课、成绩和权限；前端类型检查和构建通过；演示脚本和浏览器端到端也走了一遍完整流程。");
}

// 17 项目完成情况
function slideSummary(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "06 总结",
    title: "项目完成情况",
    section: "06",
    subtitle: "系统完成选课、课表、成绩和统计功能，业务规则由数据库保证。",
  });

  addCard(s, {
    x: 0.9,
    y: 1.92,
    w: 5.6,
    h: 3.55,
    accent: C.olive,
    title: "已完成",
    lines: [
      "14 张业务表、9 个视图、2 个业务函数、11 个触发器",
      "学生端和教师端页面",
      "Django Admin 基础数据维护",
      "65 项后端自动化测试",
      "演示数据与答辩脚本",
    ],
  });
  addCard(s, {
    x: 6.8,
    y: 1.92,
    w: 5.6,
    h: 3.55,
    accent: C.muted,
    title: "未实现",
    lines: [
      "补考/缓考、GPA",
      "候补队列、课程评价、公告、考勤",
      "先修课程、学期学分上限、跨院系选课限制",
      "单双周排课、志愿抽签、邮件短信通知",
      "成绩修改审计、成绩恢复",
    ],
  });

  addText(
    s,
    "项目范围按作业要求控制；未实现的功能不在数据库表结构和接口中出现。",
    { x: 0.9, y: 5.72, w: 11.5, h: 0.3 },
    { size: 10.2, color: C.muted },
  );
  addFooter(s, 17, TOTAL_PAGES);
  addNotes(s, "最后是项目完成情况。系统完成了选课、课表、成绩和统计；补考、GPA、候补、课程评价这些没有做，范围控制在作业要求内。");
}

// 18 小组分工
function slideTeam(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "06 总结",
    title: "小组分工",
    section: "06",
  });

  addTable(s, {
    x: 1.4,
    y: 2.0,
    w: 10.5,
    colW: [2.2, 6.1, 2.2],
    rowH: 0.55,
    rows: [
      ["成员", "工作内容", "占比"],
      ["[待定]", "需求分析、数据库设计、后端接口", "[待定]"],
      ["[待定]", "前端页面、联调、文档", "[待定]"],
      ["[待定]", "测试、演示数据、答辩材料", "[待定]"],
    ],
  });
  addText(
    s,
    "谢谢各位老师。",
    { x: 0.9, y: 5.7, w: 11.5, h: 0.4 },
    { size: 14, color: C.inkSoft, align: "center" },
  );
  addFooter(s, 18, TOTAL_PAGES);
  addNotes(s, "这一页是小组分工。每位成员的工作和占比写在这里，最后感谢各位老师。");
}

// 附录 A1：完整 ER 图
function slideAppendixEr(pptx) {
  const s = newSlide(pptx);
  addText(s, "附录：完整 ER 图", { x: 0.9, y: 0.62, w: 8, h: 0.6 }, { size: 26, color: C.ink, font: FONT.serif, bold: true });
  addRule(s, 0.9, 1.35, 11.52, C.line, 0.75);

  s.addImage({
    path: path.join(ROOT, "docs/er-diagram.png"),
    x: 2.95,
    y: 1.55,
    w: 7.3,
    h: 5.9,
    sizing: { type: "contain", w: 7.3, h: 5.9 },
  });

  const legend = [
    ["组织与人员", "5 张表", C.sky],
    ["教学基础", "6 张表", C.olive],
    ["选课与成绩", "3 张表", C.accent],
  ];
  legend.forEach((item, i) => {
    const y = 1.7 + i * 1.2;
    s.addShape("ellipse", { x: 0.95, y: y + 0.08, w: 0.12, h: 0.12, fill: { color: item[2] }, line: { color: item[2], width: 0 } });
    addText(s, item[0], { x: 1.15, y, w: 1.55, h: 0.25 }, { size: 10.5, color: C.ink, bold: true });
    addText(s, item[1], { x: 1.15, y: y + 0.25, w: 1.55, h: 0.22 }, { size: 9.5, color: C.muted, fit: "none" });
  });
  addText(
    s,
    "period 为独立字典，class_schedule 只存节次号，不画外键。",
    { x: 0.9, y: 5.55, w: 2.0, h: 0.8 },
    { size: 9.2, color: C.muted, line: 1.3 },
  );
  addFooter(s, "A1", "附录");
  addNotes(s, "附录是完整 14 表 ER 图。课程、教学班、选课、成绩项和成绩是核心；period 只存节次时间，class_schedule 用节次号，不建外键。");
}

// 附录 A2：SQL 清单
function slideAppendixSql(pptx) {
  const s = newSlide(pptx);
  addText(s, "附录：答辩 SQL 清单", { x: 0.9, y: 0.62, w: 8, h: 0.6 }, { size: 26, color: C.ink, font: FONT.serif, bold: true });
  addRule(s, 0.9, 1.35, 11.52, C.line, 0.75);

  addTable(s, {
    x: 0.9,
    y: 1.65,
    w: 11.52,
    colW: [0.9, 4.8, 5.82],
    rowH: 0.4,
    rows: [
      ["编号", "查询目的", "涉及表 / 视图"],
      ["Q01", "某学生本学期所选教学班", "enrollment、teaching_class、course、teacher、semester"],
      ["Q02", "某教师本学期承担的教学班", "teaching_class、course、semester"],
      ["Q03", "每门课程或教学班的选课人数", "v_class_enrollment、v_course_enrollment"],
      ["Q04", "平均成绩排名前 10 的学生", "v_student_avg_score、student"],
      ["Q05", "某学生本学期课表", "v_student_timetable"],
      ["Q06", "某教学班成绩名单与总评", "v_enrollment_total、v_class_score_rank"],
      ["Q07", "某学生全部修读历史", "enrollment、v_enrollment_total、course、semester"],
      ["Q08", "教师课表", "v_teacher_timetable"],
      ["Q09", "课程或教学班余量", "v_class_enrollment、v_course_enrollment"],
    ],
  });
  addText(
    s,
    "完整 SQL 与 EXPLAIN 示例见 backend/db/demo_queries.sql。",
    { x: 0.9, y: 6.2, w: 11.5, h: 0.3 },
    { size: 10, color: C.muted },
  );
  addFooter(s, "A2", "附录");
  addNotes(s, "附录列出答辩用的 9 条查询，覆盖学生课表、教师课程、选课人数、平均分排名、修读历史和余量。完整 SQL 和 EXPLAIN 在 backend/db/demo_queries.sql。");
}

async function main() {
  const sample = process.argv.includes("--sample");
  const batch1 = process.argv.includes("--batch1");
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pptx = createDeck();
  slideCover(pptx);

  if (sample) {
    slideTables(pptx);
    slideScreenshot(pptx);
  } else {
    slideToc(pptx);
    slideBackground(pptx);
    slideRoles(pptx);
    slideArchitecture(pptx);
    if (!batch1) {
      slideFunctions(pptx);
      slideEr(pptx);
      slideTables(pptx);
      slideSelectFlow(pptx);
      slideConflict(pptx);
      slideGrades(pptx);
      slideObjects(pptx);
      slideSql(pptx);
      slideScreenshot(pptx);
      slideExceptions(pptx);
      slideTests(pptx);
      slideSummary(pptx);
      slideTeam(pptx);
      slideAppendixEr(pptx);
      slideAppendixSql(pptx);
    }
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
