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

// 01 封面
function slideCover(pptx) {
  const s = newSlide(pptx);
  const imgX = 7.05;
  const imgW = PAGE.w - imgX;

  s.addImage({
    path: path.join(ASSETS, "screenshots/login-hero.png"),
    x: imgX,
    y: 0,
    w: imgW,
    h: PAGE.h,
    sizing: { type: "cover", w: imgW, h: PAGE.h },
  });
  addRule(s, imgX, 0, 0.75, C.line, 1.25);

  addText(
    s,
    "2026 数据库课程设计 · 第16组",
    { x: PAGE.marginX, y: 0.72, w: 5.8, h: 0.26 },
    { size: 11, color: C.accent, font: FONT.mono, charSpacing: 0.8, fit: "none" },
  );
  addText(
    s,
    "学生选课与\n成绩管理系统",
    { x: PAGE.marginX, y: 1.55, w: 5.9, h: 2.05 },
    { size: 42, color: C.ink, font: FONT.serif, bold: true, line: 1.12 },
  );
  addRule(s, PAGE.marginX, 3.92, 1.25, C.accent, 2.25);
  addText(
    s,
    "课程 · 教学班 · 选课 · 成绩",
    { x: PAGE.marginX, y: 4.15, w: 5.6, h: 0.36 },
    { size: 16, color: C.inkSoft, line: 1.2 },
  );
  addText(
    s,
    "一个把容量、冲突、重修与成绩权重写进数据库的教务系统",
    { x: PAGE.marginX, y: 4.62, w: 5.5, h: 0.62 },
    { size: 12, color: C.muted, line: 1.35 },
  );

  addRule(s, PAGE.marginX, 6.55, 5.4, C.line, 0.75);
  addText(
    s,
    "答辩演示 · 2026.11",
    { x: PAGE.marginX, y: 6.68, w: 3.2, h: 0.24 },
    { size: 10, color: C.muted, font: FONT.mono, fit: "none" },
  );
  addText(
    s,
    "第 16 组",
    { x: PAGE.marginX + 4.4, y: 6.68, w: 1.0, h: 0.24 },
    { size: 10, color: C.muted, font: FONT.mono, align: "right", fit: "none" },
  );
  addNotes(s, "各位老师好，我们是第16组。我们的题目是学生选课与成绩管理系统，重点展示数据库如何保证选课、排课和成绩计算的正确性。");
}

// 03 数据库分组
function slideTables(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "DATABASE / 03",
    title: "14 张表，按职责分三组",
    section: "03",
    subtitle: "组织与人员、教学基础、选课与成绩；关键规则尽量落在数据库层，Django 只做鉴权与友好报错。",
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
        { text: "· 成绩矩阵 N:M", size: 10.5, color: C.inkSoft },
        { text: "· 选课只能走函数", size: 10.5, color: C.inkSoft },
        { text: "· 权重和 100 延迟校验", size: 10.5, color: C.inkSoft },
      ],
    },
  ];

  for (const card of cards) {
    addCard(s, { x: card.x, y: 1.92, w: 3.66, h: 4.05, ...card });
  }

  addText(
    s,
    "关键约束：容量与三重冲突由函数/触发器/EXCLUDE 保证；成绩项权重和 100 使用可延迟约束触发器，在事务提交时校验。",
    { x: 0.9, y: 6.22, w: 11.5, h: 0.4 },
    { size: 11, color: C.muted, line: 1.3 },
  );
  addFooter(s, 8, TOTAL_PAGES);
  addNotes(s, "14 张表按职责分三组。重点不是说表多，而是课程和教学班分离：课程是培养方案，教学班是某学期具体开设的班，学生选的是教学班。");
}

// 05 界面截图
function slideScreenshot(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "INTERFACE / 04",
    title: "课表：5×12 网格，节次时间来自数据库",
    section: "04",
    subtitle: "学生端与教师端共用同一套课表组件；切换学期只更新卡片，不整页刷新。",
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
      title: "节次时间不再硬编码",
      body: "12 行 period 通过 /api/meta 下发；前端只做兜底，数据库是唯一真源。",
    },
    {
      no: "02",
      title: "5×12 网格",
      body: "周一至周五 × 12 节；卡片按 period_start/end 跨行，颜色由课程号稳定映射。",
    },
    {
      no: "03",
      title: "学生 / 教师共用组件",
      body: "教师端多显示课序号；两边都按学期展示全部课程，周次只作为卡片范围。",
    },
  ];
  items.forEach((item, i) => {
    addNumberedItem(s, {
      x: 8.55,
      y: 2.02 + i * 1.5,
      w: 3.9,
      ...item,
    });
  });

  addFooter(s, 14, TOTAL_PAGES);
  addNotes(s, "这一页用真实截图说明界面和数据的连接：课表左侧的 08:15、09:10 等时间不是写死的，而是从 period 表经 /api/meta 下发。");
}

async function main() {
  const sample = process.argv.includes("--sample");
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pptx = createDeck();
  slideCover(pptx);
  slideTables(pptx);
  slideScreenshot(pptx);

  const out = path.join(OUT_DIR, sample ? "sample-3pages.pptx" : "course-selection-defense.pptx");
  await pptx.writeFile({ fileName: out });
  console.log(`Wrote ${out} (${TOTAL_PAGES} pages planned, 3 sample pages generated)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
